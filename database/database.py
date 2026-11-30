import logging, os, re, sqlite3, threading, time, uuid
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone

DB_NAME = "niceplates.db"

# With DATABASE_URL set (a Postgres URL, e.g. from Neon), everything is kept there and survives
# restarts. Without it, a local SQLite file, which free hosting wipes on every restart.
# The SQL below is written once, for SQLite; Postgres gets it through translate().
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
POSTGRES = DATABASE_URL.startswith(("postgres://", "postgresql://"))

if POSTGRES:
    import psycopg
    from psycopg.pq import TransactionStatus
    from psycopg.rows import dict_row
    IntegrityError = (sqlite3.IntegrityError, psycopg.IntegrityError)
    # connect_timeout=10 covers Neon's cold wake-up; the keepalives make a dropped socket fail in
    # seconds instead of hanging. No prepared statements, which Neon's pooler may not keep.
    _PG_KWARGS = {"row_factory": dict_row, "prepare_threshold": None,
                  "connect_timeout": 10, "keepalives": 1, "keepalives_idle": 10,
                  "keepalives_interval": 3, "keepalives_count": 3, "tcp_user_timeout": 5000}
else:
    IntegrityError = sqlite3.IntegrityError

def _close(conn):
    try:
        conn.close()
    except Exception:
        pass

class _Kept:
    """Open Postgres connections kept for reuse, with no background threads. A new one costs
    about 0.7 s from Render and a page asks for up to eight. One idle for IDLE_SECONDS is closed
    instead of reused, because Neon suspends after ~5 idle minutes and its sockets go stale.
    (psycopg_pool timed out on every request on Render on Nov 30, so each query waited 10 s.)"""
    IDLE_SECONDS = 30
    MAX = 16
    def __init__(self):
        self.lock = threading.Lock()
        self.idle = []   # (connection, when it was put back), newest last
    def get(self):
        """A kept connection and True, or a new one and False."""
        now, conn, stale = time.monotonic(), None, []
        with self.lock:
            while self.idle:
                c, since = self.idle.pop()
                if now - since < self.IDLE_SECONDS and not c.closed:
                    conn = c
                    break
                stale.append(c)
        for c in stale:
            _close(c)
        if conn is not None:
            return conn, True
        return psycopg.connect(DATABASE_URL, **_PG_KWARGS), False
    def put(self, conn):
        if conn.closed or conn.broken or conn.info.transaction_status != TransactionStatus.IDLE:
            return _close(conn)
        now = time.monotonic()
        with self.lock:
            old = [c for c, t in self.idle if now - t >= self.IDLE_SECONDS]
            self.idle = [(c, t) for c, t in self.idle if now - t < self.IDLE_SECONDS]
            keep = len(self.idle) < self.MAX
            if keep:
                self.idle.append((conn, now))
        for c in old:
            _close(c)
        if not keep:
            _close(conn)

KEPT = _Kept()

PG_REWRITES = [
    (re.compile(r"INTEGER PRIMARY KEY AUTOINCREMENT", re.I), "SERIAL PRIMARY KEY"),
    (re.compile(r"\bBLOB\b", re.I), "BYTEA"),
    (re.compile(r"\bDATETIME\b", re.I), "TIMESTAMP"),
    (re.compile(r"\?"), "%s"),
]

def translate(sql):
    """SQLite SQL as Postgres SQL"""
    for pattern, replacement in PG_REWRITES:
        sql = pattern.sub(replacement, sql)
    if re.match(r"\s*INSERT OR IGNORE", sql, re.I):
        sql = re.sub(r"INSERT OR IGNORE", "INSERT", sql, count=1, flags=re.I) + " ON CONFLICT DO NOTHING"
    return sql

def plain(value):
    """Postgres hands back datetimes and memoryviews; the app expects SQLite's strings and bytes"""
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%d %H:%M:%S")
    if isinstance(value, memoryview):
        return bytes(value)
    return value

class Row(dict):
    """a dict that also reads by position, like sqlite3.Row"""
    def __getitem__(self, key):
        return list(self.values())[key] if isinstance(key, int) else super().__getitem__(key)

class Result:
    def __init__(self, cursor, lastrowid=None):
        self.cursor, self.lastrowid, self.rowcount = cursor, lastrowid, cursor.rowcount
    def fetchone(self):
        row = self.cursor.fetchone() if self.cursor.description else None
        return Row({k: plain(v) for k, v in row.items()}) if row else None
    def fetchall(self):
        return [Row({k: plain(v) for k, v in row.items()}) for row in self.cursor.fetchall()] if self.cursor.description else []

