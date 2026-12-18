<div align="center">

<img src="docs/images/app-icon-1024.png" width="120" alt="Ash app icon">

# Ash · a desktop companion for macOS

**A sassy little firefighter who lives in the corner of my Mac, keeps me watered, stretched and blinking, records the hours I actually work, and, since v2.0, has a life after hours too: his own clothes, his cat Ember, bedtimes, birthdays and holidays.**

![macOS](https://img.shields.io/badge/macOS-11%2B-1e2948?logo=apple&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-JXA%20%2B%20web-c82626?logo=javascript&logoColor=white)
![HTML/CSS](https://img.shields.io/badge/HTML%20%2F%20CSS-character%20%26%20UI-1e2948?logo=html5&logoColor=white)
![Art](https://img.shields.io/badge/art-Recraft-c82626)
![Built with](https://img.shields.io/badge/built%20with-Claude-1e2948)
![Status](https://img.shields.io/badge/status-in%20daily%20use-2e7d32)

<br>

<table>
<tr>
<td align="center" width="50%"><img src="docs/gifs/walk-v1-before.gif" width="380" alt="Ash's original four-frame walk"><br><b>Before</b> · v1.0<br><sub>Four generated frames</sub></td>
<td align="center" width="50%"><img src="docs/gifs/walk-v2-after.gif" width="380" alt="Ash's new twelve-frame walk from a cut-out puppet rig"><br><b>After</b> · v2.0<br><sub>Twelve frames from a cut-out puppet rig</sub></td>
</tr>
</table>

</div>

---

## What's new in v2.0: "Off duty"

Ash used to clock off when I did. Now he has a whole evening and weekend life, he comes on holiday with me, and he has a cat. The full list is in the [changelog](CHANGELOG.md), and version 1.0 is kept on the [`release/v1.0`](../../tree/release/v1.0) branch.

### His own clothes

<p align="center"><img src="docs/images/v2-wardrobe.png" width="100%" alt="Ash in five off-duty outfits: cosy hoodie, lounge vest, casual plaid shirt, bedtime pyjamas and a Christmas jumper with a Santa hat"></p>

When I'm not on shift, the uniform comes off. He picks an outfit by the time of day and the date: a different comfy look each day, pyjamas after 21:30, and the Christmas jumper all through December. Every outfit works with all 25 of his faces.

### Vacation mode

<p align="center"><img src="docs/images/v2-vacation.png" width="100%" alt="A vacation day: comfy morning clothes, poolside with a rubber duck ring, a Hawaiian shirt for happy hour, and the sunglasses of judgement"></p>

I book my dates from the menu bar. On holiday there's no morning greeting and no shift reminders, just a nudge to take a break or drink some water every 90 minutes of screen time. Ignore him and the **sunglasses of judgement** come down a little further each time.

### Work apps off the clock

<p align="center"><img src="docs/images/v2-work-apps.png" width="100%" alt="Ash noticing Slack after hours and Outlook on holiday"></p>

If Slack or Outlook stays open for a minute while I'm not on shift, he notices. He only knows which app is in front, never what's in it, and he never writes it down.

### Special days

<p align="center"><img src="docs/images/v2-special-days.png" width="90%" alt="Ash holding a bunch of birthday balloons in uniform and off duty, and a heart balloon for Valentine's Day"></p>

Balloons on my birthday (in uniform for the morning greeting, off duty in the evening) and a heart on Valentine's Day.

### Meet Ember

Every firefighter needs a station cat. Ember is Ash's ginger tabby, and she's the star of his evenings: he brings her by once a night, and I can call them both over whenever I want company. They stay until I say bye.

<table>
<tr>
<td align="center" width="50%"><img src="docs/gifs/ember-life.gif" width="380" alt="Ember blinking, looking around, mewing, yawning, kneading and swishing her tail"><br><b>Just hanging out</b><br><sub>She blinks, looks around, mews, yawns, kneads and swishes her tail</sub></td>
<td align="center" width="50%"><img src="docs/gifs/ember-petting.gif" width="380" alt="Ash petting Ember"><br><b>"Pet Ember 🐾"</b><br><sub>There's a button for it, obviously</sub></td>
</tr>
</table>

<p align="center"><img src="docs/images/v2-evenings.png" width="62%" alt="Ash reading a book with Ember asleep in his lap, and yawning at lights out"></p>

She's part of his evening routine too: a glass of water, a check-in for my habit tracker, wind-down with a book (Ember asleep on his lap), and lights out at 23:00, or midnight at weekends.

### And the small stuff

- **"Started a while ago"** backdates my clock-in, and the timesheet counts the time.
- **A clipboard** for the morning to-do list and for reading out my hours at clock-off, and **headphones** when I'm on a call.
- **15 new faces**, including proud, concerned, crying, wink and unimpressed.
- **Birthday reminders** for friends and family, read from my Calendar.
- **Pep talks that know the time:** no "halfway through!" an hour into the day.
- **He checks in off duty.** After I clock off (or from 10:00 on a day off), he pops by after every hour of screen time: a "Hey, how's it going?", Ember, a glass of water or my life-tracker email, until wind-down.

---

## Why I built it

I work remotely, at a laptop, for most of the day. Without a commute or colleagues around, the small healthy habits were the first to slip: hours without moving, a glass of water still full at 3pm, tired eyes, and no clear line between starting and finishing work. Reminder apps didn't help, because notifications are easy to swipe away without a thought.

So the brief was **a companion, not another notification**: a character with enough personality that ignoring him would feel rude, who nudges me at sensible intervals, gets properly dramatic if I keep saying "not yet", and quietly keeps an honest timesheet in the background.

## My role

| | |
|---|---|
| **What I did** | Idea and product brief, personality and every line of dialogue, art direction, the reminder rules, testing, bug reports and all the feedback rounds |
| **Built with** | Claude (code and build), Recraft (character art), HTML, CSS and JavaScript |
| **Runs on** | My MacBook, every working day, as a small menu bar app |
| **When** | Autumn 2026 (v1.0) to December 2026 (v2.0), in evenings and weekends |

I'm not a developer by background. I treated this the way I'd run any project at work: write a clear brief, set the rules, check every result against them, log what breaks, and decide what's worth spending money on next.

## What Ash does

| Nudge | How often | What he wants |
|---|---|---|
| 🧘 Stretch | every 75 min of work | Stand up and move about, and sometimes rest your eyes on something far away |
| 💧 Water | every 90 min of work | Drink something (he holds up his bottle) |
| 🔥 Pep talk | once or twice a day | Encouragement, no telling-off |
| 🥪 Lunch | from 13:00, after 2 hours of work | Actually take it |
| 👋 Check-in | from 09:00 on work days | Ask if I'm starting my shift (he never clocks me in by himself) |
| 🕘 Timesheet | all day | Start time, clock-off, breaks and real active working time, saved to a spreadsheet. Forgot to clock in? "Started a while ago" backdates it |
| 📋 To-do list | when I clock in | Clipboard out: write today's list down. At clock-off he reads my hours off the same clipboard |
| 🐈 Ember | once an evening, or on request | His cat comes to say hi. Pet her |
| 🌙 Evenings | 20:15 to lights out | Water, habit-tracker check-in, wind-down with a book, lights out |
| 🎂 Birthdays | on the day | From Calendar plus a simple list, with a heads-up the night before |
| 🌴 Vacation | between my booked dates | Breaks and water every 90 min of screen time, no work talk |
| 💼 Work apps | off the clock | Slack, Outlook, Teams or Zoom in front for a minute when I'm not on shift |

Timers count **active working time only**: lunch, breaks and a sleeping laptop don't count, and he leaves me alone for the first half hour of a shift. Every unprompted visit goes through the same rules: at least 20 minutes apart, never more than 3 in an hour, and a stretch and a water due close together become one visit. On a full day that's around 10 to 14 visits.

### The escalation ladder

Each "not yet" moves him up a level, and so does ignoring him for three minutes. Clicking **Done** at any point gets a cheer and he walks off.

| Level | Mood | Example line |
|---|---|---|
| ●○○○ | sassy | *"Eyes off the screen. I'll wait. I'm very patient. (I'm not.)"* |
| ●●○○ | annoyed | *"Still no water? Bold choice. I respect it. I hate it, but I respect it."* |
| ●●●○ | angry | *"Charlotte. I carry people out of burning buildings. I can absolutely carry a glass of water to your desk."* |
| ●●●● | furious | *"THIS IS A HYDRATION EMERGENCY. I'm calling it in."* (helmet on, firehose out, speech bubble soaked) |

<p align="center">
<img src="docs/gifs/walk-in.gif" width="200" alt="Ash walking in">
<img src="docs/gifs/stretch.gif" width="200" alt="Ash stretching">
<img src="docs/gifs/love.gif" width="200" alt="Ash with heart eyes">
<img src="docs/gifs/sad.gif" width="200" alt="Ash walking off sadly">
</p>
<p align="center"><sub>Walking in · stretching with me · "Thanks, Ash" · "Just visiting" (off to polish the truck alone)</sub></p>

## How it works

There's no Xcode involved. Ash is a hand-made Mac app built only from what ships with macOS: a see-through, always-on-top window holding a web page.

```
┌──────────────────────┐     ┌─────────────────────────────┐     ┌──────────────────────────────┐
│  Ash.app launcher    │ ──▶ │  Mac side (companion.js)    │ ◀─▶ │  Web page (companion.html)   │
│  bash script         │     │  JavaScript for Automation  │     │  HTML · CSS · JavaScript     │
│                      │     │                             │     │                              │
│  starts him in the   │     │  transparent window,        │     │  character art, moods,       │
│  background, or      │     │  menu bar icon, timesheet,  │     │  dialogue, timers and the    │
│  calls him over if   │     │  sleep detection, saves     │     │  escalation ladder           │
│  he's already up     │     │  hours to JSON + CSV        │     │                              │
└──────────────────────┘     └─────────────────────────────┘     └──────────────────────────────┘
                                   the two halves talk through the page's title
```

- **The page is the character.** All the behaviour (when to visit, what to say, how cross to be) lives in one HTML file with a plain-English `CONFIG` block at the top, so timings and names can be changed without touching the logic.
- **The Mac side is deliberately small.** It handles the window, the menu bar, and the timesheet maths, which is written as plain JavaScript with no Mac APIs so it can be tested on its own.
- **The two halves talk through the page title**, which turned out to be the most reliable channel.
- **Menu bar clicks drop a note in a plain list** that Ash checks several times a second (a custom macOS object type had frozen him twice).
- **He keeps a diary.** Every step is logged with a timestamp, which made almost every bug findable.
- **Hours are saved** to `~/Library/Application Support/Ash/hours.json` and exported as a CSV I can open in a spreadsheet.
- **He's drawn in layers (v2.0).** Off duty, each frame is an outfit body, then a face, then a hat, sunglasses or headphones on top, all on the same canvas. Any of 25 faces works on any outfit, so 8 outfits don't need 200 pictures.
- **He knows which app is in front (v2.0),** using only its name. macOS gives that to any app without a permission prompt. He checks every 30 seconds and never writes it down.

## From a sketch to an illustrated character

<p align="center"><img src="docs/images/evolution.png" width="760" alt="Ash v1 slim, v2 cuddly, v3 illustrated"></p>

1. **v1, slim.** Drawn entirely in code as an SVG, with separate arms, legs, eyes and mouths that CSS could move. It proved the idea worked on my desktop.
2. **v2, cuddly.** I compared three cuter directions (chibi, cuddly, plushie). Cuddly won.
3. **v3, illustrated.** I generated a proper illustrated Ash in Recraft, then edited that one master image into every expression and pose. Every image shares the same canvas, scale and foot position, so he can switch faces without jumping.

<p align="center"><img src="docs/images/moods.png" width="900" alt="All 16 of Ash's expressions and poses"></p>

<table>
<tr>
<td width="50%"><img src="docs/images/outfits.png" alt="Three outfits: no helmet, helmet tucked, helmet on"><br><sub><b>Three outfits</b>, chosen as he walks in: no helmet for everyday check-ins, tucked under his arm for pep talks, on when things get serious.</sub></td>
<td width="50%"><img src="docs/images/walk-cycle.png" alt="Four-frame walk cycle"><br><sub><b>A real walk cycle.</b> Four frames, reordered so the arms alternate, and mirrored when he walks out.</sub></td>
</tr>
</table>

4. **v4, the wardrobe (v2.0).** Recraft kept redrawing his face slightly differently in every new outfit. So I generated **bodies only**, then pasted his original, detailed head back on in exactly the same spot. That's also why any expression now fits any outfit.

<p align="center"><img src="docs/images/headswap.jpg" width="620" alt="Recraft's redrawn face versus his original head swapped back on"></p>

**Keeping AI art consistent** was the hardest part. My prompt sheet starts with a fixed block I paste every time (exact appearance, canvas, baseline, transparent background), then a one-line change per image saved under an exact filename. The full sheet is in [`docs/recraft-prompt-sheet.md`](docs/recraft-prompt-sheet.md).

## Testing: what broke, and how we found out

Every change was checked with screenshots of every mood and outfit, plus timed tests that fast-forward a whole afternoon.

| Symptom | Cause | Fix |
|---|---|---|
| New images would have shown as white boxes on my desktop | 11 of the first 21 files had no transparency layer, even though the prompt asked for one | Check every batch on a dark background before using it; white ones go in their own folder |
| Ten pep talks in five minutes at 13:00 | The talk was logged as done under "13" but checked under "13:00" | One line. A simulated 12:20 to 14:10 now gives exactly one pep talk |
| He wouldn't cry | 4 times in 10 he arrived with his helmet tucked, and the sad art only exists without one | He now takes his helmet off for any heartfelt moment |
| The menu bar icon froze him on launch | His diary stopped right where the icon was set up: a custom macOS object type | Menu clicks now go into a plain list he polls |
| A walk cycle that wouldn't swap legs | Every generated stride had the same leg forward | Reordered frames so the arms alternate, with a lift on passing steps |
| The v2.0 walk still looked stiff | Four generated frames can't show a smooth stride | Cut him into parts (arms, legs, boots, torso) and animated them like a puppet: 12 frames, a cosine bounce, toes tipping as feet lift |
| His face shifted between outfits | Each AI generation redraws the face | Head swap: bodies from Recraft, his original head pasted on at the same position |
| Hair poking through the Santa hat | The hat was drawn over his tallest curls | Redrew the hat as a separate layer and hid the loose hair locks whenever a hat is on |
| Ember with a third paw | A common AI generation slip | Fixed the extra paw, a stray line and a missing bit of her eye with small targeted edits, checking each one zoomed in |

<p align="center"><img src="docs/images/qa-white-vs-transparent.png" width="560" alt="The same image with and without a transparent background on a dark desktop"></p>

## What building Ash taught me

- **Prompting for consistency:** a fixed reference block, one change per image, exact filenames, and checking each result against the master.
- **Asset quality checks:** transparency, alignment, sizes, and a naming system that shows at a glance what's missing.
- **Designing nudges:** timing, escalation and personality, so a reminder feels like a friend rather than an alarm.
- **Debugging with logs:** reading a step-by-step diary to see exactly where something stops, then testing the fix before it ships.
- **Directing an AI collaborator:** clear briefs, specific feedback on what I saw, and deciding what's worth paying to generate next.

## Try it

<sub>The [user guide](docs/Ash-user-guide.pdf) was written for v1.0. Everything in it still works; the new features are in the [changelog](CHANGELOG.md).</sub>


1. Download this repo (**Code → Download ZIP**) and unzip it.
2. Move `Ash.app` wherever you like (he keeps his diary next to himself, or in `~/Library/Logs` if he's in Applications).
3. Because the app isn't signed, the first time **right-click → Open**, then confirm.
4. To make him yours, open `Ash.app/Contents/Resources/companion.html` in a text editor and change the `CONFIG` block at the top (your name, work days, how often he visits). The evening settings are in the `EVE` block: your birthday (`"MM-DD"`), a link to your own habit tracker, and lights-out times. The holiday timings are in `VAC`.
5. For birthday reminders, Ash asks for Calendar access the first time. You can also add people to an `Ember birthdays.csv` file next to him (`Name,DD/MM`).

## What's in this repo

```
Ash.app/
  Contents/MacOS/Ash               launcher script
  Contents/Resources/
    companion.js                   Mac side: window, menu bar, timesheet, birthdays, front app
    companion.html                 the character: moods, outfits, dialogue, timers, evenings, vacation
    birthdays.js                   reads birthdays from Calendar in the background
    corner.html, corner/           "Ash's Corner", an off-duty perch scene (retired in v2.1)
    art/                           144 transparent images: outfits, faces, layers, Ember, props, walk
case-study/                        "Building Ash", the case-study web page (open index.html)
CHANGELOG.md                       what changed in each version
docs/
  Ash-user-guide.pdf               the one-page guide to what he does and when
  recraft-prompt-sheet.md          the prompt system used to make the art
  images/, gifs/                   everything shown in this README
```

## The case study

The story of how Ash was made, from the first sketch to the finished companion, is a web page of its own: [`case-study/`](case-study/). Download the folder and open `index.html` in a browser.

## What's next

- **Living with v2.0:** a few weeks of daily use to tune the timings and find the rough edges.
- **Holiday extras:** Ember in tiny sunglasses, and his duck ring bobbing as he walks.

---

<sub>Ash · Station 17 · built in autumn and winter 2026 by Charlotte Gray. Character art made with Recraft; code written with Claude under my direction. The character art is mine and isn't licensed for reuse.</sub>
