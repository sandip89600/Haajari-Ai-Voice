import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCommand,
  parseConfirmOrCancel,
  calculateWagePaise,
  computeWorkerSummary,
  computeDashboardMetrics,
  computeMonthlyTotals,
  getDaysInMonth,
  normalizeAttendanceStatus,
  formatINR,
} from '../src/index.js';

const testWorkers = [
  {
    id: 'W-1',
    siteId: 'site-a',
    name: 'Ramesh Kumar',
    aliases: ['ramesh kumar', 'ramesh', 'रमेश'],
    profession: 'Mason',
    dailyWagePaise: 70000,
    active: true,
  },
  {
    id: 'W-2',
    siteId: 'site-a',
    name: 'Suresh Patil',
    aliases: ['suresh patil', 'suresh', 'सुरेश'],
    profession: 'Carpenter',
    dailyWagePaise: 85000,
    active: true,
  },
  {
    id: 'W-3',
    siteId: 'site-a',
    name: 'Amit Sharma',
    aliases: ['amit sharma', 'amit', 'अमित'],
    profession: 'Electrician',
    dailyWagePaise: 90000,
    active: true,
  },
  {
    id: 'W-4',
    siteId: 'site-a',
    name: 'Manoj Yadav',
    aliases: ['manoj yadav', 'manoj', 'मनोज'],
    profession: 'Helper',
    dailyWagePaise: 50000,
    active: true,
  },
  {
    id: 'W-5',
    siteId: 'site-a',
    name: 'Ramesh Patil',
    aliases: ['ramesh patil', 'ramesh', 'रमेश'],
    profession: 'Helper',
    dailyWagePaise: 50000,
    active: true,
  },
  {
    id: 'W-6',
    siteId: 'site-b',
    name: 'Vikram Deshmukh',
    aliases: ['vikram'],
    profession: 'Mason',
    dailyWagePaise: 75000,
    active: true,
  },
];

test('parses Hindi combined attendance + advance for unique worker (via selectedWorkerId)', () => {
  const res = parseCommand({
    transcript: 'आज रमेश की हाजिरी लगाओ और 500 रुपये एडवांस दर्ज करो',
    locale: 'hi-IN',
    siteId: 'site-a',
    workers: testWorkers,
    today: '2026-11-28',
    selectedWorkerId: 'W-1',
  });
  assert.equal(res.status, 'preview');
  assert.equal(res.worker.id, 'W-1');
  assert.equal(res.command.actions.length, 2);
  assert.deepEqual(res.command.actions[0], { type: 'attendance', status: 'present' });
  assert.deepEqual(res.command.actions[1], { type: 'advance', amountPaise: 50000 });
});

test('triggers duplicate worker disambiguation for ambiguous Ramesh', () => {
  const res = parseCommand({
    transcript: 'आज रमेश की हाजिरी लगाओ',
    locale: 'hi-IN',
    siteId: 'site-a',
    workers: testWorkers,
    today: '2026-11-28',
  });
  assert.equal(res.status, 'clarification');
  assert.equal(res.clarificationType, 'duplicate_worker');
  assert.equal(res.candidates.length, 2);
});

test('parses Marathi attendance command for Suresh', () => {
  const res = parseCommand({
    transcript: 'आज सुरेशची हजेरी लावा.',
    locale: 'mr-IN',
    siteId: 'site-a',
    workers: testWorkers,
    today: '2026-11-28',
  });
  assert.equal(res.status, 'preview');
  assert.equal(res.worker.id, 'W-2');
  assert.deepEqual(res.command.actions, [{ type: 'attendance', status: 'present' }]);
});

test('parses English absent command for Amit', () => {
  const res = parseCommand({
    transcript: 'Mark Amit absent today',
    locale: 'en-IN',
    siteId: 'site-a',
    workers: testWorkers,
    today: '2026-11-28',
  });
  assert.equal(res.status, 'preview');
  assert.equal(res.worker.id, 'W-3');
  assert.deepEqual(res.command.actions, [{ type: 'attendance', status: 'absent' }]);
});

test('parses Hinglish half day command for Manoj', () => {
  const res = parseCommand({
    transcript: 'Manoj ka half day lagao',
    locale: 'hi-IN',
    siteId: 'site-a',
    workers: testWorkers,
    today: '2026-11-28',
  });
  assert.equal(res.status, 'preview');
  assert.equal(res.worker.id, 'W-4');
  assert.deepEqual(res.command.actions, [{ type: 'attendance', status: 'half_day' }]);
});

test('parses Devanagari digits and number words', () => {
  const res1 = parseCommand({
    transcript: 'सुरेश को ५०० रुपये एडवांस दर्ज करो',
    locale: 'hi-IN',
    siteId: 'site-a',
    workers: testWorkers,
    today: '2026-11-28',
  });
  assert.equal(res1.status, 'preview');
  assert.deepEqual(res1.command.actions, [{ type: 'advance', amountPaise: 50000 }]);

  const res2 = parseCommand({
    transcript: 'Suresh ko five hundred rupees advance add karo',
    locale: 'en-IN',
    siteId: 'site-a',
    workers: testWorkers,
    today: '2026-11-28',
  });
  assert.equal(res2.status, 'preview');
  assert.deepEqual(res2.command.actions, [{ type: 'advance', amountPaise: 50000 }]);
});

