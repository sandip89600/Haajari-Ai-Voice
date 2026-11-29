/**
 * Pure business rules for Haajari Voice AI.
 * Shared between client (local demo mode) and server (API mode).
 */

export const ATTENDANCE_STATUSES = ['present', 'absent', 'half_day', 'overtime'];
export const PAYMENT_TYPES = ['advance', 'wage_payment'];

export const STATUS_TO_CODE = {
  present: 'P',
  absent: 'A',
  half_day: 'HF',
  overtime: 'OT',
};

export const CODE_TO_STATUS = {
  P: 'present',
  A: 'absent',
  HF: 'half_day',
  OT: 'overtime',
};

export function normalizeAttendanceStatus(input) {
  if (!input) return null;
  const trimmed = String(input).trim();
  if (CODE_TO_STATUS[trimmed.toUpperCase()]) {
    return CODE_TO_STATUS[trimmed.toUpperCase()];
  }
  const lower = trimmed.toLowerCase();
  if (ATTENDANCE_STATUSES.includes(lower)) return lower;
  return null;
}

/**
 * Returns YYYY-MM-DD in Asia/Kolkata timezone.
 * @param {Date|string|number} [input]
 * @returns {string}
 */
export function getBusinessDateIST(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

/**
 * Shift a YYYY-MM-DD business date by delta days.
 * @param {string} dateStr
 * @param {number} deltaDays
 * @returns {string}
 */
export function shiftBusinessDate(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return utc.toISOString().slice(0, 10);
}

/**
 * Format integer paise as Indian Rupee string.
 * @param {number} paise
 * @returns {string}
 */
export function formatINR(paise) {
  const safe = Number.isFinite(paise) ? paise : 0;
  const rupees = safe / 100;
  const hasFraction = Math.abs(safe % 100) !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(rupees);
}

/**
 * Calculate earned wage in integer paise from status and daily rate snapshot.
 * Half-day rounds to nearest paise.
 * @param {string} status
 * @param {number} dailyWagePaise
 * @returns {number}
 */
export function calculateWagePaise(status, dailyWagePaise) {
  const rate = Number.isInteger(dailyWagePaise) && dailyWagePaise >= 0 ? dailyWagePaise : 0;
  if (status === 'present' || status === 'overtime') return rate;
  if (status === 'half_day') return Math.round(rate / 2);
  return 0;
}

/**
 * Compute worker financial and attendance summary over a set of records.
 * Pending balance = earned - advances - wage payments (negative = excess advance).
 */
export function computeWorkerSummary({ attendanceRecords = [], paymentRecords = [] }) {
  let presentDays = 0;
  let halfDays = 0;
  let absentDays = 0;
  let earnedPaise = 0;

  for (const rec of attendanceRecords) {
    if (rec.status === 'present') presentDays += 1;
    else if (rec.status === 'half_day') halfDays += 1;
    else if (rec.status === 'absent') absentDays += 1;
    earnedPaise += calculateWagePaise(rec.status, rec.wageRatePaise);
  }

  let advancePaise = 0;
  let wagePaidPaise = 0;
  for (const pay of paymentRecords) {
    if (pay.type === 'advance') advancePaise += pay.amountPaise;
    else if (pay.type === 'wage_payment') wagePaidPaise += pay.amountPaise;
  }

  const pendingBalancePaise = earnedPaise - advancePaise - wagePaidPaise;

  return {
    presentDays,
    halfDays,
    absentDays,
    earnedPaise,
    advancePaise,
    wagePaidPaise,
    pendingBalancePaise,
  };
}

/**
 * Compute dashboard KPIs for a site and businessDate from real records.
 */
export function computeDashboardMetrics({ workers = [], attendanceRecords = [], paymentRecords = [], date }) {
  const activeWorkers = workers.filter((w) => w.active !== false);
  const totalWorkers = activeWorkers.length;

  const dayAttendance = attendanceRecords.filter((a) => a.businessDate === date);
  const statusByWorker = new Map();
  let todayWagesPaise = 0;

  for (const rec of dayAttendance) {
    statusByWorker.set(rec.workerId, rec.status);
    todayWagesPaise += calculateWagePaise(rec.status, rec.wageRatePaise);
  }

  let presentCount = 0;
  let absentCount = 0;
  let halfDayCount = 0;
  for (const w of activeWorkers) {
    const st = statusByWorker.get(w.id);
    if (st === 'present') presentCount += 1;
    else if (st === 'absent') absentCount += 1;
    else if (st === 'half_day') halfDayCount += 1;
  }
  const notMarkedCount = Math.max(0, totalWorkers - (presentCount + absentCount + halfDayCount));

  const dayPayments = paymentRecords.filter((p) => p.businessDate === date);
  let todayAdvancesPaise = 0;
  let todayWagePaymentsPaise = 0;
  for (const p of dayPayments) {
    if (p.type === 'advance') todayAdvancesPaise += p.amountPaise;
    else if (p.type === 'wage_payment') todayWagePaymentsPaise += p.amountPaise;
  }

  return {
    totalWorkers,
    presentCount,
    absentCount,
    halfDayCount,
    notMarkedCount,
    loggedWorkersCount: presentCount + halfDayCount,
    todayWagesPaise,
    todayAdvancesPaise,
    todayWagePaymentsPaise,
  };
}

/**
 * Compute overall payment ledger totals for a site.
 */
export function computePaymentsOverview({ attendanceRecords = [], paymentRecords = [] }) {
  let totalWagesPaise = 0;
  for (const rec of attendanceRecords) {
    totalWagesPaise += calculateWagePaise(rec.status, rec.wageRatePaise);
  }
  let totalAdvancesPaise = 0;
  let totalWagePaidPaise = 0;
  for (const pay of paymentRecords) {
    if (pay.type === 'advance') totalAdvancesPaise += pay.amountPaise;
    else if (pay.type === 'wage_payment') totalWagePaidPaise += pay.amountPaise;
  }
  const amountPaidPaise = totalAdvancesPaise + totalWagePaidPaise;
  const pendingPaymentsPaise = totalWagesPaise - amountPaidPaise;

  return {
    totalWagesPaise,
    totalAdvancesPaise,
    totalWagePaidPaise,
    amountPaidPaise,
    pendingPaymentsPaise,
  };
}

/**
 * Returns number of days in a 1-indexed month (1..12), accurately handling leap years.
 */
export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Compute monthly summary totals across workers and attendance records.
 * P = 1 payable day, A = 0, HF = 0.5, OT = 1 (no assumed multiplier or double-counting).
 */
export function computeMonthlyTotals(workers = [], records = []) {
  const byWorker = new Map();
  for (const w of workers) {
    byWorker.set(w.id, { P: 0, A: 0, HF: 0, OT: 0, payableDays: 0 });
  }

  let totalP = 0;
  let totalA = 0;
  let totalHF = 0;
  let totalOT = 0;

  for (const rec of records) {
    const entry = byWorker.get(rec.workerId);
    if (!entry) continue;
    const norm = normalizeAttendanceStatus(rec.status);
    if (norm === 'present') {
      entry.P += 1;
      entry.payableDays += 1;
      totalP += 1;
    } else if (norm === 'absent') {
      entry.A += 1;
      totalA += 1;
    } else if (norm === 'half_day') {
      entry.HF += 1;
      entry.payableDays += 0.5;
      totalHF += 1;
    } else if (norm === 'overtime') {
      entry.OT += 1;
      entry.payableDays += 1;
      totalOT += 1;
    }
  }

  return {
    byWorker,
    totals: {
      totalWorkers: workers.length,
      totalP,
      totalA,
      totalHF,
      totalOT,
    },
  };
}
