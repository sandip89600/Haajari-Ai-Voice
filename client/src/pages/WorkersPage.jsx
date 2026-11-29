import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mic, UserPlus, Search, X } from 'lucide-react';
import { formatINR } from '@haajari/shared';
import { useApp } from '../context/AppContext.jsx';
import { dataService } from '../services/dataService.js';
import { AppShell } from '../components/AppShell.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function WorkersPage() {
  const { t, user, siteId, businessDate, refreshTick, triggerRefresh, showToast } = useApp();
  const canManageWorkers = user?.role === 'contractor' || user?.permissions?.canManageWorkers;
  const [workers, setWorkers] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState(new Map());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedSummary, setSelectedSummary] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newProfession, setNewProfession] = useState('Helper');
  const [newWageRupees, setNewWageRupees] = useState('600');

  useEffect(() => {
    if (!siteId) {
      setWorkers([]);
      setAttendanceMap(new Map());
      return;
    }
    let active = true;
    Promise.all([
      dataService.getWorkers(siteId),
      dataService.getAttendance(siteId, businessDate, 'all'),
    ])
      .then(([wList, attData]) => {
        if (!active) return;
        setWorkers(wList);
        const map = new Map((attData.records || []).map((r) => [r.workerId, r.status]));
        setAttendanceMap(map);
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Failed to load workers', 'error');
      });
    return () => {
      active = false;
    };
  }, [siteId, businessDate, refreshTick, showToast]);

  const enriched = workers.map((w) => ({
    ...w,
    todayStatus: attendanceMap.get(w.id) || 'unmarked',
  }));

  const filtered = enriched.filter((w) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      w.name.toLowerCase().includes(q) ||
      w.id.toLowerCase().includes(q) ||
      w.profession.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || w.todayStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openDetails = async (workerId) => {
    try {
      const summary = await dataService.getWorkerSummary(workerId);
      setSelectedSummary(summary);
    } catch (err) {
      showToast(err.message || 'Failed to load worker details', 'error');
    }
  };

  const handleAddWorker = async (e) => {
    e.preventDefault();
    const wage = Number(newWageRupees);
    if (!newName.trim() || !Number.isFinite(wage) || wage <= 0) {
      showToast('Enter a valid name and positive daily wage', 'error');
      return;
    }
    try {
      await dataService.createWorker({
        siteId,
        name: newName.trim(),
        profession: newProfession.trim() || 'Helper',
        dailyWagePaise: Math.round(wage * 100),
      });
      setAddModalOpen(false);
      setNewName('');
      triggerRefresh();
      showToast('Worker added', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to add worker', 'error');
    }
  };

  const getInitials = (name = '') =>
    name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const filterChips = [
    { key: 'all', label: `${t.workers.allWorkers} (${enriched.length})` },
    { key: 'present', label: t.dashboard.present },
    { key: 'absent', label: t.dashboard.absent },
    { key: 'half_day', label: t.dashboard.halfDay },
    { key: 'unmarked', label: t.dashboard.notMarked },
  ];

  return (
    <AppShell>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div className="flex items-center gap-compact">
          <h1 className="font-headline text-headline-lg text-on-background">{t.workers.title}</h1>
          <span className="px-compact py-xs rounded-full bg-surface-subtle border border-border font-label text-label-md text-on-surface tabular-nums">
            {workers.length} {t.workers.total}
          </span>
        </div>
        <div className="flex items-center gap-sm">
          <Link
            to="/voice"
            className="inline-flex items-center gap-xs min-h-[48px] px-md rounded-md bg-accent text-on-accent font-label text-label-lg hover:brightness-95"
          >
            <Mic className="w-5 h-5" aria-hidden="true" />
            <span>{t.workers.addByVoice}</span>
          </Link>
          {canManageWorkers && (
            <button
              type="button"
              disabled={!siteId}
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-xs min-h-[48px] px-md rounded-md bg-surface text-on-surface border border-border-strong font-label text-label-lg hover:bg-surface-subtle disabled:opacity-50"
            >
              <UserPlus className="w-5 h-5" aria-hidden="true" />
              <span>{t.workers.addWorker}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Bar */}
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
            placeholder={t.workers.searchPlaceholder}
            aria-label={t.workers.searchPlaceholder}
            className="w-full min-h-[48px] pl-xl pr-md rounded-DEFAULT bg-surface border border-border-strong font-body text-body-md text-on-surface placeholder:text-text-muted"
          />
        </div>
        <div className="flex flex-wrap items-center gap-xs">
          {filterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setStatusFilter(chip.key)}
              className={`min-h-[40px] px-md rounded-full font-label text-label-md transition-colors ${
                statusFilter === chip.key
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface border border-border text-text-secondary hover:bg-surface-subtle'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Worker Cards Grid */}
      {!siteId ? (
        <div className="bg-surface border border-border rounded-lg p-xl text-center font-body text-body-md text-text-muted">
          No construction sites yet. Create your first site.
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg p-xl text-center font-body text-body-md text-text-muted">
          No workers added yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md items-stretch">
        {filtered.map((w) => (
          <article
            key={w.id}
            className="bg-surface border border-border rounded-lg p-lg flex flex-col justify-between gap-md h-full"
          >
            <div className="flex items-start justify-between gap-sm">
              <div className="flex items-center gap-compact">
                <div className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-lg shrink-0">
                  {getInitials(w.name)}
                </div>
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">{w.name}</h2>
                  <p className="font-body text-body-md text-text-secondary">
                    {w.id} · {w.profession}
                  </p>
                </div>
              </div>
              <StatusBadge status={w.todayStatus} />
            </div>
            <div className="flex items-center justify-between pt-sm border-t border-border">
              <div>
                <span className="font-label text-label-md text-text-muted">{t.workers.dailyWage}</span>
                <p className="font-headline text-headline-md text-on-surface tabular-nums">
                  {formatINR(w.dailyWagePaise)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openDetails(w.id)}
                className="min-h-[44px] px-md rounded-md bg-surface-subtle border border-border text-on-surface font-label text-label-lg hover:bg-accent-tint"
              >
                {t.workers.viewDetails}
              </button>
            </div>
          </article>
        ))}
        </div>
      )}

      {/* Worker Details Modal */}
      {selectedSummary && (
        <div className="fixed inset-0 z-50 bg-primary/40 flex items-center justify-center p-md">
          <div className="bg-surface border border-border rounded-lg p-lg max-w-lg w-full shadow-lg flex flex-col gap-md max-h-[90vh] overflow-y-auto">
            <header className="flex items-start justify-between gap-md">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {selectedSummary.worker.name}
                </h2>
                <p className="font-body text-body-md text-text-secondary">
                  {selectedSummary.worker.id} · {selectedSummary.worker.profession} ·{' '}
                  {formatINR(selectedSummary.worker.dailyWagePaise)}/day
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSummary(null)}
                aria-label="Close"
                className="w-10 h-10 rounded-md hover:bg-surface-subtle flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>

            <div className="grid grid-cols-2 gap-sm bg-background border border-border rounded-DEFAULT p-md">
              <div>
                <span className="font-label text-label-md text-text-muted">Earned Wages</span>
                <p className="font-headline text-headline-md tabular-nums">
                  {formatINR(selectedSummary.summary.earnedPaise)}
                </p>
              </div>
              <div>
                <span className="font-label text-label-md text-text-muted">Advances</span>
                <p className="font-headline text-headline-md text-on-accent-tint tabular-nums">
                  {formatINR(selectedSummary.summary.advancePaise)}
                </p>
              </div>
              <div>
                <span className="font-label text-label-md text-text-muted">Wage Payments</span>
                <p className="font-headline text-headline-md tabular-nums">
                  {formatINR(selectedSummary.summary.wagePaidPaise)}
                </p>
              </div>
              <div>
                <span className="font-label text-label-md text-text-muted">
                  {selectedSummary.summary.pendingBalancePaise < 0 ? 'Excess Advance' : 'Pending Balance'}
                </span>
                <p
                  className={`font-headline text-headline-md tabular-nums ${
                    selectedSummary.summary.pendingBalancePaise < 0
                      ? 'text-on-error-tint'
                      : 'text-on-success-tint'
                  }`}
                >
                  {formatINR(Math.abs(selectedSummary.summary.pendingBalancePaise))}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-sm border-t border-border">
              <button
                type="button"
                onClick={() => setSelectedSummary(null)}
                className="min-h-[48px] px-lg rounded-md bg-primary text-on-primary font-label text-label-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Worker Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-primary/40 flex items-center justify-center p-md">
          <form
            onSubmit={handleAddWorker}
            className="bg-surface border border-border rounded-lg p-lg max-w-md w-full shadow-lg flex flex-col gap-md"
          >
            <header className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">{t.workers.addWorker}</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close"
                className="w-10 h-10 rounded-md hover:bg-surface-subtle flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Full Name</span>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Rajesh Verma"
                className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
              />
            </label>
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Trade / Profession</span>
              <input
                type="text"
                required
                value={newProfession}
                onChange={(e) => setNewProfession(e.target.value)}
                placeholder="Mason, Helper, Carpenter..."
                className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
              />
            </label>
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Daily Wage (₹)</span>
              <input
                type="number"
                min="1"
                required
                value={newWageRupees}
                onChange={(e) => setNewWageRupees(e.target.value)}
                className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong tabular-nums"
              />
            </label>
            <div className="flex justify-end gap-sm pt-sm border-t border-border">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="min-h-[48px] px-lg rounded-md border border-border-strong font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[48px] px-lg rounded-md bg-accent text-on-accent font-label text-label-lg"
              >
                Save Worker
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
