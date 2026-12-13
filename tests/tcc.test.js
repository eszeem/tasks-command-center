const test = require('node:test');
const assert = require('node:assert/strict');
const { I, stub, task } = require('./setup');

test('task numbers, owners and links in the description', () => {
  assert.equal(I.numberOf('**A12 Send the offer** 👤 [[Jane Doe]]'), 'A12');
  assert.equal(I.numberOf('Send the offer'), '');
  assert.equal(I.autoLabel('https://acme.atlassian.net/browse/ERP-482'), 'ERP-482');
  assert.equal(I.autoLabel('https://dev.azure.com/acme/x/_workitems/edit/4711'), 'DevOps 4711');
  assert.equal(I.autoLabel('https://github.com/a/b/issues/12'), 'GitHub #12');
  const d = I.setLinkInDescription('**A1 Test** 👤 [[Jane Doe]] #project/acme', 'https://acme.atlassian.net/browse/ERP-1', 'ERP-1');
  assert.match(d, /\*\*A1 Test\*\* 🔗 \[ERP-1\]\(https:\/\/acme\.atlassian\.net\/browse\/ERP-1\) 👤 \[\[Jane Doe\]\]/);
  assert.equal(I.linkOf(d).url, 'https://acme.atlassian.net/browse/ERP-1');
  assert.match(I.setOwnersInDescription('**A1 Test** 👤 [[Jane Doe]] #project/acme', ['[[John Roe]]']), /👤 \[\[John Roe\]\] #project\/acme/);
  assert.equal(I.isMine('**A1 Test** #project/acme'), true);
  assert.equal(I.isMine('**A1 Test** 👤 [[Jane Doe]]'), false);
  assert.equal(I.isMine('**A1 Test** 👤 all'), true);
});

test('dates in the Excel column Meeting', () => {
  const w = I.parseWhen('15.12.2026 10:00-11:30');
  assert.deepEqual(w, { date: '2026-12-15', time: '10:00', end: '11:30' });
  assert.equal(I.formatWhen(w), '2026-12-15 10:00-11:30');
  assert.deepEqual(I.parseWhen('2026-12-18'), { date: '2026-12-18', time: '', end: '' });
  assert.equal(I.parseWhen('sometime'), null);
  assert.equal(I.parseWhen(''), null);
});

test('quick capture', () => {
  const ctx = {
    today: '2026-12-11',
    findProject: (w) => (w === 'acme' ? { tag: '#project/acme', name: 'Acme Rollout' } : null),
    findPerson: (w) => (w === 'Jane' ? 'Jane Doe' : null),
  };
  const r = I.parseCapture('Check the archive #acme @Jane tomorrow ! https://x.org/1', ctx);
  assert.equal(r.text, 'Check the archive');
  assert.equal(r.project.tag, '#project/acme');
  assert.deepEqual(r.people, ['Jane Doe']);
  assert.equal(r.due, '2026-12-12');
  assert.equal(r.prio, '1');
  assert.equal(r.link, 'https://x.org/1');
});

test('quick capture: a project chosen in the list survives typing', () => {
  const after = I.captureProjectAfter;
  const acme = '#project/acme';
  const beta = '#project/beta';
  // Project chosen first, then text without #tag: the choice stays (NF4).
  assert.equal(after(beta, beta, null, null), beta);
  // A #tag typed in the text takes over.
  assert.equal(after(beta, beta, null, acme), acme);
  // Chosen in the list after the #tag: typing on keeps the choice.
  assert.equal(after(beta, beta, acme, acme), beta);
  // The #tag removed again: back to the project of the list (or the remembered one, or none).
  assert.equal(after(acme, beta, acme, null), beta);
  assert.equal(after(acme, '', acme, null), '');
});

test('filters: people, number, priority and relative dates', () => {
  const f = (o) => ({ ...I.PL_NO_FILTER, persons: [], keys: [], prios: [], ...o });
  const a = task('**A1 Offer** 👤 [[Jane Doe]] #project/acme', { due: '2026-12-08', priority: '1' });
  const b = task('**A2 Plan** #project/acme', { due: '2026-12-15' });
  const c = task('**B1 Data** 👤 [Maria Lopez] (assumed) #project/beta', { due: '2026-12-20', type: 'DONE', done: '2026-12-10' });
  const today = '2026-12-11';
  assert.equal(I.filterMatches(f({ persons: ['Jane Doe'] }), a, today), true);
  assert.equal(I.filterMatches(f({ persons: ['Jane Doe'] }), b, today), false);
  assert.equal(I.filterMatches(f({ persons: ['Sam Taylor'] }), b, today), true, 'a task without owner is mine');
  assert.equal(I.filterMatches(f({ persons: ['Maria Lopez'] }), c, today), true, 'brackets and the assumed mark are ignored');
  assert.equal(I.filterMatches(f({ keys: ['A2'] }), b, today), true);
  assert.equal(I.filterMatches(f({ prios: ['1'] }), a, today), true);
  assert.equal(I.filterMatches(f({ prios: ['1'] }), b, today), false);
  assert.equal(I.filterMatches(f({ mode: 'overdue' }), a, today), true);
  assert.equal(I.filterMatches(f({ mode: 'overdue' }), b, today), false);
  assert.equal(I.filterMatches(f({ mode: 'nextweek' }), b, today), true);
  assert.equal(I.filterMatches(f({ mode: 'thisweek' }), b, today), false);
  assert.equal(I.filterMatches(f({ mode: 'range', from: '2026-12-01', to: '2026-12-10' }), a, today), true);
  assert.equal(I.filterMatches(f({ field: 'done', mode: 'day', from: '2026-12-10', to: '2026-12-10' }), c, today), true);
  assert.deepEqual(I.filterWindow(f({ mode: 'thisweek' }), today), { from: '2026-12-07', to: '2026-12-13' });
  assert.equal(I.filterActive(f({})), false);
  assert.equal(I.filterActive(f({ mode: 'today' })), true);
  assert.equal(I.filterActive(f({ query: 'path includes X' })), true);
  // Text in the task, without regard to case; names count as text too.
  assert.equal(I.filterMatches(f({ text: 'offer' }), a, today), true);
  assert.equal(I.filterMatches(f({ text: 'OFFER' }), b, today), false);
  assert.equal(I.filterMatches(f({ text: 'jane' }), a, today), true);
  assert.equal(I.filterMatches(f({ text: '  ' }), b, today), true, 'blanks are no filter');
  assert.equal(I.filterActive(f({ text: 'x' })), true);
  assert.equal(I.filterActive(f({ text: ' ' })), false);
});

test('filters as lines of a Tasks query', () => {
  const lines = I.filterQueryLines({ ...I.PL_NO_FILTER, persons: ['Jane Doe', 'John Roe'], keys: ['A1', 'B12'], prios: ['1', '3'], mode: 'range', from: '2026-12-01', to: '', query: 'path includes Meetings' }, '2026-12-11');
  assert.equal(lines[0], '(description regex matches /👤[^#]*\\[\\[?Jane Doe[\\]|]/) OR (description regex matches /👤[^#]*\\[\\[?John Roe[\\]|]/)');
  assert.equal(lines[1], '(priority is high) OR (priority is none)');
  assert.equal(lines[2], 'description regex matches /^\\s*\\*\\*(A1|B12)\\b/');
  assert.equal(lines[3], 'due on or after 2026-12-01');
  assert.equal(lines[4], 'path includes Meetings');
  // No nested quantifiers: Tasks refuses them.
  assert.doesNotMatch(lines[0], /\)\?|\)\*/);
  assert.deepEqual(I.filterQueryLines({ ...I.PL_NO_FILTER, persons: [], keys: [], prios: [], mode: 'today' }, '2026-12-11'), ['due on 2026-12-11']);
  assert.deepEqual(I.filterQueryLines({ ...I.PL_NO_FILTER, persons: [], keys: [], prios: [], text: ' Pegging ' }, '2026-12-11'), ['description includes Pegging']);
});

