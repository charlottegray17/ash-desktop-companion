<div align="center">

<img src="docs/images/app-icon-1024.png" width="120" alt="Ash app icon">

# Ash · a desktop companion for macOS

**A sassy little firefighter who lives in the corner of my Mac, keeps me watered, stretched and blinking, and records the hours I actually work.**

![macOS](https://img.shields.io/badge/macOS-11%2B-1e2948?logo=apple&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-JXA%20%2B%20web-c82626?logo=javascript&logoColor=white)
![HTML/CSS](https://img.shields.io/badge/HTML%20%2F%20CSS-character%20%26%20UI-1e2948?logo=html5&logoColor=white)
![Art](https://img.shields.io/badge/art-Recraft-c82626)
![Built with](https://img.shields.io/badge/built%20with-Claude-1e2948)
![Status](https://img.shields.io/badge/status-in%20daily%20use-2e7d32)

<img src="docs/gifs/escalation.gif" width="270" alt="Ash asking me to drink water, then escalating to the firehose">&nbsp;&nbsp;
<img src="docs/gifs/sirens.gif" width="270" alt="Full hydration emergency: helmet on, sirens, spray">&nbsp;&nbsp;
<img src="docs/gifs/cheers.gif" width="270" alt="Ash cheering after I drink my water">

</div>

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
| **When** | Autumn 2026, in evenings and weekends |

I'm not a developer by background. I treated this the way I'd run any project at work: write a clear brief, set the rules, check every result against them, log what breaks, and decide what's worth spending money on next.

## What Ash does

| Nudge | How often | What he wants |
|---|---|---|
| 🧘 Stretch | every 75 min of work | Stand up and move about, and sometimes rest your eyes on something far away |
| 💧 Water | every 90 min of work | Drink something (he holds up his bottle) |
| 🔥 Pep talk | once or twice a day | Encouragement, no telling-off |
| 🥪 Lunch | from 13:00, after 2 hours of work | Actually take it |
| 👋 Check-in | from 09:00 on work days | Ask if I'm starting my shift (he never clocks me in by himself) |
| 🕘 Timesheet | all day | Start time, clock-off, breaks and real active working time, saved to a spreadsheet |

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

<p align="center"><img src="docs/images/qa-white-vs-transparent.png" width="560" alt="The same image with and without a transparent background on a dark desktop"></p>

## What building Ash taught me

- **Prompting for consistency:** a fixed reference block, one change per image, exact filenames, and checking each result against the master.
- **Asset quality checks:** transparency, alignment, sizes, and a naming system that shows at a glance what's missing.
- **Designing nudges:** timing, escalation and personality, so a reminder feels like a friend rather than an alarm.
- **Debugging with logs:** reading a step-by-step diary to see exactly where something stops, then testing the fix before it ships.
- **Directing an AI collaborator:** clear briefs, specific feedback on what I saw, and deciding what's worth paying to generate next.

## Try it

1. Download this repo (**Code → Download ZIP**) and unzip it.
2. Move `Ash.app` wherever you like (he keeps his diary next to himself, or in `~/Library/Logs` if he's in Applications).
3. Because the app isn't signed, the first time **right-click → Open**, then confirm.
4. To make him yours, open `Ash.app/Contents/Resources/companion.html` in a text editor and change the `CONFIG` block at the top (your name, work days, how often he visits).

## What's in this repo

```
Ash.app/
  Contents/MacOS/Ash               launcher script
  Contents/Resources/
    companion.js                   Mac side: window, menu bar, timesheet
    companion.html                 the character: moods, dialogue, timers, escalation
    corner.html, corner/           "Ash's Corner", an off-duty scene (in progress)
    art/                           30 transparent sprite images
docs/
  Ash-user-guide.pdf               the one-page guide to what he does and when
  recraft-prompt-sheet.md          the prompt system used to make the art
  images/, gifs/                   everything shown in this README
```

## What's next

- **Ash's Corner:** an off-duty scene where he sits on a glass perch when he's not on shift.
- **Seasonal outfits:** cosy, bedtime, summer and Christmas looks, already being generated.
- **Ember:** an after-work creative companion to pair with him.

---

<sub>Ash · Station 17 · built in autumn 2026 by Charlotte Gray. Character art made with Recraft; code written with Claude under my direction. The character art is mine and isn't licensed for reuse.</sub>
