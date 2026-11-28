# The Nice Plates, capstone talk

The slides for our final presentation. It is an HTML deck (reveal.js, one canvas animation per slide) and it runs offline, straight from the folder.

## Get it
1. Download the zip: https://github.com/kava117/The-Nice-Plates/archive/refs/heads/presentation.zip (or on GitHub: the `presentation` branch, **Code**, **Download ZIP**).
2. Unzip it.
3. Double-click `index.html`. Chrome is the tested browser.

`script.pdf` is what to say at each press. `deck-backup.pdf` is every slide as a still picture, in case the laptop can't run the deck.

## Run it
1. Double-click `index.html`. Chrome is the tested browser.
2. Press `F` for fullscreen. That key press also lets the video and the piano play with sound.
3. Press `S` for speaker view: the script, the next press and a timer.
4. Right arrow or space: next step. Left arrow: back. `ESC`: all slides.
5. `R` replays the current slide (on the live score and on the last slide it plays the piano again). `M` turns the piano off or on. On the demo slide, `D` plays the backup recording and `D` again comes back.

14 slides, 35 presses. The piano plays twice by itself: four bars when the page comes alive (slide 5, second press), and the last four bars on the closing slide.

## Videos (drop them in, no rebuild)
- `assets/video/struggle.mp4`: the cold open. One press freezes its last frame into a browser full of paywalls.
- `assets/video/demo-backup.mp4`: a screen recording of the demo, for when the Wi-Fi or the site fails.

## Edit
- This branch holds only the deck. It shares no history with `main`, so don't merge it; commit changes to the deck here.
- Words: `script.md`, one `## key` per slide; each `[→]` is one press. Numbers and their sources: `facts.md`.
- After editing `js/` or `script.md`: `npm install` once, then `sh tools/build.sh`.
- Checks (need `python3 -m http.server 8765 --bind 127.0.0.1` in this folder): `ALLOW_MISSING=struggle.mp4,demo-backup.mp4 python3 tools/audit.py 3` walks every press and reports layout problems; `MANUAL=1 python3 tools/shoot_seq.py out SLIDE t1 sA p t0.5 sB` shoots frames on the slide clock.
- `deck-backup.pdf` holds every slide at rest, for anything that only takes still slides.

## Files
- `js/anim/`: one module per animated slide. `tnp.js` holds the shared pieces: the app's Ode to Joy drawn by OpenSheetMusicDisplay, the printed page, the piano, the paywall window and the receipt.
- `js/anim/page.js` is the page itself, in three modes: printed (slide 3), alive (slide 5), and the last line (slide 13).
- `assets/photos/`: real screens from the app (main, Nov 23, sample data) and Robert's whiteboard sketch from Sep 21.
- `assets/score/`, `assets/piano/`: the app's own score and the Salamander piano samples (CC BY 3.0).
- `vendor/`: reveal.js, OpenSheetMusicDisplay (BSD 3-Clause), fonts (OFL).
