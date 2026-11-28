# Facts
Every number and claim in the deck and the script, with where it came from. Checked 23 November 2026; the slides were redrawn on 27 November with the same facts.
If a claim is not here, it does not go in the talk.

| Slide | Claim | Source |
|---|---|---|
| bill | $8.99 for one song | musicnotes.com, "Hallelujah" (Leonard Cohen), Piano/Vocal/Guitar, single purchase: https://www.musicnotes.com/sheetmusic/leonard-cohen/hallelujah/MN0053359 |
| bill | Free trial: $0 today, then $36.99 a year | musicnotes.com/pro, Pro plan with a 7-day free trial; the page reads "Due today: $0, then $36.99 / year" |
| bill | Fender Play: $149.99 a year | Fender Play annual plan on fender.com (the page refuses scripted reads; its text came through a search index) and MusicRadar's 2025 review: $19.99 a month or $149.99 a year |
| bill | A lesson: about $50 an hour | PlayGuitar.com 2026 data: US national median $50 an hour for a guitar lesson (seen in a search summary; open the page once before the talk). Lessons.com gives $40 to $90 an hour |
| bill, free | $208.98 | the four lines added: 8.99 + 0 + 149.99 + 50 |
| alone | 9 in 10 new guitarists quit within a year | Fender CEO Andy Mooney in interviews from 2015 to 2022 (Guitar World; Fortune, Oct 2022). Fender's own figure, not independently checked |
| alone, alive, stack, next, close | The score is Ode to Joy | the app's own starter piece, music-app-home/OdeToJoy.musicxml (public domain), drawn by OpenSheetMusicDisplay, the renderer the app uses. The piano is the app's Salamander samples |
| alive | Three clean in a row offers a faster tempo, 10% at a time | music-app-home/passages.js: STREAK = 3, the offer is the tempo plus 10 |
| alive | Auto-mark listens and marks the bar where you slipped | the app README (the Listen section, now the Auto-mark button): it "says where (a wrong note, a missed note, or where you stopped) and marks those bars". The wrong note in bar 6 on the slide is staged to show this; it is not a recording of a real try |
| alive | The coach's line | written in the coach's own format from coach.py (first line: which bars, what tempo percent, how many clean reps; then why) for a passage with 2 misses and then 3 clean reps at 80%. Not a captured reply: the local API key is out of date, and the live site's shared demo account stays untouched before the demo |
| stack | Flask on Render's free tier; homr on Azure, asleep when idle; Claude when homr can't read a page; Postgres on Neon | the app README ("How it all fits together", "Deploying on Render", "homr on Azure") and the Nov 23 commit about Neon |
| stack | The yellow boxes, and the notes as data | The boxes are found by the slide itself from the printed line's own pixels, to show what a music reader does. They are not homr's output. The pitches and beats under them are the notes in OdeToJoy.musicxml, bars 1 to 4 |
| stack, struggles | homr needs about 1.7 GB; the free server has 512 MB; the Azure box has 4 GB and sleeps | the app README: "homr peaks at about 1.7 GB on a 300 DPI page", "The free box has 512 MB", `--memory 4.0Gi --min-replicas 0`. On the struggles slide the three squares are drawn to scale by area |
| stack, free | Under a cent a page when Claude reads it | the app README, CLAUDE_MODEL: "under a cent a page" |
| stack | The browser draws, plays and listens | the app README: OpenSheetMusicDisplay draws, Tone.js plays, Spotify's basic-pitch runs in the browser |
| sketch | Whiteboard from September 21 | music-app-home/home_imgs/whiteboard-sketch.jpg, added by Robert Harvie on 2026-09-21 ("Changed home page according to meeting") |
| sketch, next | Screens of the app | The Nice Plates on main (27660f0), run locally on Nov 23 with sample practice data (10 sessions, 2 passages). The phone picture is the same build in a phone-sized window |
| rhythm | Monday and Thursday meetings, about 8 hours a week each | the team contract: meetings every Monday and Thursday, and "an average of 8 hours a week to the project" |
| rhythm, struggles | One block per commit; 372 commits; 31 pull requests | git history of kava117/The-Nice-Plates main, Sep 16 to Nov 23, 2026 (`git rev-list --count`, merge commits titled "Merge pull request") |
| rhythm | Pages and a database (Oct 5), scores and sign in (Oct 15), listening (Oct 28), UI and accessibility fixes (November) | merged pull requests #6 and #7 on Oct 5, #12 and #13 on Oct 15, #21 on Oct 28, #28 to #37 on Nov 10 and 11 |
| struggles | Every redeploy wiped the database | the app README: SQLite "on the instance disk, which Render wipes on every deploy and every spin-down". The four table rows on the slide are sample rows |
| struggles | Checked before merge | the team contract: "All code needs to be validated by another team member before being merged" |
| next | Ideas, not built yet | tabs (none of the OMR tools the team tried reads tablature: fileConversion/notes.txt), phones, an accompanist that follows tempo, a class view linked to Canvas (the team outline's future work). The fret numbers are worked out from the notes for a guitar in standard tuning. The five student names are made up |
