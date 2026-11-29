# Facts
Every number and claim in the deck and the script, with where it came from. Prices were checked on 23 November 2026. The screens, the GitHub pages and the Azure pages were captured on 28 November 2026.
If a claim is not here, it does not go in the talk.

## Where the pictures came from
| Pictures | How they were made |
|---|---|
| `assets/real/app/` | The team's app, main branch (commit 27660f0 of Nov 23), run on a laptop on Nov 28 and signed in as a guest. A new guest gets the three starter pieces (Air, Ode to Joy, Minuet in G). The practice times on Home, Progress and Review are sample data added for the pictures. |
| `assets/real/gh/` | GitHub's own pages for kava117/The-Nice-Plates, logged out, dark theme, New York time: the front page, all 372 rows of the commit list, the closed pull requests, `render.yaml`, `app.py`. Nothing in them is redrawn. Some are cut down to one row or a few lines. |
| `assets/real/azure/` | The Azure portal's pages for our container app `nice-plates-homr`: its header, Containers (2 CPU cores, 4 Gi), and Metrics (Max Replica Count, last 30 days). |
| `assets/photos/whiteboard.jpg` | Robert's sketch, from the repository: `music-app-home/home_imgs/whiteboard-sketch.jpg`. |

## Claims
| Slide | Claim | Source |
|---|---|---|
| bill | $8.99 for one song | musicnotes.com, "Hallelujah" (Leonard Cohen), Piano/Vocal/Guitar, single purchase: https://www.musicnotes.com/sheetmusic/leonard-cohen/hallelujah/MN0053359 |
| bill | Free trial: $0 today, then $36.99 a year | musicnotes.com/pro, Pro plan with a 7-day free trial; the page reads "Due today: $0, then $36.99 / year" |
| bill | Fender Play: $149.99 a year | Fender Play annual plan on fender.com (the page refuses scripted reads; its text came through a search index) and MusicRadar's 2025 review: $19.99 a month or $149.99 a year |
| bill | A lesson: about $50 an hour | PlayGuitar.com 2026 data: US national median $50 an hour for a guitar lesson (seen in a search summary; open the page once before the talk). Lessons.com gives $40 to $90 an hour |
| bill, free | $208.98 | the four lines added: 8.99 + 0 + 149.99 + 50 |
| alone | 9 in 10 new guitarists quit within a year | Fender CEO Andy Mooney in interviews from 2015 to 2022 (Guitar World; Fortune, Oct 2022). Fender's own figure, not independently checked |
| alone, close, next | The score is Ode to Joy | the app's own starter piece, `music-app-home/OdeToJoy.musicxml` (public domain), drawn by OpenSheetMusicDisplay, the renderer the app uses. The piano is the app's Salamander samples |
| demo | The practice page the printed page turns into | a real screen of the app (see above), at 1280 by 800 with the score zoomed to four bars a line. The slide stops there and hands over to the live demo |
| demo, after D | The fallback (D on the demo slide) | the demo's path played over real screens of the app, for when the site is down: Listen, a passage, Auto-mark, the coach. The passage was made the way a person makes it: + Passage, then a drag across bars 5 to 8 |
| demo, after D | "3 correct in a row at 80 bpm", and the Try 90 bpm button | the app's own line after Yes was pressed three times with the tempo at 80. `passages.js`: STREAK = 3, and the offer is the tempo plus 10 |
| demo, after D | Auto-mark: "Bar 6: G♯ instead of F♯" | a real run of Auto-mark. The app's own piano samples were played into its microphone input (the test browser's microphone was replaced with that sound): bars 5 to 8 at 80 bpm, with a G sharp in place of the third note of bar 6. The line and the mark on bar 6 are what the app answered. In the fallback the piano plays the same notes again, at 100 bpm so the wait is shorter |
| demo, after D | The coach's answer | the panel is the app's real coach panel. The answer in it is staged: the server's reply was replaced with our own text, written in the coach's format from `coach.py` (first line the next step, then why). The local API key is out of date, and the live site's shared demo account stays untouched |
| demo | What the deck draws over the screens | the yellow reading line, the mouse pointer, the moving green cursor (drawn where the app draws its own, same size and colour), the yellow dots on heard notes, and the bar of note names at the top |
| system | Flask on Render's free tier, 512 MB | the app README ("Deploying on Render"); `render.yaml` lines 7 to 9: `name: the-nice-plates`, `runtime: python`, `plan: free` |
| system, struggles | homr on Azure: 4 GB, asleep with 0 replicas until a photo arrives | Azure portal and `az containerapp list` on Nov 28: `nice-plates-homr`, East US, 2 vCPU, 4 Gi, min replicas 0, max 1, current replicas 0. `az containerapp update ... --memory 4.0Gi --min-replicas 0` is in the README |
| system | claude-haiku-5-5 reads a page homr can't, and is the coach | the app README: `CLAUDE_MODEL` and `COACH_MODEL` both default to `claude-haiku-5-5`; "Claude reads the upload instead" when homr can't |
| system, free | Under a cent a page when Claude reads it | the app README, CLAUDE_MODEL: "under a cent a page" |
| system | The table names | `database/database.py`: Users, Pieces, Sections, Section_Reps, Sessions, Recordings (Session_Pieces also exists and is left off) |
| system | The routes on the wires | the app README's API table: `POST /api/pieces`, `GET /api/pieces/<id>/musicxml`, `POST /api/sections/<id>/reps`, `POST /api/coach`. `POST /read` is the homr box's route (`homr_service/server.py`) |
| system | Auto-mark's listening stays in the browser | the app README: basic-pitch "runs in the browser, so nothing is recorded or sent". A take you record on purpose is uploaded and saved; the script only makes the claim about Auto-mark |
| sketch | Whiteboard from September 21, and the commit under it | `whiteboard-sketch.jpg` was added in commit b04ec16 by Robert (Astute3) on Sep 21: "Changed home page according to meeting..." |
| sketch | The commit under Home | f7fd8bb, Madhav (mkhanal3145), Nov 13: "Home: back to Ava's layout (stat tiles, pieces beside the actions tile), keeping the sharp previews" |
| rhythm | Monday and Thursday meetings | the team contract: meetings every Monday and Thursday |
| rhythm | 372 commits; one block per commit | GitHub's commit list for main, Sep 16 to Nov 23 (also `git rev-list --count`). Each block sits on the New York day GitHub files the commit under |
| rhythm | Commits on 35 of the 69 days; the biggest day Nov 11 with 58 | counted from the 372 rows by New York date. In UTC the same day holds 83, which is why other tools show a larger number |
| rhythm | 35 merged pull requests | GitHub API, Nov 28: 38 pull requests opened, 35 merged, 2 closed without merging, 1 open |
| rhythm | The six pull requests shown | #6 and #7 merged Oct 5, #4 on Oct 14, #12 on Oct 15, #21 on Oct 28, #28 on Nov 11. Authors: Ava (kava117), Zachary (ZSRoach), Robert (Astute3), Madhav (actionproject-madhav) |
| rhythm | Sign in on the 15th | pull request #13, "Merge google oauth log-in and flask session management", merged Oct 15 |
| struggles | homr needs about 1 GB, more on a big page; the free plan has 512 MB | `render.yaml` line 18: "homr needs ~1 GB of RAM; the free plan has 512 MB". The README: "homr peaks at about 1.7 GB on a 300 DPI page". The three squares are to scale by area: 512 MB, 1.7 GB, 4 GB |
| struggles | Asleep for 30 days, awake three times | Azure portal, Metrics, Max Replica Count for `nice-plates-homr`, last 30 days as of Nov 28: 0, with three short periods at 1 |
| struggles | Render wipes the disk on every deploy | `app.py` lines 43 to 46, and `render.yaml` lines 3 and 4. The three rows on the slide are table names; no real data is shown |
| struggles | Moved to Postgres on Neon | commit c4a7081, Oct 24: "Database: use Postgres when DATABASE_URL is set, SQLite otherwise" |
| struggles | Three pull requests merged within an hour on Oct 15 | GitHub API merge times: #11 at 12:53 pm, #13 at 1:14 pm, #12 at 1:41 pm, New York time. The pile is the nine merge commits of Oct 14 and 15 as GitHub lists them; two of their messages say which side of a conflict was kept |
| struggles | Ten pull requests merged before lunch on Nov 11 | #28 to #37, merged between 6:24 and 11:12 am, New York time |
| demo | First load can take 40 seconds | measured on Nov 28: the sleeping free server answered its first page in 41.7 seconds |
| next | Ideas, not built yet | tabs (none of the OMR tools the team tried reads tablature: `fileConversion/notes.txt`), an accompanist that follows tempo, a class view linked to Canvas (the team outline's future work). The fret numbers are worked out from the notes for a guitar in standard tuning. The five student names are made up |
