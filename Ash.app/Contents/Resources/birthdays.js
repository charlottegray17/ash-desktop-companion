// Ember's birthday finder. Runs in the background every few hours.
// Reads a year of birthdays from Calendar (including the Birthdays calendar), plus anything you've
// added to "Ember birthdays.csv", and writes them to a small JSON file for Ember.
// It also lists everyone it found at the bottom of "Ember birthdays.csv", so you can see who's covered.
ObjC.import('Foundation');
ObjC.import('EventKit');

function pad(n) { return (n < 10 ? '0' : '') + n; }
function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

function cleanName(title) {
  let n = String(title);
  n = n.replace(/[\u{1F380}-\u{1F3FF}\u{1F600}-\u{1F64F}\u{1F900}-\u{1F9FF}☀-➿]/gu, ' ');
  n = n.replace(/\b\d+(st|nd|rd|th)\b/ig, ' ');
  n = n.replace(/['’]s\s+(birthday|bday|b-day|b'day)\b/ig, ' ');
  n = n.replace(/\b(happy|birthday|bday|b-day|b'day)\b/ig, ' ');
  n = n.replace(/['’]s\s*$/, '').replace(/[-–:()!.,]+/g, ' ').replace(/\s+/g, ' ').trim();
  return n || String(title).trim();
}

function run(argv) {
  const out = argv[0];
  const manualPath = argv[1] || '';
  const result = { updated: Date.now(), items: [], source: '', status: '' };
  const write = () => $.NSString.alloc.initWithUTF8String(JSON.stringify(result)).writeToFileAtomicallyEncodingError(out, true, 4, null);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const end = new Date(start.getTime() + 367 * 86400000);
  const seen = {};
  function add(name, d, src) {
    const key = name.toLowerCase() + '|' + dayKey(d);
    if (seen[key]) return;
    seen[key] = true;
    result.items.push({ name, date: dayKey(d), from: src });
  }

  // 1. Calendar
  let calNote = '', calOk = false;
  try {
    const store = $.EKEventStore.alloc.init;
    let status = Number($.EKEventStore.authorizationStatusForEntityType(0));
    if (status === 0) {
      result.status = 'Waiting for you to allow Calendar access…'; write();
      const cb = function (granted, err) {};
      try {
        if (store.respondsToSelector('requestFullAccessToEventsWithCompletion:')) store.requestFullAccessToEventsWithCompletion(cb);
        else store.requestAccessToEntityTypeCompletion(0, cb);
      } catch (e) { calNote = 'Couldn\'t ask for Calendar access (' + e + ').'; }
      const until = Date.now() + 180000;
      while (Date.now() < until) {
        $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(0.5));
        status = Number($.EKEventStore.authorizationStatusForEntityType(0));
        if (status !== 0) break;
      }
    }
    if (status === 3) {
      const pred = store.predicateForEventsWithStartDateEndDateCalendars(
        $.NSDate.dateWithTimeIntervalSince1970(start.getTime() / 1000),
        $.NSDate.dateWithTimeIntervalSince1970(end.getTime() / 1000), $());
      const events = store.eventsMatchingPredicate(pred);
      const count = events.count;
      let found = 0;
      for (let i = 0; i < count; i++) {
        const ev = events.objectAtIndex(i);
        const title = ev.title.isNil() ? '' : ev.title.js;
        const cal = ev.calendar;
        const calTitle = cal.title.isNil() ? '' : cal.title.js;
        const isBirthdayCal = Number(cal.type) === 4 || /birthday/i.test(calTitle);
        if (!isBirthdayCal && !/(birthday|bday|b-day|b'day|\u{1F382})/iu.test(title)) continue;
        const when = new Date(ev.startDate.timeIntervalSince1970 * 1000);
        add(cleanName(title), when, 'Calendar'); found++;
      }
      result.source = 'Calendar';
      calOk = true;
      const people = result.items.filter((b) => b.from === 'Calendar').length;
      calNote = 'From your Calendar: ' + people + ' birthday' + (people === 1 ? '' : 's') + ' in the year ahead.';
    } else if (status === 1 || status === 2) {
      calNote = 'Calendar access is off. Turn it on in System Settings → Privacy & Security → Calendars → Ember.';
    } else if (status === 4) {
      calNote = 'Ember can only add to Calendar, not read it. In System Settings → Privacy & Security → Calendars, set Ember to Full Access.';
    } else {
      calNote = 'Calendar access wasn\'t answered yet. Quit and reopen Ember to be asked again.';
    }
  } catch (e) {
    calNote = 'Couldn\'t read Calendar (' + e + ').';
  }

  // 2. Your own list, "Ember birthdays.csv": Name, DD/MM (year optional)
  let manual = 0;
  try {
    const s = manualPath ? $.NSString.stringWithContentsOfFileEncodingError(manualPath, 4, null) : null;
    if (s && !s.isNil()) {
      for (const line of s.js.split(/\r?\n/)) {
        const row = line.trim();
        if (!row || row[0] === '#') continue;
        const [name, date] = row.split(',').map((c) => c.trim());
        const m = /^(\d{1,2})[\/.-](\d{1,2})/.exec(date || '');
        if (!name || !m) continue;
        const day = Number(m[1]), month = Number(m[2]) - 1;
        for (const y of [start.getFullYear(), start.getFullYear() + 1]) {
          const d = new Date(y, month, day);
          if (d >= start && d < end) { add(name, d, 'your list'); manual++; }
        }
      }
    }
  } catch (e) {}

  result.status = calNote + (manual ? ' Plus ' + manual + ' you added yourself.' : '');
  if (!result.source) result.source = manual ? 'list' : 'none';
  write();
  if (calOk && manualPath) {
    try { updateList(manualPath, result.items.filter((b) => b.from === 'Calendar')); } catch (e) {}
  }
  return '';
}

// Rewrites the bottom of "Ember birthdays.csv" with everyone found in Calendar, by month.
// Your own rows at the top are kept exactly as they are.
const MARKER = '# ---- Found in your Calendar';
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HEADER = [
  '# EMBER\'S BIRTHDAYS',
  '# Ember reads birthdays from your Calendar by herself. Everyone she has found is listed at the',
  '# bottom of this file, month by month, so you can see who is already covered.',
  '#',
  '# Anyone missing? Add them under the "Name,Birthday" line: their name, a comma, then day/month.',
  '# For example:   Kemi,14/03',
  '# Save the file, then double-click Ember and she\'ll pick them up.',
  'Name,Birthday (day/month)',
];
function buildList(existing, found) {
  const lines = (existing || '').split(/\r?\n/);
  const cut = lines.findIndex((l) => l.indexOf(MARKER) === 0);
  const top = cut < 0 ? lines : lines.slice(0, cut);
  // keep the rows you added; refresh the instructions around them
  const yours = top.filter((l) => l.trim() && l.trim()[0] !== '#' && !/^name\s*,/i.test(l.trim()));
  const out = HEADER.concat(yours, ['', '']);
  const people = {};
  for (const b of found) {
    const [y, m, d] = b.date.split('-').map(Number);
    const k = b.name.toLowerCase();
    if (!people[k]) people[k] = { name: b.name, m, d };
  }
  const list = Object.values(people).sort((a, b) => a.m - b.m || a.d - b.d || a.name.localeCompare(b.name));
  out.push(MARKER + ': ' + list.length + ' birthdays (Ember keeps this part up to date, so no need to edit it) ----');
  let month = 0;
  for (const p of list) {
    if (p.m !== month) { month = p.m; out.push('#', '# ' + MONTH_NAMES[month - 1]); }
    out.push('#   ' + pad(p.d) + '/' + pad(p.m) + '   ' + p.name);
  }
  return out.join('\n') + '\n';
}
function updateList(path, found) {
  const s = $.NSString.stringWithContentsOfFileEncodingError(path, 4, null);
  const existing = (s && !s.isNil()) ? s.js : '';
  const next = buildList(existing, found);
  if (next !== existing) $.NSString.alloc.initWithUTF8String(next).writeToFileAtomicallyEncodingError(path, true, 4, null);
}
if (typeof module !== 'undefined') module.exports = { buildList, cleanName };