test('Excel: workbook round trip with sheet protection', async () => {
  const S = { todo: 'Todo', progress: 'In Progress', done: 'Done', cancelled: 'Cancelled' };
  const row = (o) => ({ id: 'a1', nr: 'A1', task: 'Offer', owner: 'Jane Doe', owners: ['Jane Doe'], helpers: 'John Roe, Sam Taylor', waits: 'A7', blocks: 'A9', checklist: '2/5', status: 'Todo', statusType: 'TODO', prio: 'high', due: '2026-12-08', deadline: '', link: null, created: '2026-12-01', updated: '2026-12-09', closed: '', source: 'Acme', latest: '', feedback: '', meeting: '', outlook: '', ...o });
  const model = {
    project: 'Acme', tag: '#project/acme', exportedAt: new Date('2026-12-11T08:00:00Z'), today: '2026-12-11', includeLatest: false, includeOutlook: true,
    autoApply: true, protect: true, version: 'test', status: S, prios: ['highest', 'high', 'medium', 'normal', 'low', 'lowest'],
    rows: [row({}), row({ id: 'a2', nr: 'A2', task: 'Plan', status: 'Done', statusType: 'DONE', closed: '2026-12-10', prio: 'normal' })], extraRows: [], logo: null,
  };
  const bytes = await I.zipFiles(I.buildWorkbook(model));
  const files = await I.unzipFiles(bytes);
  const wb = I.readWorkbook(files);
  assert.deepEqual(Array.from(wb.sheets.keys()), ['Overview', 'Tasks', 'Metrics', 'Info', '_tcc']);
  const tasks = wb.sheets.get('Tasks');
  const head = Array.from(tasks.rows.get(4).values()).map((c) => c.v);
  assert.deepEqual(head.slice(0, 15), ['No.', 'Task', 'Owner', 'Contributors', 'Status', 'Priority', 'Due', 'Deadline (text)', 'Checklist', 'Link', 'Waits for', 'Blocks', 'Meeting', 'Outlook', 'Created']);
  assert.equal(head[15], 'Updated');
  assert.equal(tasks.rows.get(5).get(1).v, 'Offer');
  assert.equal(tasks.rows.get(5).get(3).v, 'John Roe, Sam Taylor', 'contributors in their own column');
  assert.equal(tasks.rows.get(5).get(10).v, 'A7', 'what the task waits for');
  assert.equal(tasks.rows.get(5).get(11).v, 'A9', 'which tasks wait for this one');
  assert.equal(tasks.rows.get(5).get(8).v, '2/5', 'progress of the checklist');
  assert.equal(typeof tasks.rows.get(5).get(15).v, 'number', 'the day of the latest change is a date');
  assert.equal(tasks.rows.get(6).get(4).v, 'Done');
  const xml = new TextDecoder().decode(files.get('xl/worksheets/sheet2.xml'));
  assert.match(xml, /<sheetProtection sheet="1"[^>]*autoFilter="0"/);
  assert.doesNotMatch(xml, /dxfId="0"/, 'done rows are not struck through');
  const styles = new TextDecoder().decode(files.get('xl/styles.xml'));
  const xfs = styles.split('<cellXfs')[1].split('</cellXfs>')[0].match(/<xf\b[^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g);
  const taskCol = +/<col min="2" max="2"[^>]*style="(\d+)"/.exec(xml)[1];
  assert.match(xfs[taskCol], /locked="0"/, 'the column Task is open for new rows');
  const styleOf = (r, c) => +tasks.rows.get(r).get(c).s;
  assert.notEqual(styleOf(4, 0), styleOf(4, 1), 'headings of read-only columns look different from those the team may change');
  assert.notEqual(styleOf(5, 1), styleOf(6, 1), 'a closed row is grey');
  assert.match(xfs[styleOf(5, 1)], /locked="0"/, 'the task text of a row may be changed');
  assert.doesNotMatch(xfs[styleOf(5, 0)], /locked="0"/, 'the number stays locked');
  assert.match(styles, /formatCode="yyyy-mm-dd"/, 'dates in the format of the language');
  assert.doesNotMatch(styles, /__TCC_DATE__/);
  assert.match(styles, /<tableStyle name="TCC Tasks"/);
  const table = new TextDecoder().decode(files.get('xl/tables/table1.xml'));
  assert.match(table, /ref="A4:T16"/, 'ten empty rows of the table for new items');
  assert.match(table, /tableStyleInfo name="TCC Tasks"/);
  const book = new TextDecoder().decode(files.get('xl/workbook.xml'));
  assert.match(book, /_xlnm\.Print_Titles" localSheetId="1">'Tasks'!\$4:\$4</, 'the headings repeat on every printed page');
  assert.equal(wb.sheets.get('_tcc').hidden, 'veryHidden');
  assert.equal(wb.author, 'Tasks Command Center', 'the file says who saved it last');
});

test('Excel: a task that stands twice (copy of a note) is written and read only once', () => {
  const r = (id, nr, path) => ({ id, nr, path });
  const once = I.uniqueRows([r('a1', 'A1', 'A.md'), r('a2', 'A2', 'A.md'), r('a1', 'A1', 'A copy.md'), r('', '', 'B.md')]);
  assert.deepEqual(once.rows.map((x) => x.path), ['A.md', 'A.md', 'B.md'], 'the first row of an ID wins, rows without ID stay');
  assert.deepEqual(once.dupes, ['A1']);
  const rows = [{ values: { id: 'a1' } }, { values: { id: 'a2' } }, { values: { id: 'a1' } }, { values: { id: '' } }];
  assert.deepEqual(I.duplicateIds(rows), ['a1'], 'rows of the same task are not taken over, so they cannot undo each other');
});

test('time export: hours per day and project', async () => {
  const e = (day, minutes, project, nr) => ({ day, minutes, pomodoro: minutes === 25, project, nr, text: 'Work ' + nr });
  const files = await I.unzipFiles(await I.zipFiles(I.buildTimeWorkbook([
    e('2026-12-01', 90, 'Acme', 'A1'), e('2026-12-01', 30, 'Beta', 'B1'), e('2026-12-02', 25, 'Acme', 'A2'),
  ], { month: '2026-12', now: new Date('2026-12-11T08:00:00Z') })));
  const wb = I.readWorkbook(files);
  const hours = wb.sheets.get('Hours');
  assert.equal(hours.rows.get(4).get(2).v, 'Acme');
  assert.equal(hours.rows.get(5).get(2).v, 1.5);
  assert.equal(hours.rows.get(5).get(3).v, 0.5);
  assert.equal(hours.rows.get(5).get(4).v, 2, 'sum of the day');
  assert.equal(hours.rows.get(36).get(4).v, 2.42, 'sum of the month');
  assert.equal(wb.sheets.get('Entries').rows.get(4).get(4).v, 90);
});

test('status report of a week', () => {
  const tasks = [
    task('**A1 Offer** 👤 [[Jane Doe]] #project/acme', { type: 'DONE', done: '2026-12-09', created: '2026-11-20' }),
    task('**A2 Plan** #project/acme', { due: '2026-12-01', created: '2026-12-08' }),
    task('**A3 Test** #project/acme', { type: 'IN_PROGRESS', due: '2026-12-16' }),
  ];
  const r = I.buildReport(tasks, { project: 'Acme', week: '2026-12-07', today: '2026-12-11' });
  const count = (k) => r.sections.find((s) => s.key === k).items.length;
  assert.equal(count('done'), 1);
  assert.equal(count('new'), 1);
  assert.equal(count('overdue'), 1);
  assert.equal(count('progress'), 1);
  assert.equal(count('next'), 1);
  assert.match(r.title, /Acme · week 50\/2026/);
  assert.match(r.markdown, /\*\*A1\*\* Offer — Jane Doe · ✅ 2026-12-09/);
  assert.match(r.html, /<h3>Overdue \(1\)<\/h3>/);
});

test('Microsoft Lists: fields and values', () => {
  const row = { id: 'a1', nr: 'A1', task: 'Offer', owner: 'Jane Doe', status: 'Todo', prio: 'high', due: '2026-12-08', deadline: 'end of week', link: { url: 'https://x.org/1' }, created: '2026-12-01', source: 'Acme' };
  const f = I.listFields(row);
  assert.equal(f.Title, 'Offer');
  assert.equal(f.TccLink, 'https://x.org/1');
  const v = I.listValues(f);
  assert.equal(v.due, '2026-12-08', 'dates survive the round trip in local time');
  assert.equal(v.id, 'a1');
  assert.equal(v.task, 'Offer');
});

test('selection keys survive moved lines', () => {
  const a = task('**A1 Offer**', { line: 4, block: 'a1' });
  const b = task('**A1 Offer**', { line: 7, block: 'a1' });
  assert.equal(I.selKey(a), I.selKey(b));
  assert.equal(stub.moment('2026-12-11').isValid(), true);
});

test('Microsoft Lists: dates stay the same in the time zone of any site', () => {
  assert.equal(I.listFields({ id: 'a1', task: 'x', due: '2026-12-08' }).TccDue, '2026-12-08T12:00:00Z');
  // Midnight of the site in UTC: UTC−8 gives 08:00 the same day, UTC+10 gives 14:00 the day before.
  assert.equal(I.listValues({ TccDue: '2026-12-08T08:00:00Z' }).due, '2026-12-08');
  assert.equal(I.listValues({ TccDue: '2026-12-07T14:00:00Z' }).due, '2026-12-08');
  assert.equal(I.listValues({ TccDue: '2026-12-07T23:00:00Z' }).due, '2026-12-08', 'Central Europe');
  assert.equal(I.listValues({ TccDue: '2026-12-08T12:00:00Z' }).due, '2026-12-08', 'noon as written');
  assert.equal(I.listFields({ id: 'a1', task: 'x'.repeat(400) }).Title.length, 255, 'single lines of text are cut to 255 characters');
});

test('sorting: Tasks lines and the order of the views', () => {
  assert.deepEqual(I.sortLines({ key: 'number' }), ['sort by description']);
  assert.deepEqual(I.sortLines({ key: 'due', reverse: true }), ['sort by due reverse', 'sort by description']);
  assert.deepEqual(I.sortLines({ key: 'status' }), ['sort by status.type', 'sort by description']);
  assert.deepEqual(I.sortLines({ key: 'unknown' }), ['sort by description']);
  const items = [
    { nr: 'A10', text: 'c', due: '2026-12-20', prio: '3', created: '2026-11-01', sch: '', type: 'TODO' },
    { nr: 'A2', text: 'a', due: '', prio: '1', created: '2026-12-01', sch: '', type: 'IN_PROGRESS' },
    { nr: 'A1', text: 'b', due: '2026-12-10', prio: '2', created: '2026-12-05', sch: '', type: 'TODO' },
  ];
  const order = (s) => items.slice().sort(I.sortCompare(s)).map((x) => x.nr).join(' ');
  assert.equal(order({ key: 'number' }), 'A1 A2 A10');
  assert.equal(order({ key: 'number', reverse: true }), 'A10 A2 A1');
  assert.equal(order({ key: 'due' }), 'A1 A10 A2', 'without a date at the end');
  assert.equal(order({ key: 'due', reverse: true }), 'A2 A10 A1', 'reversed as a whole, like Tasks does');
  assert.equal(order({ key: 'priority' }), 'A2 A1 A10', 'highest first');
  assert.equal(order({ key: 'status' }), 'A2 A1 A10', 'in progress first, then by number');
  assert.equal(order({ key: 'created', reverse: true }), 'A1 A2 A10');
});

/* ---------- 1.4 ---------- */

test('reminders in the task text', () => {
  const d = '**A6 Confirm the freeze** 👤 [[Jane Doe]] #project/acme';
  const r = I.setReminderInDescription(d, '2026-12-12 09:00');
  assert.equal(r, '**A6 Confirm the freeze** 🔔 2026-12-12 09:00 👤 [[Jane Doe]] #project/acme', 'before the owners');
  assert.equal(I.reminderOf(r), '2026-12-12 09:00');
  assert.deepEqual(I.ownersOf(r), ['Jane Doe']);
  assert.equal(I.plainTitle(r), 'A6 Confirm the freeze');
  assert.equal(I.coreText(r), '**A6 Confirm the freeze**');
  assert.equal(I.setReminderInDescription(r, ''), d, 'removed again');
  assert.equal(I.setReminderInDescription('**A1 Mine** #project/acme', '2026-12-12 14:30'), '**A1 Mine** 🔔 2026-12-12 14:30 #project/acme', 'before the tag');
  assert.equal(I.setReminderInDescription('Plain task', '2026-12-12 14:30'), 'Plain task 🔔 2026-12-12 14:30');
  assert.equal(I.reminderOf('Call back 🔔 2026-12-20'), '2026-12-20 09:00', 'without time: 9:00');
  assert.equal(I.reminderOf('No reminder'), '');
});

test('templates: relative dates, tree, lines', () => {
  assert.equal(I.relDate('+3d', '2026-12-14'), '2026-12-17');
  assert.equal(I.relDate('+2t', '2026-12-14'), '2026-12-16');
  assert.equal(I.relDate('+1w', '2026-12-14'), '2026-12-21');
  assert.equal(I.relDate('+1m', '2026-12-14'), '2027-01-14');
  assert.equal(I.relDate('-1d', '2026-12-14'), '2026-12-13');
  assert.equal(I.relDate('0', '2026-12-14'), '2026-12-14');
  assert.equal(I.relDate('2027-02-01', '2026-12-14'), '2027-02-01');
  assert.equal(I.relDate('soon', '2026-12-14'), '');
  const nodes = I.parseTemplate([
    '# Monthly close',
    '- [ ] Fill in the time sheet 📅 +2d',
    '- [x] Write the invoices ⏫ ⏳ +1d 📅 +5d ✅ 2026-01-01 ^old1',
    '    - [ ] Export the hours',
    '    - [ ] Create the invoices 📅 +4d',
    '- [ ] Book the travel expenses 👤 [[Jane Doe]] 📅 +1w',
    'Some text that is not a task',
  ].join('\n'), '2026-12-14');
  assert.equal(nodes.length, 3);
  assert.deepEqual(nodes.map((n) => n.text), ['Fill in the time sheet', 'Write the invoices', 'Book the travel expenses 👤 [[Jane Doe]]']);
  assert.equal(nodes[0].due, '2026-12-16');
  assert.equal(nodes[1].status, ' ', 'a ticked template task starts open');
  assert.equal(nodes[1].prio, '⏫');
  assert.equal(nodes[1].sch, '2026-12-15');
  assert.equal(nodes[1].due, '2026-12-19');
  assert.deepEqual(nodes[1].children.map((n) => [n.text, n.due]), [['Export the hours', ''], ['Create the invoices', '2026-12-18']]);
  const line = I.templateLine(nodes[2], { nr: 'A13', tag: '#project/acme', today: '2026-12-11' });
  assert.equal(line, '- [ ] **A13 Book the travel expenses** 👤 [[Jane Doe]] #project/acme ➕ 2026-12-11 📅 2026-12-21 ^a13');
  const sub = I.templateLine(nodes[1].children[1], { nr: '', tag: '#project/acme', today: '2026-12-11' });
  assert.equal(sub, '- [ ] Create the invoices #project/acme ➕ 2026-12-11 📅 2026-12-18');
  assert.equal(I.templateLine(nodes[1], { nr: 'A12', tag: '', today: '2026-12-11' }), '- [ ] **A12 Write the invoices** ⏫ ➕ 2026-12-11 ⏳ 2026-12-15 📅 2026-12-19 ^a12');
});

test('Eisenhower matrix: quadrants and moves', () => {
  const today = '2026-12-11';
  const it = (prio, due, sch) => ({ prio, due: due || '', sch: sch || '' });
  assert.equal(I.matrixQuadrant(it('1', '2026-12-12'), today), 1);
  assert.equal(I.matrixQuadrant(it('1', '2026-12-30'), today), 2);
  assert.equal(I.matrixQuadrant(it('3', '2026-12-10'), today), 3, 'overdue is urgent');
  assert.equal(I.matrixQuadrant(it('3', '', '2026-12-11'), today), 3, 'scheduled for today is urgent');
  assert.equal(I.matrixQuadrant(it('3'), today), 4);
  assert.equal(I.matrixQuadrant(it('2', '2026-12-30'), today), 4, 'medium is not important by default');
  assert.equal(I.matrixQuadrant(it('2', '2026-12-30'), today, { medium: true }), 2);
  assert.equal(I.matrixQuadrant(it('1', '2026-12-14'), today, { urgentDays: 3 }), 1);
  assert.deepEqual(I.matrixMove(it('3'), 1, today), { priority: '1', due: today });
  assert.deepEqual(I.matrixMove(it('1', '2026-12-12'), 2, today), { due: '2026-12-18' });
  assert.deepEqual(I.matrixMove(it('1', '2026-12-30'), 4, today), { priority: '3' });
  assert.deepEqual(I.matrixMove(it('3', '', '2026-12-11'), 4, today), { sch: '2026-12-18' });
  assert.deepEqual(I.matrixMove(it('3'), 4, today), {});
});

test('workload per person and week', () => {
  const today = '2026-12-11';
  const it = (owners, due, sch, open = true) => ({ owners, due: due || '', sch: sch || '', open });
  const wl = I.workload([
    it([], '2026-12-10'), it([], '2026-12-12'), it([], '2026-12-15'), it(['Jane Doe'], '2026-12-16'),
    it(['Jane Doe', 'John Roe (assumed)'], '2027-03-01'), it(['John Roe'], ''), it(['John Roe'], '', '2026-12-01'),
    it(['Jane Doe'], '2026-12-15', '', false),
  ], today, 4, 'Sam Taylor');
  assert.deepEqual(wl.columns, ['overdue', 'w0', 'w1', 'w2', 'w3', 'later', 'none']);
  assert.equal(wl.start, '2026-12-07');
  assert.deepEqual(wl.rows.map((r) => [r.name, r.total]), [['Sam Taylor', 3], ['John Roe', 3], ['Jane Doe', 2]], 'yourself first, then by number');
  const me = wl.rows[0].cells;
  assert.equal(me.overdue.length, 1);
  assert.equal(me.w0.length, 1);
  assert.equal(me.w1.length, 1);
  const john = wl.rows[1].cells;
  assert.equal(john.later.length, 1, 'assumed owner counts without the mark');
  assert.equal(john.none.length, 1);
  assert.equal(john.w0.length, 1, 'a past scheduled date counts for this week');
});

test('project figures and trend', () => {
  const today = '2026-12-11';
  const it = (tag, o) => ({ tag, open: o.open !== false, type: o.type || (o.open === false ? 'DONE' : 'TODO'), due: o.due || '', created: o.created || '', closed: o.closed || '', overdue: !!o.overdue, nr: o.nr || '', text: 't' });
  const s = I.projectStats([
    it('#p/a', { created: '2026-11-01', due: '2026-12-01', overdue: true }),
    it('#p/a', { created: '2026-11-20', due: '2026-12-20', nr: 'A2' }),
    it('#p/a', { created: '2026-12-02', due: '2026-12-15', nr: 'A3', type: 'IN_PROGRESS' }),
    it('#p/a', { created: '2026-10-01', open: false, closed: '2026-12-08' }),
    it('#p/a', { created: '2026-10-01', open: false, closed: '2026-11-03' }),
    it('', { created: '2026-12-10' }),
  ], today, 8);
  const a = s.get('#p/a');
  assert.equal(a.open, 3);
  assert.equal(a.overdue, 1);
  assert.equal(a.inProgress, 1);
  assert.equal(a.done, 2);
  assert.equal(a.doneWeek, 1);
  assert.equal(a.share, 40);
  assert.equal(a.next.nr, 'A3', 'the next due date from today on');
  assert.equal(a.trend.length, 8);
  assert.equal(a.trend[7], 3, 'open today');
  assert.equal(a.trend[6], 4, 'end of last week: A1, A2, A3 and the task done this week');
  assert.equal(I.projectHealth(a), 'yellow');
  assert.equal(I.projectHealth({ open: 4, overdue: 3 }), 'red');
  assert.equal(I.projectHealth({ open: 4, overdue: 0 }), 'green');
  assert.equal(s.get('').open, 1);
});

test('dependencies: blocked, blocking, IDs and filters', () => {
  const dep = (desc, o, id, on) => ({ ...task(desc, o), id: id || '', dependsOn: on || [] });
  const a4 = dep('**A4 Fix the mapping**', { line: 4 }, 'a4');
  const a3 = dep('**A3 Align the tests**', { line: 3 }, '', ['a4']);
  const b1 = dep('**B1 Analyse**', { line: 1, type: 'DONE' }, 'b1');
  const b2 = dep('**B2 Concept**', { line: 2 }, '', ['b1']);
  const map = I.dependencyMap([a4, a3, b1, b2]);
  const key = (x) => x.path + '|' + x.taskLocation.lineNumber;
  assert.deepEqual(map.get(key(a3)).by.map((x) => x.id), ['a4']);
  assert.deepEqual(map.get(key(a4)).blocks.map((x) => x.description), ['**A3 Align the tests**']);
  assert.equal(map.get(key(b2)).by.length, 0, 'a finished task blocks nothing');
  assert.equal(map.get(key(b2)).done.length, 1);
  assert.equal(I.newDependencyId(a3, new Set(['a4'])), 'a3');
  assert.match(I.newDependencyId(a3, new Set(['a3'])), /^[a-z0-9]{6}$/);
  assert.match(I.newDependencyId(task('Without number'), new Set()), /^[a-z0-9]{6}$/);
  const f = (dep) => ({ ...I.PL_NO_FILTER, dep });
  assert.equal(I.filterMatches(f('blocked'), a3, '2026-12-11', map), true);
  assert.equal(I.filterMatches(f('blocked'), a4, '2026-12-11', map), false);
  assert.equal(I.filterMatches(f('blocking'), a4, '2026-12-11', map), true);
  assert.equal(I.filterMatches(f('free'), a3, '2026-12-11', map), false);
  assert.equal(I.filterMatches(f('free'), b2, '2026-12-11', map), true);
  assert.deepEqual(I.filterQueryLines(f('blocked')), ['is blocked']);
  assert.deepEqual(I.filterQueryLines(f('free')), ['is not blocked']);
});

test('history stamps, last activity and checklists', () => {
  assert.equal(I.stampDay('2026-12-05 09:00: Draft shared'), '2026-12-05');
  assert.equal(I.stampDay('05.12.2026 09:00: Entwurf'), '2026-12-05');
  assert.equal(I.stampDay('Just a note'), '');
  const sub = (type) => ({ status: { type } });
  const x = { ...task('**A2 Plan**', { created: '2026-11-11' }), children: [{ description: '2026-12-05 09:00: shared' }, { description: '2026-12-08 14:00 ⏱ 90 min' }, sub('DONE'), sub('TODO'), sub('CANCELLED')] };
  assert.equal(I.lastActivity(x), '2026-12-08');
  assert.deepEqual(I.checklistOf(x), { done: 1, total: 2 });
  assert.equal(I.checklistOf(task('No children')), null);
});

test('weekly review groups', () => {
  const today = '2026-12-11';
  const it = (o) => ({ open: true, mine: true, overdue: false, unclear: false, due: '', sch: '', created: '2026-12-01', activity: '2026-12-10', rkey: o.rkey || 'k', ...o });
  const g = I.reviewGroups([
    it({ rkey: 'a', overdue: true, due: '2026-12-01' }),
    it({ rkey: 'b', mine: false, unclear: true }),
    it({ rkey: 'c', mine: false, activity: '2026-11-01' }),
    it({ rkey: 'd', activity: '2026-11-01', due: '2027-01-10' }),
    it({ rkey: 'e', created: '2026-11-20' }),
    it({ rkey: 'f', activity: '2026-11-01', due: '2027-01-10' }),
    it({ rkey: 'g', created: '2026-12-09' }),
  ], today, { staleDays: 14, reviewed: { f: '2026-12-05' } });
  const ids = (k) => g[k].map((x) => x.rkey);
  assert.deepEqual(ids('overdue'), ['a']);
  assert.deepEqual(ids('unclear'), ['b']);
  assert.deepEqual(ids('waiting'), ['c']);
  assert.deepEqual(ids('stale'), ['d'], '"fine as it is" keeps f out');
  assert.deepEqual(ids('undated'), ['e'], 'g is younger than a week');
});

test('project for a mail and lines for following up', () => {
  const ctx = {
    people: [{ emails: ['jane.doe@acme.example'], projects: ['Acme Rollout'] }],
    orgs: [{ name: 'Beta Corp', domains: ['beta.example'] }],
    projects: [{ name: 'Acme Rollout', tag: '#project/acme', customer: 'Acme', via: [] }, { name: 'Beta Migration', tag: '#project/beta', customer: 'Beta Corp', via: [] }],
  };
  assert.equal(I.suggestProject('Jane.Doe@acme.example', ctx), '#project/acme', 'by the person note');
  assert.equal(I.suggestProject('max@mail.beta.example', ctx), '#project/beta', 'by the domain of the organization');
  assert.equal(I.suggestProject('someone@other.example', ctx), '');
  const lines = I.followUpLines([{ nr: 'A4', text: 'Fix the mapping', project: 'Acme', created: '2026-11-20', due: '2026-12-08', overdue: true, link: 'Projects/Acme#^a4' }], '2026-12-11', true);
  assert.match(lines[0], /^- \[\[Projects\/Acme#\^a4\|A4\]\] Fix the mapping · Acme · open for 21 days · overdue since /);
  assert.match(I.followUpLines([{ nr: 'A8', text: 'Document', project: '', created: '', due: '', overdue: false }], '2026-12-11', false)[0], /^A8 Document$/);
});

test('To Do reminders keep their time', () => {
  const p = I.todoReminderPatch('2026-12-12 09:00');
  assert.equal(p.isReminderOn, true);
  assert.equal(p.reminderDateTime.timeZone, 'UTC');
  assert.equal(I.todoReminder({ isReminderOn: true, reminderDateTime: p.reminderDateTime }), '2026-12-12 09:00', 'round trip');
  assert.deepEqual(I.todoReminderPatch(''), { isReminderOn: false, reminderDateTime: null }, 'off: the time goes too, otherwise To Do keeps the reminder');
  assert.equal(I.todoReminder({ isReminderOn: false }), '');
});

test('one owner and contributors (👥)', () => {
  const d = '**A3 Align the tests** 👤 [[Sam Taylor]], [[John Roe]] #project/acme';
  const one = I.setResponsible(d, 'Jane Doe');
  assert.equal(one, '**A3 Align the tests** 👤 [[Jane Doe]] 👥 [[Sam Taylor]], [[John Roe]] #project/acme', 'the former owners contribute');
  assert.deepEqual(I.ownersOf(one), ['Jane Doe']);
  assert.deepEqual(I.helpersOf(one), ['Sam Taylor', 'John Roe']);
  assert.deepEqual(I.helperTokens(one), ['Sam Taylor', 'John Roe']);
  assert.equal(I.coreText(one), '**A3 Align the tests**');
  assert.equal(I.plainTitle(one), 'A3 Align the tests');
  const two = I.setHelpersInDescription(one, I.helperParts(one).concat(['[[Maria Lopez]]']));
  assert.equal(two, '**A3 Align the tests** 👤 [[Jane Doe]] 👥 [[Sam Taylor]], [[John Roe]], [[Maria Lopez]] #project/acme');
  assert.deepEqual(I.helperChanges(one, two), ['👥 + Maria Lopez']);
  assert.equal(I.setHelpersInDescription(two, []), '**A3 Align the tests** 👤 [[Jane Doe]] #project/acme');
  assert.equal(I.setHelpersInDescription('**A1 Mine** #project/acme', ['[[Jane Doe]]']), '**A1 Mine** 👥 [[Jane Doe]] #project/acme', 'mine, with help');
  assert.equal(I.isMine('**A1 Mine** 👥 [[Jane Doe]] #project/acme'), true);
  assert.equal(I.isMine('**A2 Jane** 👤 [[Jane Doe]] 👥 [[Sam Taylor]] #project/acme'), false, 'contributing is not owning');
  assert.match(I.mineFilter(), /👤\[\^#👥\]\*\(/);
  assert.deepEqual(I.ownerTokens('**A2 Jane** 👤 [[Jane Doe]] 👥 [[Sam Taylor]] #project/acme'), ['Jane Doe']);
  const f = { ...I.PL_NO_FILTER, persons: ['John Roe'] };
  assert.equal(I.filterMatches(f, task(two)), true, 'the people filter finds contributors');
});

test('calendar: events of a day and the tabs', () => {
  const m = (s) => stub.moment(s, s.length > 10 ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD');
  const ev = (id, a, b, allDay) => ({ id, start: m(a), end: m(b), allDay: !!allDay });
  const list = [
    ev('meeting', '2026-12-11 09:00', '2026-12-11 10:00'),
    ev('holiday', '2026-12-11', '2026-12-12', true),
    ev('trip', '2026-12-10', '2026-12-13', true),
    ev('late', '2026-12-11 23:30', '2026-12-12 00:30'),
    ev('next', '2026-12-12 08:00', '2026-12-12 09:00'),
  ];
  assert.deepEqual(I.eventsOn(list, '2026-12-11').map((e) => e.id), ['meeting', 'holiday', 'trip', 'late']);
  assert.deepEqual(I.eventsOn(list, '2026-12-12').map((e) => e.id), ['trip', 'late', 'next'], 'an all-day event ends the day before its end');
  assert.deepEqual(I.CAL_ZOOMS, ['day', 'week', 'month', 'agenda']);
  assert.ok(I.PL_VIEWS.includes('calendar') && !I.PL_VIEWS.includes('today') && !I.PL_VIEWS.includes('agenda'), 'today and agenda live in the calendar');
});

test('one owner: the first name is responsible, the others contribute', () => {
  const before = { ...I.C };
  I.C.single = true;
  try {
    const legacy = '**K115 Check the buffers** 👤 [[Juri K]], [[Bert J]] (assumed) #project/acme';
    assert.deepEqual(I.responsibleOf(legacy), ['Juri K']);
    assert.deepEqual(I.contributorsOf(legacy), ['Bert J (assumed)']);
    assert.equal(I.normalizeOwners(legacy), '**K115 Check the buffers** 👤 [[Juri K]] 👥 [[Bert J]] (assumed) #project/acme');
    assert.equal(I.isMine('**A1 X** 👤 [[Jane Doe]], [[Sam Taylor]] #project/acme'), false, 'contributing to a task of Jane');
    assert.equal(I.isMine('**A1 X** 👤 [[Sam Taylor]], [[Jane Doe]] #project/acme'), true);
    assert.match(I.mineFilter(), /👤\\s\*\(/, 'the query looks at the first name only');
    const mixed = '**A2 Y** 👤 [[Jane Doe]], [[John Roe]] 👥 [[Maria Lopez]] #project/acme';
    assert.deepEqual(I.contributorsOf(mixed), ['John Roe', 'Maria Lopez']);
    assert.equal(I.normalizeOwners(mixed), '**A2 Y** 👤 [[Jane Doe]] 👥 [[John Roe]], [[Maria Lopez]] #project/acme');
  } finally {
    Object.assign(I.C, before);
  }
});

test('history lines carry who made the change', () => {
  assert.equal(I.C.author, 'Sam', 'the first name of your person note');
  assert.equal(I.noteText('update here', '', '11.12.2026 16:02'), '11.12.2026 16:02 Sam: update here', 'a comment');
  assert.equal(I.noteText('Priority normal → low', '✏️ Vault', '11.12.2026 16:01'), '11.12.2026 16:01 ✏️ Vault (Sam): Priority normal → low');
  assert.equal(I.noteText('Status Todo → Done', '📊 Excel', '11.12.2026 15:30', 'Thomas Miller'), '11.12.2026 15:30 📊 Excel (Thomas Miller): Status Todo → Done');
  assert.equal(I.noteText('Status Todo → Done', '📊 Excel', '11.12.2026 15:30', ''), '11.12.2026 15:30 📊 Excel: Status Todo → Done', 'unknown editor: no name');
  const before = I.C.historyAuthor;
  I.C.historyAuthor = false;
  assert.equal(I.noteText('update here', '', '11.12.2026 16:02'), '11.12.2026 16:02: update here', 'switched off: as before');
  I.C.historyAuthor = before;
});

test('title of a task: only the title changes', () => {
  const d = '**V1 Book the rooms for 20.10.** *(by Friday)* 👤 [[Jane Doe]] 👥 [[John Roe]] #project/acme';
  const p = I.titleParts(d);
  assert.equal(p.number, 'V1');
  assert.equal(p.title, 'Book the rooms for 20.10.');
  assert.equal(p.head + p.title + p.tail, d);
  assert.equal(I.setTitle(d, '  Book all rooms '), '**V1 Book all rooms** *(by Friday)* 👤 [[Jane Doe]] 👥 [[John Roe]] #project/acme');
  assert.equal(I.setTitle(d, 'No **bold** inside'), '**V1 No bold inside** *(by Friday)* 👤 [[Jane Doe]] 👥 [[John Roe]] #project/acme');
  const plain = 'Call the bank 👤 [[Jane Doe]] #project/acme';
  assert.equal(I.titleParts(plain).title, 'Call the bank');
  assert.equal(I.setTitle(plain, 'Call the insurance'), 'Call the insurance 👤 [[Jane Doe]] #project/acme');
  assert.equal(I.setTitle('', 'New task'), 'New task');
});


test('granted Microsoft permissions and the parts of a card', () => {
  const g = I.parseScopes('https://graph.microsoft.com/Tasks.ReadWrite https://graph.microsoft.com/User.Read Calendars.ReadWrite  openid profile');
  assert.ok(g.has('tasks.readwrite'), 'address of Graph removed, lower case');
  assert.ok(g.has('calendars.readwrite'), 'permission without address');
  assert.ok(g.has('user.read'));
  assert.ok(!g.has('mail.readwrite'), 'not granted');
  assert.equal(I.parseScopes('').size, 0, 'empty answer');
  assert.equal(I.parseScopes(undefined).size, 0, 'no answer');
  const keys = I.CARD_PARTS.map(([k]) => k);
  assert.equal(new Set(keys).size, keys.length, 'each part once');
  for (const k of ['deadline', 'owners', 'helpers', 'prio', 'due', 'source', 'history']) assert.ok(keys.includes(k), k);
  assert.deepEqual(I.DEFAULT_SETTINGS.partHidden, {}, 'all parts shown by default');
  assert.deepEqual(I.DEFAULT_SETTINGS.partColors, {}, 'colors of the theme by default');
});

test('tabs of the view and the settings file', () => {
  assert.deepEqual(I.shownTabs({}), ['list', 'calendar', 'timeline', 'kanban', 'matrix', 'projects', 'people', 'heatmap', 'time'], 'all tabs by default');
  assert.deepEqual(I.shownTabs({ tabHidden: { kanban: true, time: true } }), ['list', 'calendar', 'timeline', 'matrix', 'projects', 'people', 'heatmap']);
  const all = Object.fromEntries(['list', 'calendar', 'timeline', 'kanban', 'matrix', 'projects', 'people', 'heatmap', 'time'].map((v) => [v, true]));
  assert.equal(I.shownTabs({ tabHidden: all }).length, 9, 'never no tab at all');
  assert.equal(I.settingsText({}), '', 'an empty object is never written');
  assert.equal(I.settingsText(null), '');
  assert.equal(I.settingsText([1, 2, 3, 4, 5, 6]), '', 'no list');
  const text = I.settingsText(I.DEFAULT_SETTINGS);
  assert.ok(text.length > 500, 'the defaults are written');
  assert.deepEqual(JSON.parse(text), JSON.parse(JSON.stringify(I.DEFAULT_SETTINGS)));
  assert.deepEqual(I.DEFAULT_SETTINGS.tabHidden, {});
  assert.deepEqual(I.DEFAULT_SETTINGS.tabColors, {});
});

test('order of the tabs and of the buttons in the header', () => {
  assert.deepEqual(I.orderOf(['a', 'b', 'c', 'd'], ['c', 'x', 'a', 'c']), ['c', 'a', 'b', 'd'], 'named first, unknown and doubles dropped, the rest in their order');
  assert.deepEqual(I.orderOf(['a', 'b'], null), ['a', 'b']);
  const mine = { tabOrder: ['calendar', 'list', 'projects', 'people', 'timeline', 'heatmap', 'matrix', 'kanban'] };
  assert.deepEqual(I.orderedTabs(mine), ['calendar', 'list', 'projects', 'people', 'timeline', 'heatmap', 'matrix', 'kanban', 'time'], 'a tab not named stays, at the end');
  assert.deepEqual(I.shownTabs({ ...mine, tabHidden: { list: true } }).slice(0, 3), ['calendar', 'projects', 'people']);
  assert.equal(I.orderedHead({}).join(','), I.HEAD_KEYS.join(','), 'header buttons in their usual order by default');
  assert.deepEqual(I.orderedHead({ headOrder: ['settings', 'new'] }).slice(0, 3), ['settings', 'new', 'number']);
  assert.ok(I.HEAD_KEYS.includes('todo') && I.HEAD_KEYS.includes('settings'), 'To Do and Settings are orderable too');
});

test('text from other people cannot become code, links or tags in a note', () => {
  const bad = 'ok `$=require("child_process").exec("x")` <%* tR %> ![[Secret]] #p/other %%hide%% ^v12';
  const e = I.extText(bad);
  assert.ok(!e.includes('`$=') && !/(^|[^\\])`/.test(e), 'no backtick that could open inline code');
  assert.ok(!e.includes('<%'), 'no Templater tag');
  assert.ok(!/(^|[^\\])\[\[/.test(e), 'no wikilink or embed');
  assert.ok(!/(^|[^\\])#p\//.test(e), 'no project tag');
  assert.equal(I.extText('line one\nline two\r\n```dataviewjs'), 'line one line two \\`\\`\\`dataviewjs', 'one line, code fence escaped');
  assert.equal(I.plainExt(I.extText('Prüfen #5 [A] 50%')), 'Prüfen #5 [A] 50%', 'plain again for Excel and Lists');
  assert.equal(I.safeName('Eve\n```dataviewjs\nrequire()```'), 'Eve dataviewjs require', 'a name stays a name');
  assert.equal(I.safeLink('https://dev.azure.com/a/b/_workitems/edit/1'), 'https://dev.azure.com/a/b/_workitems/edit/1');
  assert.equal(I.safeLink('obsidian://new?file=CLAUDE&overwrite=true'), '', 'no obsidian:// from outside');
  assert.equal(I.safeLink('javascript:alert(1)'), '');
  assert.equal(I.safeLink('file:///Applications/Calculator.app'), '');
  assert.equal(I.autoLabel('https://evil.example/x/_workitems/edit/1'), 'evil.example', 'a link elsewhere cannot pose as a work item');
  assert.equal(I.autoLabel('https://dev.azure.com/acme/x/_workitems/edit/4711'), 'DevOps 4711');
  assert.ok(I.tagsBalanced('<c r="A1"><v>1</v></c><c r="B1"/>', 'c'), 'normal cells');
  assert.ok(!I.tagsBalanced('<c r="A1"><v>1</v>' + '<c r="B1">x'.repeat(50), 'c'), 'unclosed cells are refused');
});

test('one or more: notices count in the right form', () => {
  assert.equal(I.tCount('bulk.done', 1), '1 task changed.');
  assert.equal(I.tCount('bulk.done', 3), '3 tasks changed.');
  assert.equal(I.tCount('excel.applied', 1), '1 change taken over from Excel.');
  assert.equal(I.tCount('li.sentPart', 1), '1 item updated');
  assert.equal(I.tCount('li.sentPart', 2), '2 items updated');
});
