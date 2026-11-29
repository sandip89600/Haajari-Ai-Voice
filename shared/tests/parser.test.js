import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCommand,
  parseConfirmOrCancel,
  createSeedData,
  calculateWagePaise,
  computeWorkerSummary,
  computeDashboardMetrics,
  formatINR,
} from '../src/index.js';

const seed = createSeedData('2026-11-28');
const siteWorkers = seed.workers;

test('parses Hindi combined attendance + advance for unique worker (via selectedWorkerId)', () => {
  const res = parseCommand({
    transcript: 'आज रमेश की हाजिरी लगाओ और 500 रुपये एडवांस दर्ज करो',
    locale: 'hi-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
    today: '2026-11-28',
    selectedWorkerId: 'HM-W-001',
  });
  assert.equal(res.status, 'preview');
  assert.equal(res.worker.id, 'HM-W-001');
  assert.equal(res.command.actions.length, 2);
  assert.deepEqual(res.command.actions[0], { type: 'attendance', status: 'present' });
  assert.deepEqual(res.command.actions[1], { type: 'advance', amountPaise: 50000 });
});

test('triggers duplicate worker disambiguation for ambiguous Ramesh', () => {
  const res = parseCommand({
    transcript: 'आज रमेश की हाजिरी लगाओ',
    locale: 'hi-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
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
    siteId: 'site-skh',
    workers: siteWorkers,
    today: '2026-11-28',
  });
  assert.equal(res.status, 'preview');
  assert.equal(res.worker.id, 'HM-W-002');
  assert.deepEqual(res.command.actions, [{ type: 'attendance', status: 'present' }]);
});

test('parses English absent command for Amit', () => {
  const res = parseCommand({
    transcript: 'Mark Amit absent today',
    locale: 'en-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
    today: '2026-11-28',
  });
  assert.equal(res.status, 'preview');
  assert.equal(res.worker.id, 'HM-W-003');
  assert.deepEqual(res.command.actions, [{ type: 'attendance', status: 'absent' }]);
});

test('parses Hinglish half day command for Manoj', () => {
  const res = parseCommand({
    transcript: 'Manoj ka half day lagao',
    locale: 'hi-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
    today: '2026-11-28',
  });
  assert.equal(res.status, 'preview');
  assert.equal(res.worker.id, 'HM-W-004');
  assert.deepEqual(res.command.actions, [{ type: 'attendance', status: 'half_day' }]);
});

test('parses Devanagari digits and number words', () => {
  const res1 = parseCommand({
    transcript: 'सुरेश को ५०० रुपये एडवांस दर्ज करो',
    locale: 'hi-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
    today: '2026-11-28',
  });
  assert.equal(res1.status, 'preview');
  assert.deepEqual(res1.command.actions, [{ type: 'advance', amountPaise: 50000 }]);

  const res2 = parseCommand({
    transcript: 'Suresh ko five hundred rupees advance add karo',
    locale: 'en-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
    today: '2026-11-28',
  });
  assert.equal(res2.status, 'preview');
  assert.deepEqual(res2.command.actions, [{ type: 'advance', amountPaise: 50000 }]);
});

test('rejects unknown worker and missing/negative amounts without preview', () => {
  const unknown = parseCommand({
    transcript: 'Mark UnknownPerson present today',
    locale: 'en-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
  });
  assert.equal(unknown.status, 'clarification');
  assert.equal(unknown.clarificationType, 'unknown_worker');

  const neg = parseCommand({
    transcript: 'Suresh ka -500 rupees advance add karo',
    locale: 'en-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
  });
  assert.equal(neg.status, 'clarification');
  assert.equal(neg.clarificationType, 'missing_amount');
});

test('parses read-only queries without write actions', () => {
  const q1 = parseCommand({
    transcript: 'आज कितने मजदूर उपस्थित हैं?',
    locale: 'hi-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
    today: '2026-11-28',
  });
  assert.equal(q1.status, 'query');
  assert.equal(q1.queryType, 'attendance_summary');

  const q2 = parseCommand({
    transcript: "Show Suresh's advance history",
    locale: 'en-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
    today: '2026-11-28',
  });
  assert.equal(q2.status, 'query');
  assert.equal(q2.queryType, 'worker_records');
  assert.equal(q2.workerId, 'HM-W-002');
});

test('enforces site isolation when resolving workers', () => {
  const res = parseCommand({
    transcript: 'Mark Vikram present today',
    locale: 'en-IN',
    siteId: 'site-skh',
    workers: siteWorkers,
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

  const skhWorkers = seed.workers.filter((w) => w.siteId === 'site-skh');
  const skhAtt = seed.attendance.filter((a) => a.siteId === 'site-skh');
  const skhPay = seed.payments.filter((p) => p.siteId === 'site-skh');
  const metrics = computeDashboardMetrics({
    workers: skhWorkers,
    attendanceRecords: skhAtt,
    paymentRecords: skhPay,
    date: '2026-11-28',
  });
  assert.equal(metrics.totalWorkers, 6);
  assert.equal(metrics.presentCount, 2);
  assert.equal(metrics.halfDayCount, 1);
  assert.equal(metrics.absentCount, 1);
  assert.equal(metrics.notMarkedCount, 2);
  assert.equal(metrics.todayWagesPaise, 70000 + 85000 + 45000); // 200000 = ₹2,000
  assert.equal(metrics.todayAdvancesPaise, 100000); // ₹1,000
  assert.equal(formatINR(200000), '₹2,000');
});
