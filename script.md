# The Nice Plates
Speaker script. [→] means press the right arrow; the counts match the deck (35 presses). About 14 minutes with the opening video and the demo. Anyone can read any part.

## open
(The video plays, about 60 seconds. It ends on "There has to be a better way.")

[→] (On the frozen frame. Let the paywalls land, then go on.)

## bill
That was one song. Here's the bill.

[→] The sheet music: $8.99. [→] A free trial. Free today, then $36.99 a year. [→] An app to learn it: $149.99 a year. [→] And someone who tells you when you're wrong: about $50 an hour.

$208.98, and he still hasn't played a note. A lot of the internet works like this now. If it's useful, it sits behind a subscription.

## alone
So you take the free route. You find a PDF and print it.

[→] You want to hear how it goes. It's paper. [→] You want to loop the hard bars. You can't select a bar on paper. [→] You play it, and nobody listens. [→] And you don't know what to practice next.

[→] Fender, the guitar company, says 9 in 10 new guitarists quit within their first year.

(Pause.)

## title
We kept coming back to one question. What if the page could listen?

We're The Nice Plates: Madhav, Robert, Ava and Zachary. This is our capstone.

## alive
Same page. [→] (The page fills the screen. Wait for the yellow line to cross it.) The site reads the photo and turns it into a real score.

[→] Press Listen and it plays, and a cursor follows along. (The piano plays four bars, about ten seconds. Let it finish.)

[→] Drag across bars 5 to 8 and that's a passage. It loops. After each try you mark yes or not yet, and three clean in a row offers a faster tempo.

[→] Turn on Auto-mark and it listens while you play, and marks the bar where you slipped.

[→] And when you don't know what to do next, the coach reads your practice record and gives you one next step.

All of it is free. Zachary will show you the real thing.

## demo
SPEAKER: Zachary

(Live demo, 4 to 5 minutes. Open the site 5 minutes early: the free server sleeps, and the first load is slow. If the Wi-Fi or the site fails, press D for the backup recording, and D again to come back.)

A path that works: Home, upload a photo, make a passage on Ode to Joy and practice it, let Auto-mark catch a wrong note, ask the coach, then open Progress.

## stack
Here's what happens to a photo when you upload it.

[→] It goes to Flask, one Python app on Render's free tier.

[→] Flask hands the page to homr, an open source model that reads sheet music. It finds every mark on the page, and each note comes out as data. homr needs 1.7 gigabytes of memory and our free server has 512 megabytes, so homr runs on its own box on Azure that sleeps when nobody is uploading.

[→] If homr can't read a page, Claude reads it instead, for under a cent a page.

[→] The notes, and every rep you practice, go into Postgres.

[→] And back on your laptop, the browser draws the score, plays it and listens to you.

## free
So here's the bill again. [→] Your own sheet music. No trial, no card. Listening and looping. Auto-mark and the coach. [→] Zero. On our side, it costs under a cent each time Claude reads a page.

## sketch
This is where it started: a whiteboard sketch from September 21. [→] And this is Home today. The sidebar, the tiles, time practiced, the streak. We built what we drew.

## rhythm
Now the teamwork. Our contract said two meetings a week, Monday and Thursday, and about eight hours each.

[→] Here's what happened. Every block is one commit. (The sweep takes about six seconds. Talk over it.) Four people, four schedules, other classes, other deadlines. The work came in bursts.

[→] And it still landed. Pages and a database in early October. Scores and sign in by the 15th. Listening by the 28th. UI and accessibility fixes in November. 372 commits and 31 pull requests.

## struggles
Three things broke.

[→] homr needs 1.7 gigabytes, and the free server has 512. It didn't fit. [→] So homr got its own box on Azure, and it sleeps until someone uploads.

[→] Every redeploy wiped the database: accounts, pieces, practice history. [→] We moved it to Postgres on Neon, off the server. Now a redeploy takes nothing.

[→] And four people in one codebase meant two long branches could change the same page. [→] We learned to keep pull requests small and have someone check each one before it merges.

## next
Where it goes next.

[→] Guitar tabs first, since the video was a guitar, then any instrument. [→] Practice from your phone, propped on the music stand. [→] A piano part that follows you. The same listening that catches a slip can hear when you slow down, so the accompaniment waits for you. [→] And classes: a teacher assigns bars 5 to 8 through Canvas and sees who practiced them.

## close
(The last four bars play, about ten seconds.)

What if the page could listen? Now it does.

Thank you.

## sources
(Questions. The sources and pictures stay up.)
