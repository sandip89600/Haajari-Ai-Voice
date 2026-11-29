import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Mic,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Circle,
  Wallet,
  Banknote,
  Building2,
  Plus,
} from 'lucide-react';
import { formatINR } from '@haajari/shared';
import { useApp } from '../context/AppContext.jsx';
import { dataService } from '../services/dataService.js';
import { AppShell } from '../components/AppShell.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function DashboardPage() {
  const { t, user, sites, siteId, businessDate, refreshTick, showToast } = useApp();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    dataService
      .getDashboard(siteId, businessDate)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Failed to load dashboard', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [siteId, businessDate, refreshTick, showToast]);

  const metrics = data?.metrics || {
    totalWorkers: 0,
    presentCount: 0,
    absentCount: 0,
    halfDayCount: 0,
    notMarkedCount: 0,
    loggedWorkersCount: 0,
    todayWagesPaise: 0,
    todayAdvancesPaise: 0,
  };
  const totalSites = data?.totalSites ?? sites.length;
  const totalSupervisors = data?.totalSupervisors ?? 0;
  const recentActivity = data?.recentActivity || [];

  const kpiCards = [
    {
      label: 'Total Sites',
      value: totalSites,
      icon: Building2,
      textClass: 'text-on-surface',
      labelClass: 'text-text-secondary',
      iconClass: 'text-text-muted',
    },
    {
      label: t.dashboard.totalWorkers,
      value: metrics.totalWorkers,
      icon: Users,
      textClass: 'text-on-surface',
      labelClass: 'text-text-secondary',
      iconClass: 'text-text-muted',
    },
    {
      label: t.dashboard.present,
      value: metrics.presentCount,
      icon: CheckCircle2,
      textClass: 'text-on-success-tint',
      labelClass: 'text-on-success-tint',
      iconClass: 'text-on-success-tint',
    },
    {
      label: t.dashboard.absent,
      value: metrics.absentCount,
      icon: XCircle,
      textClass: 'text-on-error-tint',
      labelClass: 'text-on-error-tint',
      iconClass: 'text-on-error-tint',
    },
    {
      label: t.dashboard.halfDay,
      value: metrics.halfDayCount,
      icon: Clock,
      textClass: 'text-on-accent-tint',
      labelClass: 'text-on-accent-tint',
      iconClass: 'text-on-accent-tint',
    },
    ...(user?.role === 'contractor'
      ? [
          {
            label: 'Supervisors',
            value: totalSupervisors,
            icon: Circle,
            textClass: 'text-on-surface',
            labelClass: 'text-text-secondary',
            iconClass: 'text-text-muted',
          },
        ]
      : [
          {
            label: t.dashboard.notMarked,
            value: metrics.notMarkedCount,
            icon: Circle,
            textClass: 'text-on-surface',
            labelClass: 'text-text-secondary',
            iconClass: 'text-text-muted',
          },
        ]),
  ];

  const chips = [
    { label: t.dashboard.chips.markAttendance, preset: 'Mark attendance today' },
    { label: t.dashboard.chips.addAdvance, preset: 'Add 500 rupees advance' },
    { label: t.dashboard.chips.checkAttendance, preset: 'आज कितने मजदूर उपस्थित हैं?' },
  ];

  const getInitials = (name = '') =>
    name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <AppShell>
      {/* Greeting */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-on-background">
            Welcome, {user?.fullName || 'User'}
          </h1>
          <p className="font-body text-body-lg text-text-secondary">{t.dashboard.subhead}</p>
        </div>
        {sites.length === 0 && user?.role === 'contractor' && (
          <Link
            to="/team"
            className="inline-flex items-center justify-center gap-xs min-h-[48px] px-lg rounded-md bg-accent text-on-accent font-label text-label-lg hover:brightness-95"
          >
            <Plus className="w-5 h-5" />
            <span>Create First Site</span>
          </Link>
        )}
      </section>

      {/* Empty Site Banner */}
      {sites.length === 0 && (
        <div className="bg-surface border border-border rounded-lg p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">
              No construction sites yet. Create your first site.
            </h2>
            <p className="font-body text-body-md text-text-secondary">
              {user?.role === 'contractor'
                ? 'Add a construction site to start adding workers and recording voice attendance.'
                : 'Ask your contractor to assign you to a construction site.'}
            </p>
          </div>
          {user?.role === 'contractor' && (
            <Link
              to="/team"
              className="min-h-[44px] px-md rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center shrink-0"
            >
              Go to Sites &amp; Team
            </Link>
          )}
        </div>
      )}

      {/* Primary Voice Assistant Card (Hero) */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="bg-primary text-on-primary rounded-lg p-lg lg:p-xl flex flex-col lg:flex-row items-center justify-between gap-lg border border-border"
      >
        <div className="flex flex-col gap-md text-center lg:text-left max-w-xl">
          <div className="flex flex-col gap-xs">
            <h2 className="font-display text-2xl sm:text-display-lg text-on-primary text-balance">
              {t.dashboard.heroTitle}
            </h2>
            <p className="font-body text-body-lg text-accent-ring text-pretty">
              {t.dashboard.heroSub}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-sm">
            {chips.map((c) => (
              <button
                key={c.label}
                type="button"
                disabled={!siteId}
                onClick={() => navigate('/voice', { state: { presetTranscript: c.preset } })}
                className="min-h-[44px] inline-flex items-center gap-xs px-md py-xs rounded-full bg-surface text-on-surface font-label text-label-md hover:bg-accent-tint transition-colors disabled:opacity-50"
              >
                <Mic className="w-4 h-4 text-on-accent-tint" aria-hidden="true" />
                <span>{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-compact shrink-0">
          <Link
            to="/voice"
            aria-label={t.dashboard.tapToSpeak}
            className="w-28 h-28 rounded-full bg-accent text-on-accent flex items-center justify-center ring-8 ring-accent-ring/30 hover:brightness-95 active:scale-95 transition-transform"
          >
            <Mic className="w-12 h-12" aria-hidden="true" />
          </Link>
          <span className="font-label text-label-lg text-accent-ring">{t.dashboard.tapToSpeak}</span>
        </div>
      </motion.section>

      {/* Attendance Overview (KPI Cards) */}
      <section className="flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-on-background">
            {t.dashboard.attendanceOverview}
          </h2>
          <Link to="/attendance" className="font-label text-label-lg text-on-surface hover:underline">
            {t.dashboard.viewSheet}
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-md items-stretch">
          {kpiCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.article
                key={card.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.04 }}
                className="bg-surface border border-border rounded-lg p-md flex flex-col justify-between gap-sm h-full"
              >
                <div className="flex items-center justify-between">
                  <span className={`font-label text-label-md ${card.labelClass}`}>
                    {card.label}
                  </span>
                  <Icon className={`w-5 h-5 ${card.iconClass}`} aria-hidden="true" />
                </div>
                <p className={`font-kpi text-kpi-lg-mobile lg:text-kpi-lg tabular-nums ${card.textClass}`}>
                  {loading ? '—' : card.value}
                </p>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Financial Overview + Recent Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        <section className="lg:col-span-5 flex flex-col gap-md">
          <h2 className="font-headline text-headline-md text-on-background">
            {t.dashboard.financialOverview}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-md">
            <article className="bg-surface border border-border rounded-lg p-lg flex items-center justify-between">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">
                  {t.dashboard.todayWages}
                </span>
                <p className="font-kpi text-kpi-lg-mobile lg:text-kpi-lg text-on-surface tabular-nums">
                  {loading ? '—' : formatINR(metrics.todayWagesPaise)}
                </p>
                <span className="font-label text-label-md text-text-muted">
                  {metrics.loggedWorkersCount} {t.dashboard.workersLogged}
                </span>
              </div>
              <div className="w-12 h-12 rounded-md bg-success-tint text-on-success-tint flex items-center justify-center">
                <Wallet className="w-6 h-6" aria-hidden="true" />
              </div>
            </article>

            <article className="bg-surface border border-border rounded-lg p-lg flex items-center justify-between">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">
                  {t.dashboard.todayAdvances}
                </span>
                <p className="font-kpi text-kpi-lg-mobile lg:text-kpi-lg text-on-surface tabular-nums">
                  {loading ? '—' : formatINR(metrics.todayAdvancesPaise)}
                </p>
                <span className="font-label text-label-md text-text-muted">
                  {t.dashboard.recordedVia}
                </span>
              </div>
              <div className="w-12 h-12 rounded-md bg-accent-tint text-on-accent-tint flex items-center justify-center">
                <Banknote className="w-6 h-6" aria-hidden="true" />
              </div>
            </article>
          </div>
        </section>

        {/* Recent Activity */}
        <section className="lg:col-span-7 flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-background">
              {t.dashboard.recentActivity}
            </h2>
            <Link to="/attendance" className="font-label text-label-lg text-on-surface hover:underline">
              {t.dashboard.viewAll}
            </Link>
          </div>
          <div className="bg-surface border border-border rounded-lg divide-y divide-border">
            {recentActivity.length === 0 ? (
              <div className="p-lg text-center font-body text-body-md text-text-muted">
                Your reports will appear here once you have recorded attendance.
              </div>
            ) : (
              recentActivity.slice(0, 5).map((act) => (
                <div key={act.id} className="p-md flex items-center justify-between gap-md">
                  <div className="flex items-center gap-compact min-w-0">
                    <div className="w-10 h-10 rounded-full bg-surface-subtle text-on-surface flex items-center justify-center font-label text-label-lg shrink-0">
                      {getInitials(act.workerName)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-on-surface truncate">
                        {act.workerName} — {act.action}
                      </p>
                      <p className="font-label text-label-md text-text-muted">
                        {act.workerProfession ? `${act.workerProfession} · ` : ''}
                        {act.source === 'voice' ? 'Voice command' : 'Manual entry'} ·{' '}
                        {new Date(act.timestamp).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                  {act.status ? (
                    <StatusBadge
                      status={act.status}
                      showVoiceIcon={act.source === 'voice' && act.status === 'present'}
                    />
                  ) : act.amountPaise ? (
                    <span className="inline-flex items-center gap-xs px-compact py-xs rounded-full bg-accent-tint text-on-accent-tint font-label text-label-md tabular-nums shrink-0">
                      {formatINR(act.amountPaise)}
                    </span>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
