import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  Calendar,
  Loader2,
  X,
} from 'lucide-react';
import {
  STATUS_TO_CODE,
  computeMonthlyTotals,
  getBusinessDateIST,
  getDaysInMonth,
} from '@haajari/shared';
import { useApp } from '../context/AppContext.jsx';
import { dataService } from '../services/dataService.js';
import { AppShell } from '../components/AppShell.jsx';
import {
  exportMonthlyCSV,
  exportMonthlyExcel,
  exportMonthlyPDF,
} from '../utils/exportAttendance.js';

const STATUS_OPTIONS = [
  { code: 'P', status: 'present', label: 'Present', color: '#22C55E' },
  { code: 'A', status: 'absent', label: 'Absent', color: '#EF4444' },
  { code: 'HF', status: 'half_day', label: 'Half Day', color: '#F97316' },
  { code: 'OT', status: 'overtime', label: 'Overtime', color: '#3B82F6' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getCellStyle(status) {
  switch (status) {
    case 'present':
      return { backgroundColor: '#22C55E', color: '#052E16' };
    case 'absent':
      return { backgroundColor: '#EF4444', color: '#FFFFFF' };
    case 'half_day':
      return { backgroundColor: '#F97316', color: '#FFFFFF' };
    case 'overtime':
      return { backgroundColor: '#3B82F6', color: '#FFFFFF' };
    default:
      return null;
  }
}

export function MonthlyRegisterPage() {
  const { user, company, sites, siteId, setSiteId, activeSite, showToast, triggerRefresh } = useApp();
  const canMark = user?.role === 'contractor' || user?.permissions?.canMarkAttendance;

  const todayIST = useMemo(() => getBusinessDateIST(), []);
  const [todayY, todayM] = useMemo(() => todayIST.split('-').map(Number), [todayIST]);

  const [year, setYear] = useState(todayY);
  const [month, setMonth] = useState(todayM);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [workers, setWorkers] = useState([]);
  const [records, setRecords] = useState([]);
  const [savingCount, setSavingCount] = useState(0);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  // Active cell for popover / bottom sheet
  const [activeCell, setActiveCell] = useState(null); // { workerId, workerName, dateStr, day, anchorRect }
  const cellRefs = useRef(new Map());

  const fetchMonthly = useCallback(async () => {
    setLoading(true);
    try {
      const res = await dataService.getMonthlyAttendance({ siteId, year, month });
      setWorkers(res.workers || []);
      setRecords(res.records || []);
    } catch (err) {
      showToast(err.message || 'Failed to load monthly register', 'error');
      setWorkers([]);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [siteId, year, month, showToast]);

  useEffect(() => {
    fetchMonthly();
  }, [fetchMonthly]);

  const daysInMonth = useMemo(() => getDaysInMonth(year, month), [year, month]);
  const days = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth]
  );

  const dayMeta = useMemo(() => {
    const mm = String(month).padStart(2, '0');
    return days.map((d) => {
      const dd = String(d).padStart(2, '0');
      const dateStr = `${year}-${mm}-${dd}`;
      const weekdayIdx = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
      return {
        day: d,
        dateStr,
        weekday: WEEKDAYS[weekdayIdx],
        isSunday: weekdayIdx === 0,
        isToday: dateStr === todayIST,
        isFuture: dateStr > todayIST,
      };
    });
  }, [days, year, month, todayIST]);

  const filteredWorkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return workers;
    return workers.filter(
      (w) => w.name.toLowerCase().includes(q) || w.id.toLowerCase().includes(q)
    );
  }, [workers, search]);

  const cellMap = useMemo(() => {
    const map = new Map();
    for (const r of records) {
      map.set(`${r.workerId}:${r.businessDate}`, r.status);
    }
    return map;
  }, [records]);

  const { byWorker, totals } = useMemo(
    () => computeMonthlyTotals(workers, records),
    [workers, records]
  );

  const handlePrevMonth = () => {
    setActiveCell(null);
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setActiveCell(null);
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setActiveCell(null);
    setYear(todayY);
    setMonth(todayM);
  };

  const handleSelectStatus = async (workerId, dateStr, newStatus) => {
    if (!canMark || !siteId) return;
    if (dateStr > todayIST) {
      showToast('Cannot mark attendance for future dates.', 'error');
      return;
    }

    const prevRecords = records;
    const key = `${workerId}:${dateStr}`;
    const existingIdx = records.findIndex(
      (r) => r.workerId === workerId && r.businessDate === dateStr
    );

    // Optimistic update
    const nextRecords = [...records];
    if (existingIdx >= 0) {
      nextRecords[existingIdx] = { ...nextRecords[existingIdx], status: newStatus };
    } else {
      nextRecords.push({
        id: `temp-${key}`,
        siteId,
        workerId,
        businessDate: dateStr,
        status: newStatus,
      });
    }
    setRecords(nextRecords);
    setActiveCell(null);
    setSavingCount((c) => c + 1);

    try {
      const saved = await dataService.upsertAttendanceCell({
        siteId,
        workerId,
        businessDate: dateStr,
        status: newStatus,
      });
      setRecords((curr) =>
        curr.map((r) =>
          r.workerId === workerId && r.businessDate === dateStr ? saved : r
        )
      );
      triggerRefresh();
    } catch (err) {
      // Rollback on failure
      setRecords(prevRecords);
      showToast(err.message || 'Failed to save attendance', 'error');
    } finally {
      setSavingCount((c) => Math.max(0, c - 1));
    }
  };

  const handleCellKeyDown = (e, wIdx, dIdx, worker, meta) => {
    const moveFocus = (nextW, nextD) => {
      if (nextW < 0 || nextW >= filteredWorkers.length) return;
      if (nextD < 0 || nextD >= dayMeta.length) return;
      const target = cellRefs.current.get(
        `${filteredWorkers[nextW].id}:${dayMeta[nextD].dateStr}`
      );
      if (target) target.focus();
    };

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      moveFocus(wIdx, dIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveFocus(wIdx, dIdx - 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveFocus(wIdx + 1, dIdx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveFocus(wIdx - 1, dIdx);
    } else if (e.key === 'Escape') {
      setActiveCell(null);
    } else if (!meta.isFuture && canMark) {
      const k = e.key.toLowerCase();
      if (k === 'p') {
        e.preventDefault();
        handleSelectStatus(worker.id, meta.dateStr, 'present');
      } else if (k === 'a') {
        e.preventDefault();
        handleSelectStatus(worker.id, meta.dateStr, 'absent');
      } else if (k === 'h') {
        e.preventDefault();
        handleSelectStatus(worker.id, meta.dateStr, 'half_day');
      } else if (k === 'o') {
        e.preventDefault();
        handleSelectStatus(worker.id, meta.dateStr, 'overtime');
      }
    }
  };

  const monthLabel = `${MONTH_NAMES[month - 1]} ${year}`;
  const exportPayload = {
    companyName: company?.name || user?.companyName || 'Company',
    siteName: activeSite?.name || 'All Sites',
    monthLabel,
    year,
    month,
    days,
    workers: filteredWorkers,
    cellMap,
    byWorker,
  };

  return (
    <AppShell>
      {/* Page Header & Toolbar */}
      <div className="flex flex-col gap-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-md">
          <div className="flex items-center gap-sm flex-wrap">
            <h1 className="font-headline text-headline-lg text-on-background">
              Monthly Haajari Register
            </h1>
            {savingCount > 0 && (
              <span className="inline-flex items-center gap-xs px-compact py-xs rounded-full bg-accent-tint text-on-accent-tint font-label text-label-md">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            <Link
              to="/attendance"
              className="min-h-[40px] px-md rounded-md border border-border-strong bg-surface text-on-surface font-label text-label-md inline-flex items-center hover:bg-surface-subtle"
            >
              Daily Sheet
            </Link>

            {/* Export Menu */}
            <div className="relative">
              <button
                type="button"
                disabled={filteredWorkers.length === 0}
                onClick={() => setExportMenuOpen((v) => !v)}
                className="min-h-[40px] px-md rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center gap-xs disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>Export</span>
              </button>
              {exportMenuOpen && (
                <div className="absolute right-0 mt-xs w-40 bg-surface border border-border rounded-md shadow-lg z-40 py-xs">
                  <button
                    type="button"
                    onClick={() => {
                      exportMonthlyExcel(exportPayload);
                      setExportMenuOpen(false);
                    }}
                    className="w-full text-left px-md py-sm font-label text-label-md hover:bg-surface-subtle"
                  >
                    Excel (.xls)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportMonthlyCSV(exportPayload);
                      setExportMenuOpen(false);
                    }}
                    className="w-full text-left px-md py-sm font-label text-label-md hover:bg-surface-subtle"
                  >
                    CSV (.csv)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportMonthlyPDF(exportPayload);
                      setExportMenuOpen(false);
                    }}
                    className="w-full text-left px-md py-sm font-label text-label-md hover:bg-surface-subtle"
                  >
                    PDF (Print)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Filter & Month Controls */}
        <div className="bg-[#0F172A] text-white rounded-lg p-md flex flex-col lg:flex-row lg:items-center justify-between gap-md border border-slate-800">
          <div className="flex flex-wrap items-center gap-sm">
            {sites.length > 0 && (
              <select
                aria-label="Select site for register"
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
                className="min-h-[40px] px-compact rounded-md bg-slate-800 border border-slate-700 text-white font-label text-label-md"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            {/* Month / Year Navigation */}
            <div className="inline-flex items-center bg-slate-800 border border-slate-700 rounded-md">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="w-10 h-10 flex items-center justify-center hover:bg-slate-700 rounded-l-md"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-xs px-sm">
                <Calendar className="w-4 h-4 text-[#F59E0B]" />
                <select
                  aria-label="Select month"
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="bg-transparent font-label text-label-md text-white focus:outline-none cursor-pointer"
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx + 1} className="bg-slate-900">
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Select year"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="bg-transparent font-label text-label-md text-white focus:outline-none cursor-pointer tabular-nums"
                >
                  {Array.from({ length: 7 }, (_, i) => todayY - 3 + i).map((y) => (
                    <option key={y} value={y} className="bg-slate-900">
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="w-10 h-10 flex items-center justify-center hover:bg-slate-700 rounded-r-md"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleJumpToday}
              className="min-h-[40px] px-md rounded-md bg-[#F59E0B] text-[#0F172A] font-label text-label-md hover:brightness-95"
            >
              Today
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-sm">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search worker name or ID..."
                className="w-full sm:w-56 min-h-[40px] pl-9 pr-3 rounded-md bg-slate-800 border border-slate-700 text-white placeholder:text-slate-400 font-body text-body-md"
              />
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-xs">
              {STATUS_OPTIONS.map((opt) => (
                <span
                  key={opt.code}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-slate-800 border border-slate-700 font-label text-label-md"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: opt.color }}
                  />
                  <span>
                    {opt.code} {opt.label}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-sm">
        <div className="bg-[#0F172A] text-white border border-slate-800 rounded-lg p-md">
          <span className="font-label text-label-md text-slate-400">Total Workers</span>
          <p className="font-kpi text-kpi-lg-mobile tabular-nums mt-xs">{totals.totalWorkers}</p>
        </div>
        <div className="bg-[#0F172A] text-white border border-slate-800 rounded-lg p-md">
          <span className="font-label text-label-md text-[#22C55E]">Total Present (P)</span>
          <p className="font-kpi text-kpi-lg-mobile tabular-nums mt-xs text-[#22C55E]">
            {totals.totalP}
          </p>
        </div>
        <div className="bg-[#0F172A] text-white border border-slate-800 rounded-lg p-md">
          <span className="font-label text-label-md text-[#EF4444]">Total Absent (A)</span>
          <p className="font-kpi text-kpi-lg-mobile tabular-nums mt-xs text-[#EF4444]">
            {totals.totalA}
          </p>
        </div>
        <div className="bg-[#0F172A] text-white border border-slate-800 rounded-lg p-md">
          <span className="font-label text-label-md text-[#F97316]">Total Half Days (HF)</span>
          <p className="font-kpi text-kpi-lg-mobile tabular-nums mt-xs text-[#F97316]">
            {totals.totalHF}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 bg-[#0F172A] text-white border border-slate-800 rounded-lg p-md">
          <span className="font-label text-label-md text-[#3B82F6]">Total Overtime (OT)</span>
          <p className="font-kpi text-kpi-lg-mobile tabular-nums mt-xs text-[#3B82F6]">
            {totals.totalOT}
          </p>
        </div>
      </div>

      {/* Empty States or Calendar Grid */}
      {loading ? (
        <div className="bg-[#0F172A] border border-slate-800 rounded-lg p-xl flex items-center justify-center gap-sm text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-[#F59E0B]" />
          <span className="font-body text-body-md">Loading monthly register...</span>
        </div>
      ) : !siteId ? (
        <div className="bg-[#0F172A] text-slate-200 border border-slate-800 rounded-lg p-xl text-center flex flex-col items-center gap-sm">
          <p className="font-headline text-headline-md">
            No construction sites yet. Create your first site.
          </p>
          {user?.role === 'contractor' && (
            <Link
              to="/team"
              className="min-h-[44px] px-lg rounded-md bg-[#F59E0B] text-[#0F172A] font-label text-label-lg inline-flex items-center"
            >
              Create Site
            </Link>
          )}
        </div>
      ) : filteredWorkers.length === 0 ? (
        <div className="bg-[#0F172A] text-slate-200 border border-slate-800 rounded-lg p-xl text-center flex flex-col items-center gap-sm">
          <p className="font-headline text-headline-md">No workers added yet.</p>
          <Link
            to="/workers"
            className="min-h-[44px] px-lg rounded-md bg-[#F59E0B] text-[#0F172A] font-label text-label-lg inline-flex items-center"
          >
            Go to Workers
          </Link>
        </div>
      ) : (
        <div className="bg-[#0F172A] text-slate-100 border border-slate-800 rounded-lg overflow-hidden shadow-sm">
          <div className="overflow-auto max-h-[65vh]">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950 text-slate-200">
                  <th className="sticky left-0 top-0 z-30 bg-slate-950 border-b border-r border-slate-800 px-3 py-2 text-left min-w-[150px] font-label">
                    Worker Name
                  </th>
                  <th className="sticky left-[150px] top-0 z-30 bg-slate-950 border-b border-r border-slate-800 px-2 py-2 text-left min-w-[92px] font-label">
                    Worker ID
                  </th>
                  {dayMeta.map((m) => (
                    <th
                      key={m.dateStr}
                      className={`sticky top-0 z-20 border-b border-r border-slate-800 px-1 py-1.5 text-center min-w-[38px] ${
                        m.isToday
                          ? 'bg-[#F59E0B]/20 text-[#F59E0B] ring-1 ring-inset ring-[#F59E0B]'
                          : m.isSunday
                          ? 'bg-slate-900 text-amber-300/80'
                          : 'bg-slate-950 text-slate-200'
                      }`}
                    >
                      <div className="font-bold tabular-nums">{m.day}</div>
                      <div className="text-[10px] font-normal opacity-80">{m.weekday}</div>
                    </th>
                  ))}
                  <th className="sticky top-0 z-20 bg-slate-950 border-b border-r border-slate-800 px-2 py-2 text-center min-w-[36px] text-[#22C55E]">
                    P
                  </th>
                  <th className="sticky top-0 z-20 bg-slate-950 border-b border-r border-slate-800 px-2 py-2 text-center min-w-[36px] text-[#EF4444]">
                    A
                  </th>
                  <th className="sticky top-0 z-20 bg-slate-950 border-b border-r border-slate-800 px-2 py-2 text-center min-w-[36px] text-[#F97316]">
                    HF
                  </th>
                  <th className="sticky top-0 z-20 bg-slate-950 border-b border-r border-slate-800 px-2 py-2 text-center min-w-[36px] text-[#3B82F6]">
                    OT
                  </th>
                  <th className="sticky top-0 z-20 bg-slate-950 border-b border-slate-800 px-2 py-2 text-center min-w-[64px] text-white">
                    Payable
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredWorkers.map((w, wIdx) => {
                  const stats = byWorker.get(w.id) || { P: 0, A: 0, HF: 0, OT: 0, payableDays: 0 };
                  return (
                    <tr key={w.id} className="hover:bg-slate-800/40">
                      <td className="sticky left-0 z-10 bg-[#0F172A] border-b border-r border-slate-800 px-3 py-2 font-medium text-white truncate max-w-[150px]">
                        {w.name}
                      </td>
                      <td className="sticky left-[150px] z-10 bg-[#0F172A] border-b border-r border-slate-800 px-2 py-2 text-slate-400 tabular-nums">
                        {w.id}
                      </td>
                      {dayMeta.map((m, dIdx) => {
                        const status = cellMap.get(`${w.id}:${m.dateStr}`) || null;
                        const code = status ? STATUS_TO_CODE[status] : '';
                        const style = getCellStyle(status);

                        return (
                          <td
                            key={m.dateStr}
                            className={`border-b border-r border-slate-800 p-0.5 text-center ${
                              m.isSunday ? 'bg-slate-900/70' : ''
                            }`}
                          >
                            <button
                              ref={(el) => {
                                const k = `${w.id}:${m.dateStr}`;
                                if (el) cellRefs.current.set(k, el);
                                else cellRefs.current.delete(k);
                              }}
                              type="button"
                              disabled={m.isFuture || !canMark}
                              title={
                                m.isFuture
                                  ? 'Future dates cannot be marked'
                                  : !canMark
                                  ? 'View only'
                                  : `${w.name} · ${m.dateStr}`
                              }
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setActiveCell({
                                  workerId: w.id,
                                  workerName: w.name,
                                  dateStr: m.dateStr,
                                  day: m.day,
                                  rect,
                                });
                              }}
                              onKeyDown={(e) => handleCellKeyDown(e, wIdx, dIdx, w, m)}
                              style={style || undefined}
                              className={`w-8 h-8 rounded font-bold text-[11px] flex items-center justify-center mx-auto transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                                style
                                  ? ''
                                  : m.isFuture
                                  ? 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                                  : 'bg-slate-800/80 text-slate-400 hover:bg-slate-700'
                              }`}
                            >
                              {code}
                            </button>
                          </td>
                        );
                      })}
                      <td className="border-b border-r border-slate-800 px-2 py-2 text-center font-bold tabular-nums text-[#22C55E]">
                        {stats.P}
                      </td>
                      <td className="border-b border-r border-slate-800 px-2 py-2 text-center font-bold tabular-nums text-[#EF4444]">
                        {stats.A}
                      </td>
                      <td className="border-b border-r border-slate-800 px-2 py-2 text-center font-bold tabular-nums text-[#F97316]">
                        {stats.HF}
                      </td>
                      <td className="border-b border-r border-slate-800 px-2 py-2 text-center font-bold tabular-nums text-[#3B82F6]">
                        {stats.OT}
                      </td>
                      <td className="border-b border-slate-800 px-2 py-2 text-center font-bold tabular-nums text-white">
                        {stats.payableDays}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-md py-sm bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-sm text-[11px] text-slate-400">
            <span>Tip: Use Arrow keys to navigate cells, and press P, A, H, or O to mark quickly.</span>
            <span>Payable Days = P (1) + HF (0.5) + OT (1)</span>
          </div>
        </div>
      )}

      {/* Desktop Popover + Mobile Bottom Sheet for Cell Selection (ONLY P, A, HF, OT) */}
      {activeCell && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-md"
          onClick={() => setActiveCell(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xs bg-[#0F172A] text-white border border-slate-700 rounded-t-xl sm:rounded-lg p-md shadow-xl flex flex-col gap-sm"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-sm">
              <div>
                <p className="font-label text-label-lg text-white">{activeCell.workerName}</p>
                <p className="font-label text-label-md text-slate-400">{activeCell.dateStr}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCell(null)}
                aria-label="Close selector"
                className="w-8 h-8 rounded-md hover:bg-slate-800 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-sm py-xs">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() =>
                    handleSelectStatus(activeCell.workerId, activeCell.dateStr, opt.status)
                  }
                  className="min-h-[48px] px-md rounded-md font-label text-label-lg flex items-center justify-center gap-xs transition-transform active:scale-95"
                  style={{
                    backgroundColor: opt.color,
                    color: opt.code === 'P' ? '#052E16' : '#FFFFFF',
                  }}
                >
                  <span>{opt.code}</span>
                  <span className="font-normal text-xs">— {opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
