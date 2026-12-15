// Ash desktop companion — native floating window (JavaScript for Automation).
// Shows companion.html in a transparent, always-on-top panel in the bottom-right corner,
// and keeps a timesheet of your shifts.
if (typeof ObjC !== 'undefined') { ObjC.import('Cocoa'); ObjC.import('WebKit'); }

/* ================================================================
   TIMESHEET LOGIC (plain JavaScript, no Mac APIs — easy to test)
   ================================================================ */
const SAMPLE_SEC = 30;          // how often we add up working time
const SLEEP_GAP_SEC = 120;     // if more than this passes between checks, the Mac was asleep (Ash is paused while it sleeps)
const TARGET_HOURS = 8;

function pad(n) { return (n < 10 ? '0' : '') + n; }
function dayKey(ms) { const d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function hhmm(ms) { if (!ms) return ''; const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function dur(min) { const sign = min < 0 ? '-' : ''; min = Math.round(Math.abs(min)); return sign + Math.floor(min / 60) + 'h ' + pad(min % 60) + 'm'; }
function isWeekendKey(key) { const [y, m, d] = key.split('-').map(Number); const w = new Date(y, m - 1, d).getDay(); return w === 0 || w === 6; }

function newLog() { return { days: {} }; }
// v2 days (Ash 2.0): explicit clock-in, breaks and sleep recorded; older days keep their original numbers
function dayOf(log, key) {
  const d = log.days[key] || (log.days[key] = { v2: true, clockOn: 0, clockOff: 0, firstActive: 0, lastActive: 0, activeSec: 0, breaks: [], sleeps: [] });
  if (!d.breaks) d.breaks = []; if (!d.sleeps) d.sleeps = [];
  return d;
}

// The page tells us when your shift started / ended (ms timestamps, 0 = not set)
function applyShift(log, mem, on, off, now) {
  now = now || Date.now();
  if (on > 0) {
    const day = dayOf(log, dayKey(on));
    // "Started a while ago?": the first clock-on of the day was backdated, so count that time as worked (once)
    if (!day.clockOn && !day.backdated && !(off > 0) && now - on > 60000 && now - on < 12 * 3600000) {
      day.activeSec = (day.activeSec || 0) + (now - on) / 1000; day.backdated = true;
    }
    day.clockOn = day.clockOn ? Math.min(day.clockOn, on) : on;
    if (off > 0) { day.clockOff = off; closeBreak(day, off); }
    else if (mem.lastOff > 0) day.clockOff = 0;        // you went back on shift
  }
  mem.on = on; mem.lastOff = off;
}
function onShiftNow(mem) { return mem.on > 0 && !(mem.lastOff > 0); }

// Lunch and other breaks: the page says when one starts (start time + kind) and when it ends (start 0)
function closeBreak(day, end) { for (const b of day.breaks) if (!b.end) b.end = Math.max(end, b.start); }
// endAt: when you say you were actually back ("I've been back a while"); that time counts as work again
function applyBreak(log, mem, start, kind, now, endAt) {
  start = Number(start) || 0;
  if (start === (mem.breakStart || 0)) return false;
  const day = dayOf(log, dayKey(mem.on || start || now));
  if (mem.breakStart > 0) {
    let end = start || now;
    endAt = Number(endAt) || 0;
    if (!start && endAt > mem.breakStart && endAt < now) {
      end = endAt;
      if (onShiftNow(mem)) day.activeSec += (now - endAt) / 1000;
    }
    closeBreak(day, end);
  }
  if (start > 0) { day.v2 = true; day.breaks.push({ kind: kind || 'break', start, end: 0 }); }
  mem.breakStart = start; mem.breakKind = start ? (kind || 'break') : '';
  return true;
}

// Called every SAMPLE_SEC (and straight after waking). Active time = awake, on shift, not on a break.
// Keyboard and mouse activity no longer matter: reading, thinking and meetings all count.
function sample(log, mem, now, elapsedSec) {
  if (!onShiftNow(mem)) return 'off';
  if (dayKey(now) !== dayKey(mem.on)) return 'past midnight';
  const day = dayOf(log, dayKey(mem.on));
  elapsedSec = Math.max(elapsedSec, 0);
  day.lastActive = now;
  if (elapsedSec > SLEEP_GAP_SEC) {                       // the Mac was asleep (or the lid closed)
    day.sleeps.push({ start: now - elapsedSec * 1000, end: now });
    return 'slept';
  }
  if (mem.breakStart > 0) return 'on a break';
  day.activeSec += elapsedSec;
  if (!day.firstActive) day.firstActive = now;
  return 'active';
}

function overlapMin(a0, a1, b0, b1) { return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)) / 60000; }
function summarise(key, day, now) {
  const start = day.v2 ? day.clockOn : (day.firstActive || day.clockOn);
  const isToday = key === dayKey(now);
  const end = day.clockOff || (isToday ? now : (day.lastActive || start));
  const lengthMin = start && end > start ? (end - start) / 60000 : 0;
  let lunchMin = 0, breakMin = 0;
  for (const b of (day.breaks || [])) {
    const m = overlapMin(b.start, b.end || end, start, end);
    if (b.kind === 'lunch') lunchMin += m; else breakMin += m;
  }
  const activeMin = Math.min(day.activeSec / 60, lengthMin || day.activeSec / 60);
  const weekend = isWeekendKey(key);
  return {
    date: key, start, end, weekend, v2: !!day.v2,
    clockedOff: !!day.clockOff, inProgress: isToday && !day.clockOff,
    lengthMin, activeMin, lunchMin, breakMin,
    otherInactiveMin: day.v2 ? Math.max(0, lengthMin - activeMin - lunchMin) : 0,   // other breaks, sleep, lid closed
    diffMin: lengthMin - TARGET_HOURS * 60,
    activity: day.ash && day.ash.counts ? day.ash.counts : null,
  };
}
function summaries(log, now) {
  return Object.keys(log.days).sort().map((k) => summarise(k, log.days[k], now)).filter((s) => s.start);
}

