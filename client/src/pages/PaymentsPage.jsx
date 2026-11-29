import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mic, Volume2, X } from 'lucide-react';
import { formatINR } from '@haajari/shared';
import { useApp } from '../context/AppContext.jsx';
import { dataService } from '../services/dataService.js';
import { AppShell } from '../components/AppShell.jsx';

export function PaymentsPage() {
  const { t, siteId, activeSite, refreshTick, showToast } = useApp();
  const navigate = useNavigate();

  const [typeFilter, setTypeFilter] = useState('all');
  const [data, setData] = useState(null);
  const [selectedTx, setSelectedTx] = useState(null);

  useEffect(() => {
    if (!siteId) {
      setData(null);
      return;
    }
    let active = true;
    dataService
      .getPayments(siteId, typeFilter)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Failed to load payments', 'error');
      });
    return () => {
      active = false;
    };
  }, [siteId, typeFilter, refreshTick, showToast]);

  const overview = data?.overview || {
    totalWagesPaise: 0,
    totalAdvancesPaise: 0,
    pendingPaymentsPaise: 0,
    amountPaidPaise: 0,
  };
  const transactions = data?.transactions || [];

  const getInitials = (name = '') =>
    name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <AppShell>
      {/* Header + Primary Voice CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-background">{t.payments.title}</h1>
          <p className="font-body text-body-md text-text-secondary">{t.payments.subtitle}</p>
        </div>
        <Link
          to="/voice"
          className="inline-flex items-center justify-center gap-xs min-h-[52px] px-lg rounded-md bg-accent text-on-accent font-label text-label-lg hover:brightness-95"
        >
          <Mic className="w-5 h-5" aria-hidden="true" />
          <span>{t.payments.recordByVoice}</span>
        </Link>
      </div>

      {/* Voice Example Banner */}
      <div className="bg-surface-subtle border border-border rounded-DEFAULT p-md flex items-center justify-between gap-md">
        <div className="flex items-center gap-compact">
          <Volume2 className="w-5 h-5 text-on-accent-tint shrink-0" aria-hidden="true" />
          <p className="font-devanagari text-devanagari-md text-on-surface">
            Try saying: <strong>“सुरेश को 1000 रुपये एडवांस दिए।”</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            navigate('/voice', {
              state: { presetTranscript: 'सुरेश को 1000 रुपये एडवांस दिए' },
            })
          }
          className="font-label text-label-lg text-on-surface underline shrink-0"
        >
          Speak Now
        </button>
      </div>

      {/* 4 Financial Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
        <article className="bg-surface border border-border rounded-lg p-md flex flex-col gap-xs">
          <span className="font-label text-label-md text-text-secondary">{t.payments.totalWages}</span>
          <p className="font-kpi text-kpi-lg-mobile lg:text-kpi-lg text-on-surface tabular-nums">
            {formatINR(overview.totalWagesPaise)}
          </p>
        </article>
        <article className="bg-surface border border-border rounded-lg p-md flex flex-col gap-xs">
          <span className="font-label text-label-md text-on-accent-tint">{t.payments.totalAdvances}</span>
          <p className="font-kpi text-kpi-lg-mobile lg:text-kpi-lg text-on-accent-tint tabular-nums">
            {formatINR(overview.totalAdvancesPaise)}
          </p>
        </article>
        <article className="bg-surface border border-border rounded-lg p-md flex flex-col gap-xs">
          <span className="font-label text-label-md text-on-error-tint">
            {overview.pendingPaymentsPaise < 0 ? 'Excess Advance' : t.payments.pendingPayments}
          </span>
          <p className="font-kpi text-kpi-lg-mobile lg:text-kpi-lg text-on-error-tint tabular-nums">
            {formatINR(Math.abs(overview.pendingPaymentsPaise))}
          </p>
        </article>
        <article className="bg-surface border border-border rounded-lg p-md flex flex-col gap-xs">
          <span className="font-label text-label-md text-on-success-tint">{t.payments.amountPaid}</span>
          <p className="font-kpi text-kpi-lg-mobile lg:text-kpi-lg text-on-success-tint tabular-nums">
            {formatINR(overview.amountPaidPaise)}
          </p>
        </article>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-xs">
        {[
          { key: 'all', label: t.payments.allTx },
          { key: 'advance', label: t.payments.advances },
          { key: 'wage_payment', label: t.payments.wagePayments },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setTypeFilter(f.key)}
            className={`min-h-[40px] px-md rounded-full font-label text-label-md ${
              typeFilter === f.key
                ? 'bg-primary text-on-primary'
                : 'bg-surface border border-border text-text-secondary hover:bg-surface-subtle'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Transaction List */}
      <section className="bg-surface border border-border rounded-lg divide-y divide-border">
        {transactions.length === 0 ? (
          <div className="p-lg text-center font-body text-body-md text-text-muted">
            No transactions recorded yet.
          </div>
        ) : (
          transactions.map((tx) => (
            <div
              key={tx.id}
              className="p-md flex flex-col sm:flex-row sm:items-center justify-between gap-md"
            >
              <div className="flex items-center gap-compact">
                <div className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-lg shrink-0">
                  {getInitials(tx.workerName)}
                </div>
                <div>
                  <p className="font-label text-label-lg text-on-surface">
                    {tx.workerName} — {tx.type === 'advance' ? 'Advance Payment' : 'Wage Payment'}
                  </p>
                  <p className="font-label text-label-md text-text-muted">
                    {new Date(tx.createdAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {tx.source === 'voice' ? 'Voice Entry' : 'Manual Entry'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-md">
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  {formatINR(tx.amountPaise)}
                </span>
                <span className="px-compact py-xs rounded-full bg-success-tint text-on-success-tint font-label text-label-md">
                  {t.payments.recorded}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTx(tx)}
                  className="min-h-[40px] px-compact rounded-md border border-border hover:bg-surface-subtle font-label text-label-md"
                >
                  {t.payments.details}
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Transaction Details Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-primary/40 flex items-center justify-center p-md">
          <div className="bg-surface text-on-surface border border-border rounded-lg p-lg max-w-md w-full shadow-lg">
            <header className="flex items-start justify-between gap-md mb-md">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">Transaction Details</h2>
                <p className="font-body text-body-md text-text-secondary">Record #{selectedTx.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                aria-label="Close"
                className="w-10 h-10 rounded-md hover:bg-surface-subtle flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>
            <div className="flex flex-col gap-sm mb-lg text-body-md">
              <div className="flex justify-between">
                <span className="text-text-secondary">Worker</span>
                <span className="font-label text-on-surface">
                  {selectedTx.workerName} ({selectedTx.workerId})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Payment Type</span>
                <span className="font-label text-on-surface">
                  {selectedTx.type === 'advance' ? 'Advance Payment' : 'Wage Payment'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Amount</span>
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  {formatINR(selectedTx.amountPaise)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Site</span>
                <span className="font-label text-on-surface">{activeSite?.name || ''}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Status</span>
                <span className="font-label text-on-success-tint">Confirmed &amp; Saved</span>
              </div>
            </div>
            <footer className="flex justify-end pt-md border-t border-border">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="min-h-[48px] px-lg rounded-md bg-primary text-on-primary font-label text-label-lg"
              >
                Close
              </button>
            </footer>
          </div>
        </div>
      )}
    </AppShell>
  );
}