class PostgresDB:
    """the slice of sqlite3.Connection this file uses, on a kept or new Postgres connection"""
    def __init__(self):
        self.conn, self._reused = KEPT.get()
    def _first(self, run):
        """Runs a statement. If it is the first on a kept connection and the connection died
        while idle, runs it once more on a new connection."""
        if not self._reused:
            return run()
        self._reused = False
        try:
            return run()
        except psycopg.OperationalError:
            _close(self.conn)
            self.conn = psycopg.connect(DATABASE_URL, **_PG_KWARGS)
            return run()
    def execute(self, sql, params=()):
        if sql.strip().upper() == "BEGIN IMMEDIATE":
            return Result(self.conn.cursor())   # Postgres opens the transaction by itself
        sql = translate(sql)
        returning = re.match(r"\s*INSERT INTO (\w+)", sql, re.I)
        if returning and returning.group(1).lower() != "session_pieces" and "RETURNING" not in sql.upper() and "ON CONFLICT" not in sql.upper():
            cursor = self._first(lambda: self.conn.execute(sql + " RETURNING id", params))   # sqlite's lastrowid
            return Result(cursor, cursor.fetchone()["id"])
        return Result(self._first(lambda: self.conn.execute(sql, params)))
    def executemany(self, sql, rows):
        rows = list(rows)
        def run():
            with self.conn.cursor() as cursor:
                cursor.executemany(translate(sql), rows)
        self._first(run)
    def executescript(self, script):
        script = re.sub(r"--[^\n]*", "", script)   # comments may hold a ";"
        for statement in script.split(";"):
            if statement.strip():
                self._first(lambda: self.conn.execute(translate(statement)))
    def commit(self): self.conn.commit()
    def rollback(self): self.conn.rollback()
    def close(self):
        KEPT.put(self.conn)   # kept for the next query, or closed if it's broken

#helper to get the database and enable references (foreign keys) properly
# If Postgres can't be reached, pages are served from a local SQLite file (FALLBACK_DB) with the
# starter pieces, so the site keeps working. A background probe retries Postgres every
# PG_RETRY_SECONDS and switches back when it answers. Fallback rows start at id 1e9 so a
# login cookie from one database never matches a user in the other.
FALLBACK_DB = os.environ.get("FALLBACK_DB", "fallback.db")
PG_RETRY_SECONDS = 30
on_fallback = None            # app.py sets these: the pieces for the fallback file,
on_reconnect = None           # and for Postgres if the process started during an outage
pg_ready = False              # app.py sets this once the tables exist in Postgres
_tl = threading.local()       # .pg: use Postgres (setting it up); .preparing: filling the fallback file
_pg_down_until = 0.0          # 0 while Postgres answers
_probing = False
_fallback_ready = False
_fallback_lock = threading.RLock()
log = logging.getLogger(__name__)

def using_fallback():
    return POSTGRES and _pg_down_until != 0

def _mark_down():
    global _pg_down_until
    if _pg_down_until == 0:
        log.error("Postgres unreachable: serving pages from the local fallback database")
    _pg_down_until = time.monotonic() + PG_RETRY_SECONDS

def _probe():
    global _pg_down_until, _probing
    try:
        with psycopg.connect(DATABASE_URL, **_PG_KWARGS) as conn:
            conn.execute("SELECT 1")
        _setup_postgres()
        _pg_down_until = 0
        log.warning("Postgres answers again: back on Postgres")
    except Exception:
        _pg_down_until = time.monotonic() + PG_RETRY_SECONDS
    finally:
        _probing = False

def _setup_postgres():
    """The process started during an outage, so the tables and pieces were only made in the fallback."""
    global pg_ready
    if pg_ready:
        return
    _tl.pg = True
    try:
        init_db()
        migrate()
        if on_reconnect:
            on_reconnect()
        pg_ready = True
    finally:
        _tl.pg = False

def _sqlite(path):
    db = sqlite3.connect(path, timeout=15)
    db.execute("PRAGMA foreign_keys = ON")
    db.row_factory = sqlite3.Row
    return db

def _prepare_fallback():
    """Tables, the id offset and the starter pieces in the fallback file, once per process."""
    global _fallback_ready
    with _fallback_lock:   # other threads wait here until the file is ready
        if _fallback_ready or getattr(_tl, "preparing", False):
            return
        _tl.preparing = True
        try:
            init_db()
            migrate()
            with get_db() as database:
                if not database.execute("SELECT 1 FROM sqlite_sequence WHERE name = 'Users'").fetchone():
                    database.execute("INSERT INTO sqlite_sequence (name, seq) VALUES ('Users', 1000000000)")
            if on_fallback:
                on_fallback()
            _fallback_ready = True
        finally:
            _tl.preparing = False

