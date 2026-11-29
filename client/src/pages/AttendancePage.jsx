import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Calendar, Mic, Search, X } from 'lucide-react';
import { shiftBusinessDate } from '@haajari/shared';
import { useApp } from '../context/AppContext.jsx';
import { dataService } from '../services/dataService.js';
import { AppShell, formatReadableDate } from '../components/AppShell.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function AttendancePage() {
  const {
    t,
    siteId,
    businessDate,
    setBusinessDate,
    refreshTick,
    setPendingPreview,
    showToast,
  } = useApp();
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingRow, setEditingRow] = useState(null);
  const [newStatus, setNewStatus] = useState('present');

  useEffect(() => {
    if (!siteId) {
      setRecords([]);
      return;
    }
    let active = true;
    dataService
      .getAttendance(siteId, businessDate, 'all')
      .then((res) => {
        if (active) setRecords(res.records || []);
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Failed to load attendance', 'error');
      });
    return () => {
      active = false;
    };
  }, [siteId, businessDate, refreshTick, showToast]);

  const counts = {
    present: records.filter((r) => r.status === 'present').length,
    absent: records.filter((r) => r.status === 'absent').length,
    half_day: records.filter((r) => r.status === 'half_day').length,
    unmarked: records.filter((r) => r.status === 'unmarked').length,
  };

  const filtered = records.filter((r) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.workerName.toLowerCase().includes(q) ||
      r.workerId.toLowerCase().includes(q) ||
      r.profession.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleEditConfirmFlow = async (e) => {
    e.preventDefault();
    if (!editingRow) return;
    try {
      const preview = await dataService.createManualPreview({
        siteId,
        workerId: editingRow.workerId,
        date: businessDate,
        actions: [{ type: 'attendance', status: newStatus }],
      });
      setPendingPreview(preview);
      setEditingRow(null);
      navigate('/confirm');
    } catch (err) {
      showToast(err.message || 'Failed to prepare confirmation', 'error');
    }
  };

  const getInitials = (name = '') =>
    name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <AppShell>
      {/* Header with Date Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <h1 className="font-headline text-headline-lg text-on-background">{t.attendance.title}</h1>
        <div className="flex flex-wrap items-center gap-sm">
          <div className="inline-flex items-center bg-surface border border-border rounded-md">
            <button
              type="button"
              onClick={() => setBusinessDate(shiftBusinessDate(businessDate, -1))}
              aria-label="Previous day"
              className="w-11 h-11 flex items-center justify-center hover:bg-surface-subtle rounded-l-md"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="inline-flex items-center gap-xs px-compact h-11 font-label text-label-lg border-x border-border">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>{formatReadableDate(businessDate)}</span>
            </span>
            <button
              type="button"
              onClick={() => setBusinessDate(shiftBusinessDate(businessDate, 1))}
              aria-label="Next day"
              className="w-11 h-11 flex items-center justify-center hover:bg-surface-subtle rounded-r-md"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <Link
            to="/attendance/monthly"
            className="inline-flex items-center gap-xs min-h-[48px] px-md rounded-md bg-primary text-on-primary font-label text-label-lg hover:brightness-110"
          >
            <Calendar className="w-5 h-5" aria-hidden="true" />
            <span>Monthly Register</span>
          </Link>
          <Link
            to="/voice"
            className="inline-flex items-center gap-xs min-h-[48px] px-md rounded-md bg-accent text-on-accent font-label text-label-lg hover:brightness-95"
          >
            <Mic className="w-5 h-5" aria-hidden="true" />
            <span>{t.attendance.markByVoice}</span>
          </Link>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-md">
        <div className="bg-surface border border-border rounded-lg p-md flex items-center justify-between">
          <span className="font-label text-label-md text-on-success-tint">{t.dashboard.present}</span>
          <span className="font-headline text-headline-lg text-on-success-tint tabular-nums">
            {counts.present}
          </span>
        </div>
        <div className="bg-surface border border-border rounded-lg p-md flex items-center justify-between">
          <span className="font-label text-label-md text-on-error-tint">{t.dashboard.absent}</span>
          <span className="font-headline text-headline-lg text-on-error-tint tabular-nums">
            {counts.absent}
          </span>
        </div>
        <div className="bg-surface border border-border rounded-lg p-md flex items-center justify-between">
          <span className="font-label text-label-md text-on-accent-tint">{t.dashboard.halfDay}</span>
          <span className="font-headline text-headline-lg text-on-accent-tint tabular-nums">
            {counts.half_day}
          </span>
        </div>
        <div className="bg-surface border border-border rounded-lg p-md flex items-center justify-between">
          <span className="font-label text-label-md text-text-secondary">{t.dashboard.notMarked}</span>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {counts.unmarked}
          </span>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-5 h-5 text-text-muted absolute left-compact top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.attendance.searchPlaceholder}
            aria-label={t.attendance.searchPlaceholder}
            className="w-full min-h-[48px] pl-xl pr-md rounded-DEFAULT bg-surface border border-border-strong font-body text-body-md"
          />
        </div>
        <div className="flex flex-wrap items-center gap-xs">
          {[
            { key: 'all', label: t.attendance.all },
            { key: 'present', label: t.dashboard.present },
            { key: 'absent', label: t.dashboard.absent },
            { key: 'half_day', label: t.dashboard.halfDay },
            { key: 'unmarked', label: t.dashboard.notMarked },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`min-h-[40px] px-md rounded-full font-label text-label-md ${
                statusFilter === f.key
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface border border-border text-text-secondary hover:bg-surface-subtle'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Attendance List */}
      <section className="bg-surface border border-border rounded-lg divide-y divide-border">
        {!siteId ? (
          <div className="p-lg text-center font-body text-body-md text-text-muted">
            No construction sites yet. Create your first site.
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-lg text-center font-body text-body-md text-text-muted">
            No attendance records available.
          </div>
        ) : (
          filtered.map((row) => (
            <div
              key={row.workerId}
              className="p-md flex flex-col sm:flex-row sm:items-center justify-between gap-md"
            >
              <div className="flex items-center gap-compact">
                <div className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-lg shrink-0">
                  {getInitials(row.workerName)}
                </div>
                <div>
                  <p className="font-label text-label-lg text-on-surface">
                    {row.workerName} <span className="text-text-muted font-body">· {row.workerId}</span>
                  </p>
                  <p className="font-label text-label-md text-text-secondary">
                    {row.profession}
                    {row.updatedAt
                      ? ` · Recorded ${new Date(row.updatedAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-sm">
                {row.source && (
                  <span
                    className={`inline-flex items-center gap-xs px-compact py-xs rounded-full font-label text-label-md ${
                      row.source === 'voice'
                        ? 'bg-accent-tint text-on-accent-tint'
                        : 'bg-surface-subtle text-text-secondary'
                    }`}
                  >
                    {row.source === 'voice' && <Mic className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{row.source === 'voice' ? t.attendance.voice : t.attendance.manual}</span>
                  </span>
                )}
                <StatusBadge status={row.status} />
                <button
                  type="button"
                  onClick={() => {
                    setEditingRow(row);
                    setNewStatus(row.status === 'unmarked' ? 'present' : row.status);
                  }}
                  className="min-h-[40px] px-compact rounded-md border border-border hover:bg-surface-subtle font-label text-label-md"
                >
                  {t.attendance.edit}
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Edit Attendance Modal (routes through Confirmation screen) */}
      {editingRow && (
        <div className="fixed inset-0 z-50 bg-primary/40 flex items-center justify-center p-md">
          <form
            onSubmit={handleEditConfirmFlow}
            className="bg-surface border border-border rounded-lg p-lg max-w-md w-full shadow-lg flex flex-col gap-md"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Update Attendance: {editingRow.workerName}
                </h2>
                <p className="font-body text-body-md text-text-secondary">
                  {formatReadableDate(businessDate)} — requires confirmation before saving.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                aria-label="Close"
                className="w-10 h-10 rounded-md hover:bg-surface-subtle flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>

            <div className="grid grid-cols-3 gap-sm">
              {[
                { val: 'present', label: 'Present' },
                { val: 'half_day', label: 'Half Day' },
                { val: 'absent', label: 'Absent' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setNewStatus(opt.val)}
                  className={`min-h-[48px] rounded-md border font-label text-label-lg ${
                    newStatus === opt.val
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface border-border-strong text-on-surface'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <footer className="flex justify-end gap-sm pt-sm border-t border-border">
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="min-h-[48px] px-lg rounded-md border border-border-strong font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[48px] px-lg rounded-md bg-accent text-on-accent font-label text-label-lg"
              >
                Review &amp; Confirm
              </button>
            </footer>
          </form>
        </div>
      )}
    </AppShell>
  );
}
