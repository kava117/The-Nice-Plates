# The Nice Plates, capstone talk

The slides for our final presentation. It is an HTML deck (reveal.js, one canvas animation per slide) and it runs offline, straight from the folder.

## Get it
1. Download the zip: https://github.com/kava117/The-Nice-Plates/archive/refs/heads/presentation.zip (or on GitHub: the `presentation` branch, **Code**, **Download ZIP**).
2. Unzip it.
3. Double-click `index.html`. Chrome is the tested browser.

`script.pdf` is what to say at each press. `deck-backup.pdf` is every slide as a still picture, in case the laptop can't run the deck.

## Run it
1. Double-click `index.html`.
2. Press `F` for fullscreen. That key press also switches the sound on.
3. Press `S` for speaker view: the script, the next press and a timer.
4. Right arrow or space: next step. Left arrow: back. `ESC`: all slides.
5. `M` turns all sound off or on. `R` replays the current slide. On the demo slide, `D` plays the fallback and `D` again comes back.

13 slides, 17 presses. Several slides play a sequence by themselves after one press, and `script.md` says how long each takes.

## If the site is down
Slide 5 ends on "Live demo", the address and a QR code, and the demo itself happens in the browser. If the Wi-Fi or the site fails, press `D` on that slide. The deck then plays the demo's path by itself over real screens of the site, about 45 seconds: Listen, a passage, Auto-mark catching a wrong note, and the coach. The words to say over it are in the script.

## Sound
The deck makes sound, so plug the laptop into the room's speakers and check the level before the talk.
- The piano plays by itself on the closing slide (the last four bars), and twice in the demo fallback if you press `D`.
- There are short quiet sounds on other slides: the receipt printing, a tick for each commit, a plucked string for each fret. They are made in the browser; there are no sound files besides the piano samples.

## Videos (drop them in, no rebuild)
- `assets/video/struggle.mp4`: the cold open. One press freezes its last frame into a browser full of paywalls.
- `assets/video/demo-backup.mp4`: optional. If this file is there, `D` on the demo slide plays it. Without it, `D` plays the fallback that is built in.

## What is real in it
The screens of the app, the GitHub pages and the Azure pages under `assets/real/` are captures, cut to size and not redrawn. `facts.md` lists how each was made and the source of every number in the talk.

## Edit
- This branch holds only the deck. It shares no history with `main`, so don't merge it; commit changes to the deck here.
- Words: `script.md`, one `## key` per slide; each `[→]` is one press. Numbers and their sources: `facts.md`.
- After editing `js/` or `script.md`: `npm install` once, then `sh tools/build.sh`.
- Checks (need `python3 -m http.server 8765 --bind 127.0.0.1` in this folder): `ALLOW_MISSING=struggle.mp4,demo-backup.mp4 python3 tools/audit.py 16` walks every press and reports layout problems; `MANUAL=1 python3 tools/shoot_seq.py out SLIDE t1 sA p t0.5 sB` shoots frames on the slide clock.

## Files
- `js/anim/`: one module per animated slide.
- `js/anim/tnp.js`: the shared pieces. The app's Ode to Joy drawn by OpenSheetMusicDisplay, the printed page, the piano, the paywall window, the receipt.
- `js/anim/sfx.js`: the small sounds. `js/anim/real.js` and `real.json`: the captured pictures and where things sit inside them.
- `assets/real/`: the captures. `assets/photos/whiteboard.jpg`: Robert's sketch from Sep 21.
- `assets/score/`, `assets/piano/`: the app's own score and the Salamander piano samples (CC BY 3.0).
- `vendor/`: reveal.js, OpenSheetMusicDisplay (BSD 3-Clause), fonts (OFL).