test('rejects unknown worker and missing/negative amounts without preview', () => {
  const unknown = parseCommand({
    transcript: 'Mark UnknownPerson present today',
    locale: 'en-IN',
    siteId: 'site-a',
    workers: testWorkers,
  });
  assert.equal(unknown.status, 'clarification');
  assert.equal(unknown.clarificationType, 'unknown_worker');

  const neg = parseCommand({
    transcript: 'Suresh ka -500 rupees advance add karo',
    locale: 'en-IN',
    siteId: 'site-a',
    workers: testWorkers,
  });
  assert.equal(neg.status, 'clarification');
  assert.equal(neg.clarificationType, 'missing_amount');
});

test('parses read-only queries without write actions', () => {
  const q1 = parseCommand({
    transcript: 'आज कितने मजदूर उपस्थित हैं?',
    locale: 'hi-IN',
    siteId: 'site-a',
    workers: testWorkers,
    today: '2026-11-28',
  });
  assert.equal(q1.status, 'query');
  assert.equal(q1.queryType, 'attendance_summary');

  const q2 = parseCommand({
    transcript: "Show Suresh's advance history",
    locale: 'en-IN',
    siteId: 'site-a',
    workers: testWorkers,
    today: '2026-11-28',
  });
  assert.equal(q2.status, 'query');
  assert.equal(q2.queryType, 'worker_records');
  assert.equal(q2.workerId, 'W-2');
});

test('enforces site isolation when resolving workers', () => {
  const res = parseCommand({
    transcript: 'Mark Vikram present today',
    locale: 'en-IN',
    siteId: 'site-a',
    workers: testWorkers,
  });
  assert.equal(res.status, 'clarification');
  assert.equal(res.clarificationType, 'unknown_worker');
});

test('parseConfirmOrCancel recognizes Hindi, Marathi, English', () => {
  assert.equal(parseConfirmOrCancel('confirm'), 'confirm');
  assert.equal(parseConfirmOrCancel('हाँ सेव करो'), 'confirm');
  assert.equal(parseConfirmOrCancel('होय'), 'confirm');
  assert.equal(parseConfirmOrCancel('cancel'), 'cancel');
  assert.equal(parseConfirmOrCancel('रद्द करा'), 'cancel');
  assert.equal(parseConfirmOrCancel('hello world'), null);
});

test('business rules: wage calculation, negative pending balance, and dashboard metrics', () => {
  assert.equal(calculateWagePaise('present', 70000), 70000);
  assert.equal(calculateWagePaise('half_day', 70001), 35001);
  assert.equal(calculateWagePaise('absent', 70000), 0);

  const summary = computeWorkerSummary({
    attendanceRecords: [{ status: 'present', wageRatePaise: 50000 }],
    paymentRecords: [{ type: 'advance', amountPaise: 80000 }],
  });
  assert.equal(summary.earnedPaise, 50000);
  assert.equal(summary.advancePaise, 80000);
  assert.equal(summary.pendingBalancePaise, -30000);

  const siteAWorkers = testWorkers.filter((w) => w.siteId === 'site-a');
  const metrics = computeDashboardMetrics({
    workers: siteAWorkers,
    attendanceRecords: [
      { workerId: 'W-1', businessDate: '2026-11-28', status: 'present', wageRatePaise: 70000 },
      { workerId: 'W-2', businessDate: '2026-11-28', status: 'half_day', wageRatePaise: 85000 },
    ],
    paymentRecords: [{ businessDate: '2026-11-28', type: 'advance', amountPaise: 50000 }],
    date: '2026-11-28',
  });
  assert.equal(metrics.totalWorkers, 5);
  assert.equal(metrics.presentCount, 1);
  assert.equal(metrics.halfDayCount, 1);
  assert.equal(metrics.notMarkedCount, 3);
  assert.equal(metrics.todayWagesPaise, 70000 + 42500);
  assert.equal(metrics.todayAdvancesPaise, 50000);
  assert.equal(formatINR(112500), '₹1,125');
});

test('monthly register helpers: leap years, strict P/A/HF/OT codes, and payable days', () => {
  assert.equal(getDaysInMonth(2024, 2), 29);
  assert.equal(getDaysInMonth(2025, 2), 28);
  assert.equal(getDaysInMonth(2026, 11), 30);

  assert.equal(normalizeAttendanceStatus('P'), 'present');
  assert.equal(normalizeAttendanceStatus('A'), 'absent');
  assert.equal(normalizeAttendanceStatus('HF'), 'half_day');
  assert.equal(normalizeAttendanceStatus('OT'), 'overtime');
  assert.equal(normalizeAttendanceStatus('INVALID'), null);

  const workers = [
    { id: 'W-1', name: 'Ramesh' },
    { id: 'W-2', name: 'Suresh' },
  ];
  const records = [
    { workerId: 'W-1', businessDate: '2026-11-01', status: 'present' },
    { workerId: 'W-1', businessDate: '2026-11-02', status: 'half_day' },
    { workerId: 'W-1', businessDate: '2026-11-03', status: 'overtime' },
    { workerId: 'W-1', businessDate: '2026-11-04', status: 'absent' },
  ];

  const { byWorker, totals } = computeMonthlyTotals(workers, records);
  assert.deepEqual(byWorker.get('W-1'), { P: 1, A: 1, HF: 1, OT: 1, payableDays: 2.5 });
  assert.deepEqual(byWorker.get('W-2'), { P: 0, A: 0, HF: 0, OT: 0, payableDays: 0 });
  assert.deepEqual(totals, { totalWorkers: 2, totalP: 1, totalA: 1, totalHF: 1, totalOT: 1 });
});