def connect():
    global _probing
    if POSTGRES and getattr(_tl, "pg", False):
        return PostgresDB()
    if POSTGRES and not getattr(_tl, "preparing", False):
        if _pg_down_until == 0:
            try:
                return PostgresDB()
            except Exception:
                _mark_down()
        elif time.monotonic() >= _pg_down_until and not _probing:
            _probing = True
            threading.Thread(target=_probe, daemon=True).start()
        _prepare_fallback()
    return _sqlite(FALLBACK_DB if POSTGRES else DB_NAME)

@contextmanager
def get_db():
    db = connect()
    try:
        yield db
        db.commit()
    except BaseException as e:
        if isinstance(db, PostgresDB) and isinstance(e, psycopg.OperationalError):
            _mark_down()   # the connection died mid-request: the next pages use the fallback
        try:
            db.rollback()
        except Exception:
            pass
        raise
    finally:
        db.close()


#New changes to the database go here (adding columns, new tables, etc.)
MIGRATIONS = [
    "ALTER TABLE Sessions ADD COLUMN timer_id TEXT",   # one practice timer saves at most one row; old rows keep NULL
    "CREATE UNIQUE INDEX IF NOT EXISTS Index_Sessions_Timer_Id ON Sessions(timer_id)",
    # onboarding (onboarding.html): 1–4 in each category; onboarded_at is set when they finish
    "ALTER TABLE Users ADD COLUMN rhythm_level INTEGER",
    "ALTER TABLE Users ADD COLUMN intonation_level INTEGER",
    "ALTER TABLE Users ADD COLUMN dynamics_level INTEGER",
    "ALTER TABLE Users ADD COLUMN range_level INTEGER",
    "ALTER TABLE Users ADD COLUMN onboarded_at DATETIME",
    "ALTER TABLE Recordings ADD COLUMN name TEXT",   # what the musician called the take; old takes keep NULL
]

def migrate():
    with get_db() as database:
        database.execute("BEGIN IMMEDIATE")
        pg = isinstance(database, PostgresDB)
        if pg:   # no PRAGMA user_version there: a one-row table keeps the count
            database.execute("CREATE TABLE IF NOT EXISTS Schema_Version (version INTEGER NOT NULL)")
            row = database.execute("SELECT version FROM Schema_Version").fetchone()
            if row is None:
                database.execute("INSERT INTO Schema_Version (version) VALUES (0) ON CONFLICT DO NOTHING")
            version = row["version"] if row else 0
        else:
            version = database.execute("PRAGMA user_version").fetchone()[0]
        for i, statement in enumerate(MIGRATIONS[version:], start=version):
            database.execute(statement)
            if pg:
                database.execute("UPDATE Schema_Version SET version = ?", (i + 1,))
            else:
                database.execute(f"PRAGMA user_version = {i + 1}")

#create database when initializing
def init_db():
    with get_db() as database: #connects to "niceplates.db" database file
        database.executescript("""
            CREATE TABLE IF NOT EXISTS Users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                google_sub TEXT UNIQUE,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                profile_picture BLOB DEFAULT NULL,
                date_registered DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS Sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES Users(id),
                time_spent INTEGER NOT NULL DEFAULT 0, --seconds
                date DATETIME DEFAULT CURRENT_TIMESTAMP,
                session_notes TEXT
            );

            CREATE TABLE IF NOT EXISTS Pieces (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES Users(id),
                title TEXT NOT NULL,
                composer TEXT DEFAULT NULL,
                bpm INTEGER DEFAULT NULL,
                date_created DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_viewed DATETIME,
                midi BLOB,
                xml BLOB
            );

            CREATE TABLE IF NOT EXISTS Sections (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                piece_id INTEGER NOT NULL REFERENCES Pieces(id),
                start_measure INTEGER NOT NULL DEFAULT 0,
                end_measure INTEGER NOT NULL DEFAULT 0,
                times_practiced INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS Session_Pieces (
                session_id INTEGER NOT NULL REFERENCES Sessions(id),
                piece_id INTEGER NOT NULL REFERENCES Pieces(id),
                referenced_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (session_id, piece_id)
            );
            
            CREATE TABLE IF NOT EXISTS Recordings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                piece_id INTEGER NOT NULL REFERENCES Pieces(id),
                audio BLOB NOT NULL,
                date_created DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            -- one row per time through a passage (a row in Sections): did it go clean, and how fast
            -- (a new table, so IF NOT EXISTS covers old databases too; no MIGRATIONS entry needed)
            CREATE TABLE IF NOT EXISTS Section_Reps (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                section_id INTEGER NOT NULL REFERENCES Sections(id) ON DELETE CASCADE,
                clean INTEGER NOT NULL,             -- 1 = clean, 0 = not yet
                tempo INTEGER,                      -- percent of the score's tempo
                date DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE INDEX IF NOT EXISTS Index_Section_Reps_Section_Id ON Section_Reps(section_id);
            CREATE INDEX IF NOT EXISTS Index_Session_Pieces_Piece_Id ON Session_Pieces(piece_id);
            CREATE INDEX IF NOT EXISTS Index_Sessions_User_Id ON Sessions(user_id);
            CREATE INDEX IF NOT EXISTS Index_Pieces_User_Id ON Pieces(user_id);
            CREATE INDEX IF NOT EXISTS Index_Sections_Piece_Id ON Sections(piece_id);
            CREATE INDEX IF NOT EXISTS Index_Recordings_Piece_Id ON Recordings(piece_id);

        """)


