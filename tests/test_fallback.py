"""Postgres unreachable: every page still opens, from the local fallback file with the starter pieces."""
import psycopg
import pytest

from support import db, flask_app


class Unreachable:
    def __init__(self):
        raise OSError("connection refused")


@pytest.fixture
def pg_down(monkeypatch, tmp_path):
    monkeypatch.setattr(db, "POSTGRES", True)
    monkeypatch.setattr(db, "PostgresDB", Unreachable)
    monkeypatch.setattr(db, "FALLBACK_DB", str(tmp_path / "fallback.db"))
    monkeypatch.setattr(db, "_pg_down_until", 0.0)
    monkeypatch.setattr(db, "_fallback_ready", False)
    monkeypatch.setattr(db, "_probing", True)   # no background probe here
    monkeypatch.setattr(db, "_demo_ids", {})


@pytest.mark.parametrize("path", ["/", "/home", "/library", "/practice", "/review", "/healthz"])
def test_pages_open(pg_down, path):
    assert flask_app.test_client().get(path).status_code == 200


def test_guest_gets_the_starter_pieces(pg_down):
    client = flask_app.test_client()
    assert client.get("/login/guest").status_code == 302
    page = client.get("/library").get_data(as_text=True)
    for title in ("Ode to Joy", "Minuet in G", "Air"):
        assert title in page


def test_sample_user_can_open_ode_to_joy(pg_down):
    titles = {p["title"] for p in db.getPieces(db.demoUser())}
    assert "Ode to Joy" in titles


def test_fallback_ids_never_match_a_postgres_user(pg_down):
    assert db.demoUser() > 1_000_000_000


class DiesMidRequest:
    """Connects, then the first query finds Postgres gone."""
    def execute(self, *args):
        raise psycopg.OperationalError("server closed the connection unexpectedly")
    def commit(self): pass
    def rollback(self): pass
    def close(self): pass


def test_a_page_survives_postgres_dying_during_it(pg_down, monkeypatch):
    monkeypatch.setattr(db, "PostgresDB", DiesMidRequest)
    monkeypatch.setattr(db, "psycopg", psycopg, raising=False)
    assert flask_app.test_client().get("/home").status_code == 200
    assert db.using_fallback()
