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
});

test('Excel: workbook round trip with sheet protection', async () => {
  const S = { todo: 'Todo', progress: 'In Progress', done: 'Done', cancelled: 'Cancelled' };
  const row = (o) => ({ id: 'a1', nr: 'A1', task: 'Offer', owner: 'Jane Doe', owners: ['Jane Doe'], status: 'Todo', statusType: 'TODO', prio: 'high', due: '2026-12-08', deadline: '', link: null, created: '2026-12-01', closed: '', source: 'Acme', latest: '', feedback: '', meeting: '', outlook: '', ...o });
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
  assert.deepEqual(head.slice(0, 10), ['No.', 'Task', 'Owner', 'Status', 'Priority', 'Due', 'Deadline (text)', 'Link', 'Meeting', 'Outlook']);
  assert.equal(tasks.rows.get(5).get(1).v, 'Offer');
  assert.equal(tasks.rows.get(6).get(3).v, 'Done');
  const xml = new TextDecoder().decode(files.get('xl/worksheets/sheet2.xml'));
  assert.match(xml, /<sheetProtection sheet="1"[^>]*autoFilter="0"/);
  assert.match(xml, /<col min="2" max="2"[^>]*style="25"/, 'the column Task is open for new rows');
  assert.doesNotMatch(xml, /dxfId="0"/, 'done rows are not struck through');
  const styles = new TextDecoder().decode(files.get('xl/styles.xml'));
  assert.match(styles, /<protection locked="0"\/>/);
  assert.equal(wb.sheets.get('_tcc').hidden, 'veryHidden');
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