def getUsers():
    with get_db() as database:
        rows = database.execute("SELECT id, name, email FROM Users").fetchall()
        return [dict(row) for row in rows]

def getUserById(user_id):
    with get_db() as database:
        row = database.execute(
            "SELECT id, name, email FROM Users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return dict(row) if row else None

def getOrCreateGoogleUser(sub, name, email, email_verified=False):
    email = email.strip().lower()
    with get_db() as database:
        # check if there is a user with the google id already registered
        row = database.execute(
            "SELECT id, name, email FROM Users WHERE google_sub = ?", (sub,)
        ).fetchone()
        if row:
            return dict(row)

        # if a user is registered with the email account returned by OAuth, but no google_sub exists, register the ids together if the email is verified
        if email_verified:
            row = database.execute(
                "SELECT id, name, email FROM Users WHERE email = ? AND google_sub IS NULL",
                (email,),
            ).fetchone()
            if row:
                database.execute(
                    "UPDATE Users SET google_sub = ? WHERE id = ?", (sub, row["id"])
                )
                return dict(row)

        # if the user does not exist yet, create one
        cur = database.execute(
            "INSERT INTO Users (google_sub, name, email) VALUES (?, ?, ?)",
            (sub, name, email),
        )
        return {"id": cur.lastrowid, "name": name, "email": email}

def ping():
    """Raises unless the database pages are using answers (for /healthz). If Postgres can't be
    reached, connect() has already switched pages to the fallback file, so that is what's checked."""
    with get_db() as database:
        database.execute("SELECT 1")

def getPieces(user_id):
    with get_db() as database:
        rows = database.execute(
            "SELECT id, title, composer, bpm FROM Pieces WHERE user_id = ? ORDER BY COALESCE(last_viewed, date_created) DESC, id DESC",
            (user_id,),
        ).fetchall()
        return [dict(row) for row in rows]
    
def getPieceForUser(user_id, piece_id):
    with get_db() as database:
        row = database.execute(
            "SELECT id, title, composer, bpm FROM Pieces WHERE id = ? AND user_id = ?",
            (piece_id, user_id),
        ).fetchone()
        return dict(row) if row else None

def getXML(piece_id):
    with get_db() as database:
        row = database.execute(
            "SELECT xml FROM Pieces WHERE id = ?",
            (piece_id,)
        ).fetchone()
        return dict(row) if row else None
        
def getMidi(piece_id):
    with get_db() as database:
        row = database.execute(
            "SELECT midi FROM Pieces WHERE id = ?",
            (piece_id,)
        ).fetchone()
        return dict(row) if row else None

def getSectionForUser(user_id, section_id):
    with get_db() as database:
        row = database.execute(
            """SELECT s.id, s.piece_id, s.start_measure, s.end_measure
               FROM Sections s JOIN Pieces p ON p.id = s.piece_id
               WHERE s.id = ? AND p.user_id = ?""",
            (section_id, user_id),
        ).fetchone()
        return dict(row) if row else None

def getSessions(user_id):
    with get_db() as database:
        rows = database.execute(
            "SELECT id, time_spent, date, session_notes FROM Sessions WHERE user_id = ? ORDER BY date DESC",
            (user_id,),
        ).fetchall()
        return [dict(row) for row in rows]

def getSessionHistory(user_id, limit=50):
    """newest first: each saved session with the titles of the pieces it touched"""
    with get_db() as database:
        rows = database.execute(
            "SELECT id, time_spent, date FROM Sessions WHERE user_id = ? ORDER BY date DESC, id DESC LIMIT ?",
            (user_id, limit),
        ).fetchall()
        history = []
        for s in rows:
            titles = database.execute(
                "SELECT p.id, p.title FROM Session_Pieces sp JOIN Pieces p ON p.id = sp.piece_id WHERE sp.session_id = ? ORDER BY sp.referenced_at",
                (s["id"],),
            ).fetchall()
            history.append({"id": s["id"], "seconds": s["time_spent"], "date": str(s["date"]),
                            "pieces": [dict(t) for t in titles]})
        return history

def getSessionPieces(session_id):
    with get_db() as database:
        rows = database.execute(
            "SELECT p.id, p.title, sp.referenced_at FROM Session_Pieces sp JOIN Pieces p ON p.id = sp.piece_id WHERE sp.session_id = ? ORDER BY sp.referenced_at",
            (session_id,),
        ).fetchall()
        return [dict(row) for row in rows]


# The four scores from onboarding, plus when they finished. Missing columns read as None.
PROFICIENCY_FIELDS = ("rhythm_level", "intonation_level", "dynamics_level", "range_level")

def getUserProficiency(user_id):
    empty = {k: None for k in (*PROFICIENCY_FIELDS, "onboarded_at")}
    with get_db() as database:
        row = database.execute(
            "SELECT rhythm_level, intonation_level, dynamics_level, range_level, onboarded_at FROM Users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return dict(row) if row else empty

def setUserProficiency(user_id, **levels):
    """Saves the four 1–4 scores and stamps onboarded_at. Raises if a score is missing or out of range."""
    scores = []
    for field in PROFICIENCY_FIELDS:
        n = levels.get(field)
        if not isinstance(n, int) or not 1 <= n <= 4:
            raise ValueError(f"{field} must be 1 to 4")
        scores.append(n)
    with get_db() as database:
        database.execute(
            "UPDATE Users SET rhythm_level=?, intonation_level=?, dynamics_level=?, range_level=?, onboarded_at=CURRENT_TIMESTAMP WHERE id=?",
            (*scores, user_id),
        )

def addUser(name, email):
    email = email.strip().lower()
    with get_db() as database:
        cur = database.execute(
            "INSERT INTO Users (name, email) VALUES (?, ?)",
            (name, email),
        )
        return cur.lastrowid #use this to reference the user in any next steps

def addPiece(user_id, title, composer=None, bpm=None, xml=None, midi=None):
    with get_db() as database:
        cur = database.execute(
            "INSERT INTO Pieces (user_id, title, composer, bpm, xml, midi) VALUES (?, ?, ?, ?, ?, ?)",
            (user_id, title, composer, bpm, xml, midi),
        )
        return cur.lastrowid #use this to reference the piece in any next steps

def addSession(user_id, time_spent, notes=None, piece_ids=(), timer_id=None):
    try:
        with get_db() as database:
            cur = database.execute(
                "INSERT INTO Sessions (user_id, time_spent, session_notes, timer_id) VALUES (?, ?, ?, ?)",
                (user_id, time_spent, notes, timer_id),
            )
            session_id = cur.lastrowid
            database.executemany(
                "INSERT INTO Session_Pieces (session_id, piece_id) VALUES (?, ?)",
                [(session_id, pid) for pid in set(piece_ids)],
            )
            return session_id #use this to reference the session in any next steps
    except IntegrityError:   # this timer was already saved (two tabs, the back button): hand back that row
        with get_db() as database:
            row = database.execute("SELECT id FROM Sessions WHERE timer_id = ? AND user_id = ?", (timer_id, user_id)).fetchone()
        if row is None:
            raise
        return row["id"]

def touchPiece(piece_id):
    with get_db() as database:
        database.execute("UPDATE Pieces SET last_viewed = CURRENT_TIMESTAMP WHERE id = ?", (piece_id,))

def deletePiece(user_id, piece_id):
    """removes a piece from the library with its passages (and their reps), recordings and session links;
    the sessions themselves stay, so practice time totals are kept. Returns whether the piece was theirs."""
    with get_db() as database:
        if not database.execute("SELECT 1 FROM Pieces WHERE id = ? AND user_id = ?", (piece_id, user_id)).fetchone():
            return False
        database.execute("DELETE FROM Sections WHERE piece_id = ?", (piece_id,))   # reps go too (ON DELETE CASCADE)
        database.execute("DELETE FROM Recordings WHERE piece_id = ?", (piece_id,))
        database.execute("DELETE FROM Session_Pieces WHERE piece_id = ?", (piece_id,))
        database.execute("DELETE FROM Pieces WHERE id = ?", (piece_id,))
        return True

def getPieceSeconds(user_id):
    """seconds practiced per piece, from the sessions that referenced it"""
    with get_db() as database:
        rows = database.execute(
            "SELECT sp.piece_id, SUM(s.time_spent) AS seconds FROM Session_Pieces sp JOIN Sessions s ON s.id = sp.session_id WHERE s.user_id = ? GROUP BY sp.piece_id",
            (user_id,),
        ).fetchall()
        return {row["piece_id"]: row["seconds"] for row in rows}

MAX_TAKES = 10   # takes kept for each piece: a new one pushes the oldest out, so Review stays short and the database small

def addRecording(piece_id, audio, name=None):
    with get_db() as database:
        new = database.execute("INSERT INTO Recordings (piece_id, audio, name) VALUES (?, ?, ?)", (piece_id, audio, name)).lastrowid
        database.execute(
            "DELETE FROM Recordings WHERE piece_id = ? AND id NOT IN (SELECT id FROM Recordings WHERE piece_id = ? ORDER BY id DESC LIMIT ?)",
            (piece_id, piece_id, MAX_TAKES),
        )
        return new

def deleteRecording(user_id, recording_id):
    """removes one take; returns whether it was theirs"""
    with get_db() as database:
        return database.execute(
            "DELETE FROM Recordings WHERE id = ? AND piece_id IN (SELECT id FROM Pieces WHERE user_id = ?)",
            (recording_id, user_id),
        ).rowcount > 0

def getRecordings(user_id, piece_id):
    """A piece's takes, newest first, without the audio."""
    with get_db() as database:
        rows = database.execute(
            "SELECT r.id, r.name, r.date_created FROM Recordings r JOIN Pieces p ON p.id = r.piece_id WHERE r.piece_id = ? AND p.user_id = ? ORDER BY r.id DESC",
            (piece_id, user_id),
        ).fetchall()
        return [{**dict(row), "date_created": str(row["date_created"])} for row in rows]

def getRecording(user_id, recording_id):
    with get_db() as database:
        return database.execute(
            "SELECT r.audio FROM Recordings r JOIN Pieces p ON p.id = r.piece_id WHERE r.id = ? AND p.user_id = ?",
            (recording_id, user_id),
        ).fetchone()

# Passages: the bars a musician picks out of a piece to practice (rows in Sections).
# start_measure and end_measure count bars from 1 in score order, so they match the
# printed bar numbers unless the score opens with a pickup bar.

RECENT_REPS = 20   # how many reps the practice page gets back for each passage

def sectionRecord(database, row):
    """a passage with its practice record: recent reps (oldest first) and totals"""
    reps = database.execute(
        "SELECT clean, tempo FROM Section_Reps WHERE section_id = ? ORDER BY id DESC LIMIT ?",
        (row["id"], RECENT_REPS),
    ).fetchall()
    totals = database.execute(
        """SELECT COUNT(*) AS reps, COALESCE(SUM(clean), 0) AS clean, MAX(date) AS last_practiced,
                  MAX(CASE WHEN clean = 1 THEN tempo END) AS best_tempo
           FROM Section_Reps WHERE section_id = ?""",
        (row["id"],),
    ).fetchone()
    return {"id": row["id"], "piece_id": row["piece_id"], "start": row["start_measure"], "end": row["end_measure"],
            "recent": [{"clean": bool(r["clean"]), "tempo": r["tempo"]} for r in reversed(reps)], **dict(totals)}

def getSections(user_id, piece_id):
    """one piece's passages in bar order"""
    with get_db() as database:
        rows = database.execute(
            """SELECT s.id, s.piece_id, s.start_measure, s.end_measure FROM Sections s JOIN Pieces p ON p.id = s.piece_id
               WHERE s.piece_id = ? AND p.user_id = ? ORDER BY s.start_measure, s.end_measure""",
            (piece_id, user_id),
        ).fetchall()
        return [sectionRecord(database, row) for row in rows]

def getSectionRecord(section_id):
    with get_db() as database:
        row = database.execute("SELECT id, piece_id, start_measure, end_measure FROM Sections WHERE id = ?", (section_id,)).fetchone()
        return sectionRecord(database, row) if row else None

def addSection(piece_id, start, end):
    """the passage for these bars, made if it doesn't exist yet; returns (id, created)"""
    with get_db() as database:
        database.execute("BEGIN IMMEDIATE")   # two quick clicks must not make the same passage twice
        row = database.execute(
            "SELECT id FROM Sections WHERE piece_id = ? AND start_measure = ? AND end_measure = ?", (piece_id, start, end)
        ).fetchone()
        if row:
            return row["id"], False
        cur = database.execute("INSERT INTO Sections (piece_id, start_measure, end_measure) VALUES (?, ?, ?)", (piece_id, start, end))
        return cur.lastrowid, True

def moveSection(section_id, start, end):
    """new bars for a passage, keeping its reps; returns the id of another passage that already has
    these bars (nothing changes then), or None once moved"""
    with get_db() as database:
        database.execute("BEGIN IMMEDIATE")
        other = database.execute(
            """SELECT o.id FROM Sections o JOIN Sections s ON s.piece_id = o.piece_id
               WHERE s.id = ? AND o.id != s.id AND o.start_measure = ? AND o.end_measure = ?""", (section_id, start, end)
        ).fetchone()
        if other:
            return other["id"]
        database.execute("UPDATE Sections SET start_measure = ?, end_measure = ? WHERE id = ?", (start, end, section_id))
        return None

def deletePiece(user_id, piece_id):
    """removes a piece and everything hanging off it; returns whether it was this user's"""
    with get_db() as database:
        if not database.execute("SELECT 1 FROM Pieces WHERE id = ? AND user_id = ?", (piece_id, user_id)).fetchone():
            return False
        database.execute("DELETE FROM Section_Reps WHERE section_id IN (SELECT id FROM Sections WHERE piece_id = ?)", (piece_id,))
        database.execute("DELETE FROM Sections WHERE piece_id = ?", (piece_id,))
        database.execute("DELETE FROM Recordings WHERE piece_id = ?", (piece_id,))
        database.execute("DELETE FROM Session_Pieces WHERE piece_id = ?", (piece_id,))
        database.execute("DELETE FROM Pieces WHERE id = ?", (piece_id,))
        return True

def deleteSection(section_id):
    with get_db() as database:
        database.execute("DELETE FROM Sections WHERE id = ?", (section_id,))   # its reps go too (ON DELETE CASCADE)

def addRep(section_id, clean, tempo=None):
    with get_db() as database:
        database.execute("INSERT INTO Section_Reps (section_id, clean, tempo) VALUES (?, ?, ?)", (section_id, int(clean), tempo))
        database.execute("UPDATE Sections SET times_practiced = times_practiced + 1 WHERE id = ?", (section_id,))

def deleteLastRep(section_id):
    """undo: removes the passage's newest rep; returns whether there was one"""
    with get_db() as database:
        gone = database.execute(
            "DELETE FROM Section_Reps WHERE id = (SELECT MAX(id) FROM Section_Reps WHERE section_id = ?)", (section_id,)
        ).rowcount
        if gone:
            database.execute("UPDATE Sections SET times_practiced = CASE WHEN times_practiced > 0 THEN times_practiced - 1 ELSE 0 END WHERE id = ?", (section_id,))
        return bool(gone)

def getPracticeRecord(user_id, sessions=20):
    """what the coach reads, in one connection: recent sessions with their pieces, and every piece with its passages"""
    with get_db() as database:
        recent = []
        for s in database.execute(
            "SELECT id, time_spent, date, session_notes FROM Sessions WHERE user_id = ? ORDER BY date DESC LIMIT ?",
            (user_id, sessions),
        ).fetchall():
            titles = database.execute(
                "SELECT p.title FROM Session_Pieces sp JOIN Pieces p ON p.id = sp.piece_id WHERE sp.session_id = ?",
                (s["id"],),
            ).fetchall()
            recent.append({"date": s["date"], "seconds": s["time_spent"], "notes": s["session_notes"],
                           "pieces": [t["title"] for t in titles]})
        seconds = {row["piece_id"]: row["seconds"] for row in database.execute(
            "SELECT sp.piece_id, SUM(s.time_spent) AS seconds FROM Session_Pieces sp JOIN Sessions s ON s.id = sp.session_id WHERE s.user_id = ? GROUP BY sp.piece_id",
            (user_id,),
        ).fetchall()}
        pieces = []
        for p in database.execute(
            "SELECT id, title, composer, bpm FROM Pieces WHERE user_id = ? ORDER BY COALESCE(last_viewed, date_created) DESC, id DESC",
            (user_id,),
        ).fetchall():
            rows = database.execute(
                "SELECT id, piece_id, start_measure, end_measure FROM Sections WHERE piece_id = ? ORDER BY start_measure, end_measure",
                (p["id"],),
            ).fetchall()
            pieces.append({**dict(p), "seconds": seconds.get(p["id"], 0),
                           "passages": [sectionRecord(database, row) for row in rows]})
        return {"sessions": recent, "pieces": pieces}

_demo_ids = {}   # per database; a guest's page asked three or four times, each a trip to the database

DEMO_EMAIL = "sample.user@example.com"

STARTER_EMAIL = "starter.pieces@example.com"

def _fixedUser(name, email):
    fallback = using_fallback() and not getattr(_tl, "pg", False)
    where = (FALLBACK_DB if fallback else DATABASE_URL or DB_NAME, email)
    if where not in _demo_ids:
        with get_db() as database:
            database.execute("INSERT OR IGNORE INTO Users (name, email) VALUES (?, ?)", (name, email))
            uid = database.execute("SELECT id FROM Users WHERE email = ?", (email,)).fetchone()[0]
            if isinstance(database, PostgresDB) != (where[0] != FALLBACK_DB):
                return uid   # the database changed under us: answer, but don't cache it
            _demo_ids[where] = uid
    return _demo_ids[where]

def demoUser():
    """One shared user until Google login lands; then use the signed-in user's id instead."""
    return _fixedUser("Sample User", DEMO_EMAIL)

def starterUser():
    """Holds the pieces every new account and guest is given a copy of; nobody signs in as it."""
    return _fixedUser("Starter Pieces", STARTER_EMAIL)

def isDemoUser(user_id):
    """True for the Sample User and for every guest made from it (they skip onboarding)."""
    if user_id == demoUser():
        return True
    row = getUserById(user_id)
    return bool(row and row["email"].endswith(GUEST_DOMAIN))

# Continue as guest makes a throwaway user with its own copy of the starter pieces,
# so one guest deleting a piece never touches another. They are removed after GUEST_HOURS.
GUEST_DOMAIN = "@guest.niceplates"
GUEST_HOURS = 24

def copyStarterPieces(user_id):
    """Copies the starter pieces and their passages into user_id's library."""
    starter = starterUser()   # resolve before opening a second connection
    with get_db() as database:
        for p in database.execute(
            "SELECT id, title, composer, bpm, midi, xml FROM Pieces WHERE user_id = ? ORDER BY id", (starter,)
        ).fetchall():
            new = database.execute(
                "INSERT INTO Pieces (user_id, title, composer, bpm, midi, xml) VALUES (?, ?, ?, ?, ?, ?)",
                (user_id, p["title"], p["composer"], p["bpm"], p["midi"], p["xml"]),
            ).lastrowid
            for s in database.execute(
                "SELECT start_measure, end_measure FROM Sections WHERE piece_id = ?", (p["id"],)
            ).fetchall():
                database.execute("INSERT INTO Sections (piece_id, start_measure, end_measure) VALUES (?, ?, ?)",
                                 (new, s["start_measure"], s["end_measure"]))

def deleteUser(database, user_id):
    pieces = "SELECT id FROM Pieces WHERE user_id = ?"
    sessions = "SELECT id FROM Sessions WHERE user_id = ?"
    database.execute(f"DELETE FROM Section_Reps WHERE section_id IN (SELECT id FROM Sections WHERE piece_id IN ({pieces}))", (user_id,))
    database.execute(f"DELETE FROM Sections WHERE piece_id IN ({pieces})", (user_id,))
    database.execute(f"DELETE FROM Recordings WHERE piece_id IN ({pieces})", (user_id,))
    database.execute(f"DELETE FROM Session_Pieces WHERE piece_id IN ({pieces}) OR session_id IN ({sessions})", (user_id, user_id))
    database.execute("DELETE FROM Sessions WHERE user_id = ?", (user_id,))
    database.execute("DELETE FROM Pieces WHERE user_id = ?", (user_id,))
    database.execute("DELETE FROM Users WHERE id = ?", (user_id,))

def deleteAccount(user_id):
    with get_db() as database:
        deleteUser(database, user_id)

def setUserName(user_id, name):
    with get_db() as database:
        database.execute("UPDATE Users SET name = ? WHERE id = ?", (name, user_id))

def deleteStaleGuests(hours=GUEST_HOURS):
    cutoff = (datetime.now(timezone.utc) - timedelta(hours=hours)).strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as database:
        for row in database.execute(
            "SELECT id FROM Users WHERE email LIKE ? AND date_registered < ?", ("%" + GUEST_DOMAIN, cutoff)
        ).fetchall():
            deleteUser(database, row["id"])

def addGuest():
    """A fresh guest with the starter pieces; clears out old guests first."""
    deleteStaleGuests()
    uid = addUser("Guest", f"{uuid.uuid4().hex}{GUEST_DOMAIN}")
    copyStarterPieces(uid)
    return getUserById(uid)