function toCSV(log, now) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const rows = [['Date', 'Day', 'Type', 'Started', 'Finished', 'How it ended', 'Shift length', 'Lunch', 'Other breaks & sleep',
                 'Active working time', 'Difference vs ' + TARGET_HOURS + 'h shift', 'Shift (hours)', 'Lunch (hours)', 'Active (hours)']];
  for (const s of summaries(log, now)) {
    const [y, m, d] = s.date.split('-').map(Number);
    rows.push([
      s.date, days[new Date(y, m - 1, d).getDay()], s.weekend ? 'Weekend' : 'Weekday', hhmm(s.start), hhmm(s.end),
      s.inProgress ? 'Still on shift' : s.clockedOff ? 'Clocked off' : 'Forgot to clock off (last activity)',
      dur(s.lengthMin), s.v2 ? dur(s.lunchMin) : '', s.v2 ? dur(s.otherInactiveMin) : '', dur(s.activeMin),
      s.weekend ? '' : (s.diffMin >= 0 ? '+' : '') + dur(s.diffMin),
      (s.lengthMin / 60).toFixed(2), s.v2 ? (s.lunchMin / 60).toFixed(2) : '', (s.activeMin / 60).toFixed(2),
    ]);
  }
  return rows.map((r) => r.map((c) => /[",]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(',')).join('\n') + '\n';
}

/* ================================================================
   MENU BAR ICON — call Ash over, send him away, lunch, clock off…
   Everything here is wrapped in try/catch: if macOS refuses any of it,
   Ash carries on without the menu bar icon and the log says why.
   ================================================================ */
const MenuBar = { item: null, menu: null, inbox: null, rows: {},
  prefs: { hair: true, hidden: false, offDuty: false, cornerShown: true, cornerControls: false, corner: null, vacation: null } };
// No custom Objective-C classes here (registerSubclass froze/crashed Ash before).
// Instead every menu item's action is "addObject:" on a plain NSMutableArray: clicking an item
// drops the item itself into that list, and the main loop picks it up (see takeMenuClick).
function setupMenuBar(resDir) {
  if (ASH_DIR && $.NSFileManager.defaultManager.fileExistsAtPath(ASH_DIR + '/no-menubar')) {
    trace('menu bar icon switched off (no-menubar file)'); return false;
  }
  try {
    trace('menu bar: 1 inbox');
    MenuBar.inbox = $.NSMutableArray.alloc.init;
    trace('menu bar: 2 status item');
    const item = $.NSStatusBar.systemStatusBar.statusItemWithLength(-1);   // -1 = fit the icon
    trace('menu bar: 3 icon image');
    const img = $.NSImage.alloc.initWithContentsOfFile($(resDir + '/menubar.png'));
    const button = item.button;
    if (img && !img.isNil()) { img.setSize($.NSMakeSize(18, 18)); button.setImage(img); }
    else button.setTitle($('Ash'));
    button.setToolTip($('Ash'));
    trace('menu bar: 4 menu');
    const menu = $.NSMenu.alloc.initWithTitle($('Ash'));
    menu.setAutoenablesItems(false);
    const add = (key, title, act) => {
      const mi = $.NSMenuItem.alloc.initWithTitleActionKeyEquivalent($(title), 'addObject:', $(''));
      mi.setTarget(MenuBar.inbox);
      mi.setRepresentedObject($(act || 'none'));
      if (!act) mi.setEnabled(false);          // the status line is just a label
      menu.addItem(mi); if (key) MenuBar.rows[key] = mi; return mi;
    };
    const sep = () => menu.addItem($.NSMenuItem.separatorItem);
    add('status', 'Ash', null);
    add('toggle', '🙈  Hide Ash', 'toggle');
    sep();
    add('summon', '🚒  Call Ash over', 'summon');
    add('ember', '🐈  Hang out with Ash & Ember', 'ember');
    add('vacation', '🌴  Vacation mode…', 'vacation');
    add('away', '👋  Send Ash away for now', 'away');
    sep();
    add('start', '▶️  Start my shift', 'start');
    add('lunch', '🥪  Going to lunch', 'lunch');
    add('brk', '☕  Taking a break', 'break');
    add('call', '📞  On a call (30 min)', 'call');
    add('back', '↩️  I’m back', 'back');
    add('clockoff', '🏁  Clock off for today', 'clockoff');
    sep();
    add('hair', 'Hair flop', 'hair');
    sep();
    add('offduty', '🛋  Off-duty mode (Ash’s Corner)', 'offduty');
    add('corner', '🪟  Hide Ash’s Corner', 'corner');
    add('controls', '🎛  Show perch controls', 'controls');
    add('cornerreset', '↺  Reset Corner position', 'cornerreset');
    sep();
    add('hours', '📊  My hours', 'hours');
    add('sheet', '🗂  Open timesheet', 'sheet');
    sep();
    add('quit', 'Quit Ash', 'quit');
    trace('menu bar: 5 attach');
    item.setMenu(menu);
    MenuBar.item = item; MenuBar.menu = menu;
    trace('menu bar icon ok');
    return true;
  } catch (e) { trace('menu bar icon not available: ' + e); return false; }
}
// Returns the action of the last menu item clicked since we last looked, or null
function takeMenuClick() {
  if (!MenuBar.inbox) return null;
  try {
    const n = Number(MenuBar.inbox.count);       // the bridge can hand back a wrapped number: make it a real one
    if (!(n > 0)) return null;
    const mi = MenuBar.inbox.objectAtIndex(n - 1);
    MenuBar.inbox.removeAllObjects;
    const act = ObjC.unwrap(mi.representedObject);
    return act && act !== 'none' ? act : null;
  } catch (e) {
    if (!MenuBar.clickErrorLogged) { MenuBar.clickErrorLogged = true; trace('menu click error (logged once): ' + e); }
    try { MenuBar.inbox.removeAllObjects; } catch (e2) {}
    return null;
  }
}
// Show only what makes sense right now, and a status line at the top
function updateMenuBar(st) {
  if (!MenuBar.menu) return;
  try {
    const now = Date.now(), paused = st.onShift && st.pausedUntil > now, hidden = !!MenuBar.prefs.hidden;
    const onBreak = st.onShift && st.breakStart > 0;
    const r = MenuBar.rows;
    const status = hidden ? 'Hidden · reminders paused'
      : !st.onShift ? (MenuBar.prefs.offDuty && MenuBar.prefs.cornerShown ? 'Off duty · in his Corner' : 'Off duty')
      : onBreak ? (st.breakKind === 'lunch' ? 'On lunch since ' : 'On a break since ') + hhmm(st.breakStart)
      : paused ? ({ call: 'On a call', pause: 'Paused' }[st.pauseKind] || 'Paused') + ' until ' + hhmm(st.pausedUntil)
      : 'On shift since ' + hhmm(st.shiftStart);
    r.status.setTitle($(status));
    r.toggle.setTitle($(hidden ? '👀  Show Ash' : '🙈  Hide Ash'));
    r.away.setHidden(hidden || !st.visible);
    r.start.setHidden(hidden || st.onShift);
    r.lunch.setHidden(hidden || !st.onShift || onBreak || st.lunchTaken);
    r.brk.setHidden(hidden || !st.onShift || onBreak);
    r.call.setHidden(hidden || !st.onShift || paused || onBreak);
    r.back.setHidden(hidden || !(paused || onBreak));
    r.clockoff.setHidden(hidden || !st.onShift);
    r.hours.setHidden(hidden);
    const v = MenuBar.prefs.vacation, today = dayKey(now);
    const onVac = v && v.from && v.to && today >= v.from && today <= v.to;
    const pretty = (k) => { const d = new Date(k + 'T12:00:00'); return d.getDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]; };
    r.vacation.setTitle($(onVac ? '🌴  On vacation until ' + pretty(v.to) + '…' : (v && v.from > today) ? '🌴  Vacation from ' + pretty(v.from) + '…' : '🌴  Vacation mode…'));
    if (onVac && !st.onShift && !hidden) r.status.setTitle($('On vacation 🌴'));
    if (MenuBar.item) MenuBar.item.button.setAlphaValue(hidden ? 0.4 : 1);   // faded face = hidden
    r.hair.setState(MenuBar.prefs.hair ? 1 : 0);   // tick when on
    const p = MenuBar.prefs;
    r.offduty.setState(p.offDuty ? 1 : 0);
    r.corner.setTitle($(p.cornerShown ? '🪟  Hide Ash’s Corner' : '🪟  Show Ash’s Corner'));
    r.controls.setTitle($(p.cornerControls ? '🎛  Hide perch controls' : '🎛  Show perch controls'));
    for (const k of ['corner', 'controls', 'cornerreset']) r[k].setHidden(!p.offDuty);
  } catch (e) { trace('menu update error: ' + e); }
}

/* ---- Ash's Corner helpers (plain JavaScript, so they can be tested) ---- */
// Keep the whole Corner on a screen, inside the area the Dock and menu bar leave free.
// screens: [{ frame, visible }] in macOS coordinates (origin bottom-left).
function clampToScreens(x, y, W, H, screens) {
  const cx = x + W / 2, cy = y + H / 2;
  const inside = (r) => cx >= r.origin.x && cx <= r.origin.x + r.size.width && cy >= r.origin.y && cy <= r.origin.y + r.size.height;
  let sc = screens.find((s) => inside(s.frame));
  if (!sc) {   // off every screen (e.g. a monitor was unplugged): the nearest one
    let best = Infinity;
    for (const s of screens) {
      const sx = s.frame.origin.x + s.frame.size.width / 2, sy = s.frame.origin.y + s.frame.size.height / 2;
      const d = (sx - cx) ** 2 + (sy - cy) ** 2; if (d < best) { best = d; sc = s; }
    }
  }
  const v = sc.visible;
  return { x: Math.round(Math.min(Math.max(x, v.origin.x), v.origin.x + v.size.width - W)),
           y: Math.round(Math.min(Math.max(y, v.origin.y), v.origin.y + v.size.height - H)) };
}
// Is the point (x, yTop: from the window's top-left) over Ash, Ember or the perch? Elsewhere clicks go through.
function cornerHitTest(L, x, yTop) {
  const p = L.perch, c = L.character, h = L.hit;
  if (x >= p.x && x <= p.x + p.w && yTop >= p.y && yTop <= p.y + p.h) return true;
  const gx = Math.floor((x - c.x) / h.cell), gy = Math.floor((yTop - c.y) / h.cell);
  return gx >= 0 && gy >= 0 && gy < h.rows && gx < h.cols && h.grid[gy][gx] === '#';
}
// One Ash at a time: the Corner only when off-duty mode is on and workday Ash isn't around
function cornerShouldShow(prefs, onShift, workdayVisible) {
  return !!(prefs.offDuty && prefs.cornerShown && !prefs.hidden && !onShift && !workdayVisible);
}

/* ================================================================
   MAC APP
   ================================================================ */
let LOGPATH = null;
// Ash's folder is whichever folder Ash.app sits in (so the folder can be moved or renamed).
// If Ash is in an Applications folder, his log and spreadsheet go to the Library instead.
let ASH_DIR = null;
function folderFor(htmlPath) {
  const parts = String(htmlPath || '').split('/');           // …/<folder>/Ash.app/Contents/Resources/companion.html
  if (parts.length < 6) return null;
  const dir = parts.slice(0, -4).join('/');
  return /\/Applications$/.test(dir) ? null : dir;
}
function trace(msg) {
  try {
    if (!LOGPATH) {
      const home = $.NSHomeDirectory().js, fm0 = $.NSFileManager.defaultManager;
      LOGPATH = ASH_DIR && fm0.fileExistsAtPath(ASH_DIR) ? ASH_DIR + '/Ash-log.txt' : home + '/Library/Logs/Ash.log';
      if (!fm0.fileExistsAtPath(LOGPATH)) fm0.createFileAtPathContentsAttributes(LOGPATH, $(), $());
    }
    const fh = $.NSFileHandle.fileHandleForWritingAtPath(LOGPATH);
    if (!fh || fh.isNil()) return;
    fh.seekToEndOfFile;
    fh.writeData($(new Date().toTimeString().slice(0, 8) + ' ' + msg + '\n').dataUsingEncoding(4));
    fh.closeFile;
  } catch (e) {}
}

function run(argv) {
  ASH_DIR = folderFor(argv && argv[0]);
  trace('Ash script started (folder: ' + (ASH_DIR || 'Library') + ')');
  try { return main(argv); } catch (e) { trace('CRASH: ' + e + (e && e.line ? ' (line ' + e.line + ')' : '')); throw e; }
}

function main(argv) {
  const htmlPath = argv[0];
  const W = 360, H = 560, MARGIN = 16;

  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy(1); // no Dock icon
  trace('app object ok');
  const sa = Application.currentApplication(); sa.includeStandardAdditions = true;
  trace('standard additions ok');

  trace('making window');
  const Panel = $.NSPanel;   // plain floating panel (custom subclass removed: macOS rejected it)

  const screen = $.NSScreen.mainScreen.visibleFrame;
  const rect = $.NSMakeRect(screen.origin.x + screen.size.width - W - MARGIN, screen.origin.y + 4, W, H);
  const style = 0 /* borderless */ | (1 << 7) /* non-activating panel */;
  const win = Panel.alloc.initWithContentRectStyleMaskBackingDefer(rect, style, 2, false);
  win.setOpaque(false);
  win.setBackgroundColor($.NSColor.clearColor);
  win.setHasShadow(false);
  win.setLevel(3); // floating
  win.setCollectionBehavior(1 /* all spaces */ | 256 /* over full-screen apps */);
  win.setHidesOnDeactivate(false);
  win.setFloatingPanel(true);
  win.setBecomesKeyOnlyIfNeeded(true);

  trace('window ok');
  const cfg = $.WKWebViewConfiguration.alloc.init;
  const web = $.WKWebView.alloc.initWithFrameConfiguration($.NSMakeRect(0, 0, W, H), cfg);
  web.setValueForKey($.NSNumber.numberWithBool(false), 'drawsBackground');
  win.setContentView(web);

  const fileURL = $.NSURL.fileURLWithPath(htmlPath);
  const pageURL = $.NSURL.URLWithString(fileURL.absoluteString.js + '?native=1');
  web.loadFileURLAllowingReadAccessToURL(pageURL, fileURL.URLByDeletingLastPathComponent);

  trace('web view ok, loading page');
  app.finishLaunching;
  trace('finished launching');
  const resDir = $.NSString.stringWithString($(htmlPath)).stringByDeletingLastPathComponent.js;

  const fm = $.NSFileManager.defaultManager;
  const home = $.NSHomeDirectory().js;
  const summonPath = '/tmp/ash-summon-' + $.NSUserName().js;
  if (fm.fileExistsAtPath(summonPath)) fm.removeItemAtPathError(summonPath, null);
  // The "Toggle Ash" keyboard shortcut (made in the Shortcuts app) drops this file: hide or show him
  const togglePath = '/tmp/ash-toggle-' + $.NSUserName().js;
  if (fm.fileExistsAtPath(togglePath)) fm.removeItemAtPathError(togglePath, null);

  // ---- timesheet storage ----
  const dataDir = home + '/Library/Application Support/Ash';
  fm.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(dataDir, true, $(), null);
  const jsonPath = dataDir + '/hours.json';
  const csvDir = ASH_DIR && fm.fileExistsAtPath(ASH_DIR) ? ASH_DIR : dataDir;
  const csvPath = csvDir + '/Ash hours.csv';

  function readText(p) {
    const s = $.NSString.stringWithContentsOfFileEncodingError(p, 4, null);
    return (s && !s.isNil()) ? s.js : null;
  }
  function writeText(p, text) {
    $.NSString.alloc.initWithUTF8String(text).writeToFileAtomicallyEncodingError(p, true, 4, null);
  }
  let log = newLog();
  try { const txt = readText(jsonPath); if (txt) log = JSON.parse(txt); if (!log.days) log = newLog(); } catch (e) { log = newLog(); }
  const mem = { on: 0, lastOff: 0 };
  // ---- little preferences (menu bar switches) ----
  const prefsPath = dataDir + '/prefs.json';
  try { const t = readText(prefsPath); if (t) Object.assign(MenuBar.prefs, JSON.parse(t)); } catch (e) {}
  function pushPrefs() { js('window.Companion && Companion.setPrefs && Companion.setPrefs(' + JSON.stringify(MenuBar.prefs) + ')'); }
  function savePrefs() { try { writeText(prefsPath, JSON.stringify(MenuBar.prefs)); } catch (e) {} }
  if (MenuBar.prefs.hidden) trace('starting hidden (switched off last time)');
  const menuState = { onShift: false, shiftStart: 0, pausedUntil: 0, pauseKind: '', visible: false, breakStart: 0, breakKind: '', lunchTaken: false };
  mem.breakStart = 0; mem.breakKind = '';
  let lastMenuUpdate = 0;
  function save() {
    try { writeText(jsonPath, JSON.stringify(log)); } catch (e) {}
    try { writeText(csvPath, toCSV(log, Date.now())); } catch (e) {}
  }
  // Run some JavaScript in Ash's page. WebKit always sends a reply; with no handler to take it
  // (null), the bridge throws an error at whatever native call is running at that moment, which
  // can crash Ash outright. So every call gets a real (do-nothing) handler.
  let jsMode = 'handler';
  const jsDone = function (result, error) {};
  function js(code) {
    if (jsMode === 'handler') {
      try { web.evaluateJavaScriptCompletionHandler($(code), jsDone); return; }
      catch (e) { jsMode = 'null'; trace('page bridge: handler not accepted, using the old way (' + e + ')'); }
    }
    try { web.evaluateJavaScriptCompletionHandler($(code), null); } catch (e) {}
  }
  function pushHours() {
    const now = Date.now();
    const today = log.days[dayKey(now)] || null;
    js('window.Companion && Companion.setHours(' + JSON.stringify({ today, todayKey: dayKey(now), summaries: summaries(log, now).slice(-14) }) + ')');
  }

  /* ================================================================
     ASH'S CORNER: the off-duty window (Ash and Ember on a lavender glass perch).
     A second little window in the same app. It never touches reminders or the timesheet,
     and everything is wrapped so that if macOS refuses any of it, workday Ash carries on.
     Shown when: Off-duty mode is on, the Corner isn't switched off, Ash isn't hidden,
     you're not on shift, and workday Ash isn't on screen (never two Ashes at once).
     ================================================================ */
  const C = { win: null, web: null, glass: null, L: null, visible: false, failed: false, lastTitle: '',
              dragging: false, grab: null, ignoring: null, leaveAt: 0, lastScreenCheck: 0 };
  function cjs(code) { if (!C.web) return; try { C.web.evaluateJavaScriptCompletionHandler($(code), jsDone); } catch (e) {} }
  function cornerLayout() {
    const txt = readText(resDir + '/corner/layout.js');
    return JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
  }
  function screensList() {
    const out = [], arr = $.NSScreen.screens, n = Number(arr.count);
    for (let i = 0; i < n; i++) { const sc = arr.objectAtIndex(i); out.push({ frame: sc.frame, visible: sc.visibleFrame }); }
    return out;
  }
  function clampCorner(x, y) { return clampToScreens(x, y, C.L.window.w, C.L.window.h, screensList()); }
  function defaultCornerSpot() {   // bottom-left of the main screen, above the Dock (workday Ash uses bottom-right)
    const v = $.NSScreen.mainScreen.visibleFrame;
    return { x: v.origin.x + 24, y: v.origin.y + 8 };
  }
  function placeCorner() {
    const want = MenuBar.prefs.corner || defaultCornerSpot();
    const p = clampCorner(want.x, want.y);
    C.win.setFrameOrigin($.NSMakePoint(p.x, p.y));
    return p;
  }
  function makeCorner() {
    if (C.win || C.failed) return !!C.win;
    try {
      trace('corner: making window');
      C.L = cornerLayout();
      const W = C.L.window.w, H = C.L.window.h;
      const cwin = $.NSPanel.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(0, 0, W, H), 0 | (1 << 7), 2, false);
      cwin.setOpaque(false); cwin.setBackgroundColor($.NSColor.clearColor); cwin.setHasShadow(false);
      cwin.setLevel(3);                                      // above ordinary windows
      cwin.setCollectionBehavior(1 | 256);
      cwin.setHidesOnDeactivate(false); cwin.setFloatingPanel(true); cwin.setBecomesKeyOnlyIfNeeded(true);
      const box = $.NSView.alloc.initWithFrame($.NSMakeRect(0, 0, W, H));
      // real frosted glass: the Mac's own blur, cut to the perch's shape (the page tints it lavender)
      try {
        const p = C.L.perch;
        const fx = $.NSVisualEffectView.alloc.initWithFrame($.NSMakeRect(p.x, H - p.y - p.h, p.w, p.h));
        fx.setMaterial(6); fx.setBlendingMode(0); fx.setState(1);
        fx.setWantsLayer(true); fx.layer.setCornerRadius(p.radius); fx.layer.setMasksToBounds(true);
        box.addSubview(fx); C.glass = fx;
      } catch (e) { trace('corner: no glass blur (' + e + '), using the tint only'); }
      const cweb = $.WKWebView.alloc.initWithFrameConfiguration($.NSMakeRect(0, 0, W, H), $.WKWebViewConfiguration.alloc.init);
      cweb.setValueForKey($.NSNumber.numberWithBool(false), 'drawsBackground');
      box.addSubview(cweb);
      cwin.setContentView(box);
      const furl = $.NSURL.fileURLWithPath(resDir + '/corner.html');
      cweb.loadFileURLAllowingReadAccessToURL($.NSURL.URLWithString(furl.absoluteString.js + '?native=1'), furl.URLByDeletingLastPathComponent);
      C.win = cwin; C.web = cweb;
      placeCorner();
      trace('corner: window ok');
      return true;
    } catch (e) { C.failed = true; trace('corner: could not make the window: ' + e); return false; }
  }
  function cornerWanted() {
    const p = MenuBar.prefs;
    return cornerShouldShow(p, onShiftNow(mem), visible);
  }
  function showCorner() {
    if (!makeCorner()) return;
    placeCorner();
    C.leaveAt = 0;
    C.win.orderFrontRegardless; C.visible = true; C.ignoring = null;
    cjs('Corner.setControls(' + !!MenuBar.prefs.cornerControls + '); Corner.appear()');
    trace('corner: shown');
  }
  function hideCorner(now) {          // a short fade, then gone
    if (!C.visible || C.leaveAt) return;
    cjs('Corner.leave()'); C.leaveAt = now + 330; C.dragging = false;
  }
  function saveCornerSpot() {
    const f = C.win.frame;
    const p = clampCorner(f.origin.x, f.origin.y);
    C.win.setFrameOrigin($.NSMakePoint(p.x, p.y));
    MenuBar.prefs.corner = p; savePrefs();
  }
  function cornerHit(x, yTop) { return cornerHitTest(C.L, x, yTop); }
  function cornerLoop(now) {
    if (!C.win) { if (cornerWanted()) showCorner(); return; }
    try {
      if (C.leaveAt && now >= C.leaveAt) { C.win.orderOut(null); C.visible = false; C.leaveAt = 0; trace('corner: hidden'); }
      const wanted = cornerWanted();
      if (wanted && (!C.visible || C.leaveAt)) { if (C.leaveAt) { C.leaveAt = 0; cjs('Corner.appear()'); } else showCorner(); }
      else if (!wanted && C.visible) hideCorner(now);
      if (!C.visible) return;
      // messages from the Corner page
      const t = C.web.title, title = (t && !t.isNil()) ? t.js : '';
      if (title !== C.lastTitle) {
        C.lastTitle = title;
        const kind = title.split('|')[0];
        if (kind === 'drag') {
          const m = $.NSEvent.mouseLocation, f = C.win.frame;
          C.dragging = true; C.grab = { dx: m.x - f.origin.x, dy: m.y - f.origin.y };
        } else if (kind.startsWith('act:')) {
          const a = kind.slice(4); trace('corner: ' + a);
          if (a === 'hidecorner') { MenuBar.prefs.cornerShown = false; savePrefs(); lastMenuUpdate = 0; }
          else if (a === 'start' || a === 'hours') { setHiddenNative(false, 'corner'); js('window.Companion && Companion.command(' + JSON.stringify(a) + ')'); }
        }
      }
      if (C.dragging) {
        if (Number($.NSEvent.pressedMouseButtons) & 1) {
          const m = $.NSEvent.mouseLocation;
          C.win.setFrameOrigin($.NSMakePoint(Math.round(m.x - C.grab.dx), Math.round(m.y - C.grab.dy)));
        } else { C.dragging = false; saveCornerSpot(); trace('corner: moved'); }
        return;
      }
      const m = $.NSEvent.mouseLocation, f = C.win.frame;
      const hit = cornerHit(m.x - f.origin.x, f.size.height - (m.y - f.origin.y));
      if (C.ignoring !== !hit) { C.ignoring = !hit; C.win.setIgnoresMouseEvents(!hit); }
      if (now - C.lastScreenCheck > 5000) {          // a monitor unplugged or rearranged: bring him back on screen
        C.lastScreenCheck = now;
        const p = clampCorner(f.origin.x, f.origin.y);
        if (p.x !== Math.round(f.origin.x) || p.y !== Math.round(f.origin.y)) { C.win.setFrameOrigin($.NSMakePoint(p.x, p.y)); MenuBar.prefs.corner = p; savePrefs(); }
      }
    } catch (e) {
      if (!C.loopErr) { C.loopErr = true; trace('corner: loop error (logged once): ' + e); }
    }
  }

  // ---- birthdays (taken over from Ember): a helper reads Calendar + "Ember birthdays.csv" every 6 hours ----
  const bdayPath = dataDir + '/birthdays.json';
  const emberBdayPath = home + '/Library/Application Support/Ember/birthdays.json';   // until Ash's own list exists
  const bdayCsv = (ASH_DIR && fm.fileExistsAtPath(ASH_DIR + '/Ember birthdays.csv')) ? ASH_DIR + '/Ember birthdays.csv' : '';
  let lastBdayRun = 0, lastBdayRead = 0, lastBdaySent = '', lastFront = 0;
  function fileTime(p) {
    try { const a = fm.attributesOfItemAtPathError(p, null); if (!a || a.isNil()) return 0; return a.fileModificationDate.timeIntervalSince1970 * 1000; } catch (e) { return 0; }
  }
  function runBirthdays() {
    if (!fm.fileExistsAtPath(resDir + '/birthdays.js')) return;
    const q = (x) => "'" + String(x).replace(/'/g, "'\\''") + "'";
    try { sa.doShellScript('/usr/bin/osascript -l JavaScript ' + q(resDir + '/birthdays.js') + ' ' + q(bdayPath) + (bdayCsv ? ' ' + q(bdayCsv) : '') + ' > /dev/null 2>&1 &'); trace('birthdays: checking Calendar'); } catch (e) {}
  }
  function pushBirthdays() {
    const p = fm.fileExistsAtPath(bdayPath) ? bdayPath : emberBdayPath;
    const txt = readText(p); if (!txt) return;
    try {
      const items = (JSON.parse(txt).items || []).map((b) => ({ name: b.name, date: b.date }));
      const out = JSON.stringify(items);
      if (out !== lastBdaySent) { lastBdaySent = out; trace('birthdays: ' + items.length + ' in the year ahead'); }
      js('window.Companion && Companion.setBirthdays && Companion.setBirthdays(' + out + ')');
    } catch (e) {}
  }

  trace('timesheet ok (' + Object.keys(log.days).length + ' days); entering main loop');
  let loopSeen = false;
  const stats = { calls: 0, events: 0, errors: 0, since: Date.now(), reported: false };
  let lastTitle = '', lastPing = 0, visible = false, lastSummonCheck = 0, lastSample = Date.now(), lastSave = 0, lastPush = 0, lastLoop = Date.now();
  // Hide / show: one switch, saved, so he stays hidden through restarts until shown again
  function setHiddenNative(h, why) {
    if (!!MenuBar.prefs.hidden === !!h) return;
    MenuBar.prefs.hidden = !!h; savePrefs();
    if (h && visible) { win.orderOut(null); visible = false; }
    pushPrefs(); lastMenuUpdate = 0;
    trace((h ? 'hidden' : 'shown') + ' (' + why + ')');
  }
  while (true) {
    // Wait up to 0.15s for a mouse/keyboard event. macOS hands back "nothing" as a null that
    // JavaScript can trip over, so treat any hiccup here as "no event this time".
    let ev = null;
    stats.calls++;
    try {
      ev = app.nextEventMatchingMaskUntilDateInModeDequeue(
        0xFFFFFFFF, $.NSDate.dateWithTimeIntervalSinceNow(0.15), $('kCFRunLoopDefaultMode'), true);
    } catch (e) {
      stats.errors++;
      if (stats.errors <= 2) trace('event wait hiccup (handled): ' + e);
      try { $.NSRunLoop.currentRunLoop.runModeBeforeDate($('kCFRunLoopDefaultMode'), $.NSDate.dateWithTimeIntervalSinceNow(0.1)); } catch (e2) { try { $.NSThread.sleepForTimeInterval(0.1); } catch (e3) {} }
    }
    try { if (ev && typeof ev.isNil === 'function' && !ev.isNil()) { app.sendEvent(ev); stats.events++; } } catch (e) {}
    if (!stats.reported && Date.now() - stats.since > 30000) {
      stats.reported = true;
      trace('loop check after 30s: ' + stats.calls + ' waits, ' + stats.events + ' events, ' + stats.errors + ' hiccups');
    }
    if (!loopSeen) { loopSeen = true; trace('main loop running'); setupMenuBar(resDir); }

    // The page signals via its title: "kind|seq|shiftStart|shiftEnd"
    const t = web.title;
    const title = (t && !t.isNil()) ? t.js : '';
    if (title !== lastTitle) {
      lastTitle = title;
      const parts = title.split('|');
      const kind = parts[0];
      if (kind !== 'state') trace('page: ' + kind);
      if (parts.length >= 4) {
        const on = Number(parts[2]) || 0, off = Number(parts[3]) || 0;
        if (on !== mem.on || off !== mem.lastOff) { applyShift(log, mem, on, off); save(); pushHours(); }
      }
      if (parts.length >= 6) { menuState.pausedUntil = Number(parts[4]) || 0; menuState.pauseKind = parts[5] || ''; }
      if (parts.length >= 8) {
        if (applyBreak(log, mem, Number(parts[6]) || 0, parts[7] || '', Date.now(), Number(parts[9]) || 0)) {
          trace(mem.breakStart ? (mem.breakKind === 'lunch' ? 'lunch started' : 'break started') : 'back from break');
          save(); pushHours();
        }
        menuState.breakStart = mem.breakStart; menuState.breakKind = mem.breakKind;
      }
      if (parts.length >= 9 && parts[8]) {
        try {
          const notes = JSON.parse(decodeURIComponent(parts[8]));
          dayOf(log, dayKey(Date.now())).ash = notes;
          menuState.lunchTaken = !!(notes.lunch && (notes.lunch === 'taken' || notes.lunch === 'on'));
        } catch (e) {}
      }
      if (kind === 'show' && !visible && !MenuBar.prefs.hidden) { win.orderFrontRegardless; visible = true; }
      else if (kind === 'hide' && visible) { win.orderOut(null); visible = false; }
      else if (kind === 'openurl') {          // a link from Ash's speech bubble (only ever a https web page)
        const url = decodeURIComponent(parts[10] || '');
        if (/^https:\/\/[^\s'"\\]+$/.test(url)) { trace('opening link'); try { sa.doShellScript("open '" + url + "'"); } catch (e) {} }
      }
      else if (kind === 'setvac') {           // Vacation Mode dates from Ash's bubble ("" = off)
        try {
          const raw = decodeURIComponent(parts[10] || ''), v = raw ? JSON.parse(raw) : null;
          MenuBar.prefs.vacation = (v && /^\d{4}-\d\d-\d\d$/.test(v.from) && /^\d{4}-\d\d-\d\d$/.test(v.to)) ? { from: v.from, to: v.to } : null;
          savePrefs(); pushPrefs(); lastMenuUpdate = 0;
          trace(MenuBar.prefs.vacation ? 'vacation set: ' + v.from + ' to ' + v.to : 'vacation off');
        } catch (e) {}
      }
      else if (kind === 'openlog') { save(); try { sa.doShellScript('open ' + JSON.stringify(csvPath)); } catch (e) {} }
      else if (kind === 'quit') { save(); break; }
    }

    const now = Date.now();
    // Menu bar: run whatever was picked, and keep the menu up to date
    const act = takeMenuClick();
    if (act) {
      trace('menu bar: ' + act);
      if (act === 'toggle') setHiddenNative(!MenuBar.prefs.hidden, 'menu bar');
      else if (act === 'hair') {
        MenuBar.prefs.hair = !MenuBar.prefs.hair;
        savePrefs(); pushPrefs(); lastMenuUpdate = 0;
      }
      else if (act === 'vacation') { setHiddenNative(false, 'vacation'); js('window.Companion && Companion.command("vacation")'); }
      else if (act === 'ember') { setHiddenNative(false, 'Ember time'); js('window.Companion && Companion.command("ember")'); }
      else if (act === 'summon') { setHiddenNative(false, 'called over'); js('window.Companion && Companion.command("summon")'); }
      else if (act === 'offduty') { MenuBar.prefs.offDuty = !MenuBar.prefs.offDuty; if (MenuBar.prefs.offDuty) MenuBar.prefs.cornerShown = true; savePrefs(); lastMenuUpdate = 0; }
      else if (act === 'corner') { MenuBar.prefs.cornerShown = !MenuBar.prefs.cornerShown; if (MenuBar.prefs.cornerShown) setHiddenNative(false, 'show corner'); savePrefs(); lastMenuUpdate = 0; }
      else if (act === 'controls') { MenuBar.prefs.cornerControls = !MenuBar.prefs.cornerControls; savePrefs(); cjs('Corner.setControls(' + MenuBar.prefs.cornerControls + ')'); lastMenuUpdate = 0; }
      else if (act === 'cornerreset') { MenuBar.prefs.corner = null; savePrefs(); if (C.win) placeCorner(); }
      else if (act === 'sheet') { save(); try { sa.doShellScript('open ' + JSON.stringify(csvPath)); } catch (e) {} }
      else js('window.Companion && Companion.command(' + JSON.stringify(act) + ')');
    }
    if (now - lastMenuUpdate > 1000) {
      lastMenuUpdate = now;
      menuState.onShift = onShiftNow(mem); menuState.shiftStart = mem.on; menuState.visible = visible;
      updateMenuBar(menuState);
    }
    cornerLoop(now);
    // Double-clicking Ash while he's running drops a "summon" file; call him over
    if (now - lastSummonCheck > 700) {
      lastSummonCheck = now;
      if (fm.fileExistsAtPath(summonPath)) {
        fm.removeItemAtPathError(summonPath, null);
        trace('summoned');
        setHiddenNative(false, 'opened Ash.app');
        js('window.Companion && Companion.summon()');
      }
      if (fm.fileExistsAtPath(togglePath)) {
        fm.removeItemAtPathError(togglePath, null);
        setHiddenNative(!MenuBar.prefs.hidden, 'keyboard shortcut');
      }
    }

    // Woke from sleep? (Ash is frozen while the Mac sleeps, so the clock jumps.) Record it straight away.
    if (now - lastLoop > SLEEP_GAP_SEC * 1000) {
      const gapMin = Math.round((now - lastLoop) / 60000);
      const r = sample(log, mem, now, (now - lastSample) / 1000); lastSample = now;
      trace('woke up after about ' + gapMin + ' min asleep' + (r === 'slept' ? ' (not counted as working time)' : ''));
      save(); pushHours();
      js('window.Companion && Companion.onWake && Companion.onWake(' + (now - lastLoop) + ')');
    }
    lastLoop = now;
    // Add up working time while you're on shift
    if (now - lastSample > SAMPLE_SEC * 1000) {
      sample(log, mem, now, (now - lastSample) / 1000);
      lastSample = now;
    }
    if (now - lastSave > 5 * 60000) { lastSave = now; save(); }
    if (now - lastPush > 10000) { lastPush = now; pushHours(); pushPrefs(); }
    if (now - lastBdayRun > 6 * 3600000 && now - stats.since > 20000) { lastBdayRun = now; runBirthdays(); }
    if (now - lastBdayRead > 60000 && now - stats.since > 8000) { lastBdayRead = now; pushBirthdays(); }
    // Which app is in front (just its name, checked every 30s, never written down): lets Ash spot work apps off the clock
    if (now - lastFront > 30000 && now - stats.since > 15000) {
      lastFront = now;
      try {
        const fa = $.NSWorkspace.sharedWorkspace.frontmostApplication;
        const name = (fa && !fa.isNil() && !fa.localizedName.isNil()) ? fa.localizedName.js : '';
        js('window.Companion && Companion.setFrontApp && Companion.setFrontApp(' + JSON.stringify(name) + ')');
      } catch (e) {}
    }

    // Nudge the page's clock every 20s so it keeps time even while hidden
    if (now - lastPing > 20000) {
      lastPing = now;
      js('window.Companion && Companion.tick()');
    }
  }
  return '';
}

if (typeof module !== 'undefined') module.exports = { clampToScreens, cornerHitTest, cornerShouldShow, newLog, applyShift, applyBreak, sample, summaries, toCSV, dayKey, dur, folderFor, SLEEP_GAP_SEC };
