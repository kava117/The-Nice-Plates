# The Nice Plates
Speaker script. [→] means press the right arrow; the counts match the deck (17 presses). About 12 minutes with the opening video and the demo. Anyone can read any part.

## open
(The video plays, about 60 seconds. It ends on "There has to be a better way.")

[→] (The video freezes into a browser window and eight paywalls land on it. Wait for the last one.)

## bill
That was one song. Here's what it costs.

[→] (The four lines print by themselves, about ten seconds. Read each one as it prints.) The sheet music is $8.99. Then a free trial that turns into $36.99 a year. An app to learn it is $149.99 a year. And a teacher, who can tell you when you're wrong, is about $50 an hour.

That's $208.98, and he still hasn't played a note. A lot of the internet works this way now. The useful things sit behind a subscription.

## alone
So you take the free route. You find a PDF and print it.

[→] You want to hear how it goes, and it's paper. You want to loop the hard bars, and you can't select a bar on paper.

[→] You play it, and nothing hears you. Then you wonder what to practice next, and nothing answers.

[→] Fender, the guitar company, says nine in ten new guitarists quit within their first year.

(Pause.)

## title
We kept coming back to one question. What if the page could listen?

We're The Nice Plates: Madhav, Robert, Ava and Zachary. This is our capstone.

## demo
This is the same page. (It slides into our site and the yellow line reads it, about four seconds.) You upload a photo, and the site reads it and draws the music again as a real score. That score can do the four things the paper couldn't. Zachary will show you.

[→] (The window moves aside for the address and the QR code. Zachary takes over.)

SPEAKER: Zachary

(Live demo, 4 to 5 minutes. Open the site 5 minutes early: the free server sleeps, and the first load can take 40 seconds.)

A path that works: Home, upload a photo, make a passage on Ode to Joy and practice it, let Auto-mark catch a wrong note, ask the coach, then open Progress.

(If the Wi-Fi or the site fails, press D. The deck plays that path by itself over real screens of the site, about 45 seconds. Say the next paragraph over it. D again comes back, and R starts it again.)

(Only after D.) Press Listen and it plays the piece on a piano while a cursor follows the notes. Drag across bars 5 to 8 and you have a passage. After each try you answer yes or not yet, and after three correct in a row it offers a faster tempo. Auto-mark answers for you. It listens through the microphone while you play. Here it heard a G sharp where the page says F sharp, and it marked bar 6. If you don't know what to do next, you ask the coach. It reads your practice record and gives you a next step.

## system
This is the whole system on one page. Your browser talks to one Flask app on Render's free tier. Flask talks to homr on Azure, to Claude, and to a Postgres database on Neon.

[→] Here's an upload. The photo goes to Flask, and Flask hands it to homr, an open source model that reads sheet music. homr has its own box on Azure, and the box is asleep until a photo arrives. The notes come back as MusicXML, Postgres keeps them, and your browser draws the score. If homr can't read a page, Claude reads it, for under a cent.

[→] And here's practice. Auto-mark does its listening in your browser, so that audio never leaves your laptop. What we save is each rep. When you ask the coach, Flask sends your practice record to Claude and brings the answer back.

## free
So here's that bill again.

[→] (The lines change one at a time, about five seconds.) You bring your own sheet music. You don't need a card. It plays and loops, it marks your tries, and it coaches you. The total is zero. On our side it costs under a cent when Claude has to read a page.

## sketch
This is where it started. Robert drew this on a whiteboard at our meeting on September 21.

[→] And this is Home today. The sidebar is there, and so are the piece tiles, the time practiced and the streak. Under each picture is the commit that put it there.

## rhythm
Now the teamwork. This is our repository on GitHub, starting from its first week. Our contract said two meetings a week, Monday and Thursday.

[→] This is what happened after that. Every block is one commit. (The sweep takes about eight seconds. Talk over it.) We have four schedules and other classes, so the work came in bursts. We committed on 35 of the 69 days, and the biggest was November 11, with 58 commits.

[→] These are pull requests we merged, at least one from each of us. Pages and a database came in early October. The score and sign in came on the 15th, listening on the 28th, and the fixes from our user interviews on November 11. In all it's 372 commits and 35 merged pull requests.

## struggles
Three things broke along the way.

The first was memory. This is our deploy file, and line 18 says it. homr needs about a gigabyte, more on a big page, and the free plan has 512 megabytes. (The block lands on the small square and doesn't fit. A few seconds later the fix plays by itself.) So homr got its own box on Azure with four gigabytes, and it sleeps until someone uploads. The chart is its last 30 days. It was awake three times.

[→] The second was the database. It was a file on the server's disk, and Render wipes that disk on every deploy. (The deploy line takes the rows.) Every deploy took the accounts, the pieces and the practice history with it. We moved the database to Postgres on Neon, off the server, and now a deploy takes nothing.

[→] The third was merging. On October 15, three pull requests that touched the same files were merged within an hour, and this pile is what our history looked like. After that we kept pull requests small. On November 11, ten of them went in before lunch.

## next
Here's where it could go next.

[→] Guitar tab comes first, since the video was about a guitar. The notes stay the same and are written as frets.

[→] Then a piano part that follows you. The listening that catches a wrong note can also hear you slow down, so the accompaniment could wait for you.

[→] And classes. A teacher assigns bars 5 to 8 through Canvas and sees who practiced them.

## close
(The last four bars play, about ten seconds.)

What if the page could listen? Now it does.

Thank you.

## sources
(Questions. The sources and pictures stay up.)
