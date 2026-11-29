import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { CheckCircle2, Volume2, Mic, AlertCircle } from 'lucide-react';
import { calculateWagePaise, formatINR } from '@haajari/shared';
import { useApp } from '../context/AppContext.jsx';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';

export function SuccessPage() {
  const { t, langMeta, lastSavedResult } = useApp();
  const { speak, voiceAvailable } = useSpeechSynthesis();

  if (!lastSavedResult) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-md">
        <div className="max-w-md w-full bg-surface border border-border rounded-lg p-xl text-center flex flex-col gap-md">
          <AlertCircle className="w-12 h-12 text-text-muted mx-auto" aria-hidden="true" />
          <h1 className="font-headline text-headline-md text-on-surface">{t.success.noRecordTitle}</h1>
          <p className="font-body text-body-md text-text-secondary">{t.success.noRecordDesc}</p>
          <div className="flex flex-col sm:flex-row gap-sm justify-center">
            <Link
              to="/voice"
              className="min-h-[48px] px-lg rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center"
            >
              {t.confirm.goToVoice}
            </Link>
            <Link
              to="/"
              className="min-h-[48px] px-lg rounded-md border border-border-strong font-label text-label-lg inline-flex items-center justify-center"
            >
              {t.success.backDashboard}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { worker, attendance, payments, businessDate, committedAt, siteName, spokenText } =
    lastSavedResult;
  const att = attendance?.[0] || null;
  const pay = payments?.[0] || null;

  return (
    <div className="min-h-screen flex flex-col justify-between px-md py-xl bg-background text-on-background">
      <header className="max-w-2xl w-full mx-auto flex items-center justify-between">
        <span className="font-headline text-headline-md text-on-background">{t.brand}</span>
        <span className="font-label text-label-md text-text-muted">{siteName}</span>
      </header>

      <main className="max-w-2xl w-full mx-auto my-lg">
        <motion.section
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.22 }}
          className="bg-surface border border-border rounded-lg p-lg lg:p-xl flex flex-col gap-lg shadow-sm"
        >
          {/* Green Checkmark & Heading */}
          <div className="flex flex-col items-center text-center gap-sm">
            <motion.div
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="w-20 h-20 rounded-full bg-success-tint text-on-success-tint flex items-center justify-center"
            >
              <CheckCircle2 className="w-11 h-11" aria-hidden="true" />
            </motion.div>
            <h1 className="font-display text-display-lg text-on-surface">{t.success.title}</h1>
            <p className="font-body text-body-lg text-text-secondary">
              {worker.name} — {businessDate}
            </p>
          </div>

          {/* Voice Response Card */}
          <div className="bg-primary text-on-primary rounded-lg p-lg flex items-start gap-md">
            <button
              type="button"
              onClick={() => speak(spokenText, langMeta.locale)}
              aria-label="Replay voice response"
              className="w-12 h-12 rounded-full bg-accent text-on-accent flex items-center justify-center shrink-0 hover:brightness-95"
            >
              <Volume2 className="w-6 h-6" aria-hidden="true" />
            </button>
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-accent-ring">
                {t.success.spokenLabel}
                {!voiceAvailable ? ' (TTS voice unavailable on this device)' : ''}
              </span>
              <p className="font-devanagari text-devanagari-lg text-on-primary">“{spokenText}”</p>
            </div>
          </div>

          {/* Saved Record Summary */}
          <div className="bg-background border border-border rounded-DEFAULT p-md flex flex-col gap-sm">
            <h2 className="font-label text-label-lg text-text-secondary">{t.success.summaryTitle}</h2>
            <div className="grid grid-cols-2 gap-sm text-body-md">
              <div>
                <span className="font-label text-label-md text-text-muted">{t.success.worker}</span>
                <p className="font-label text-label-lg text-on-surface">
                  {worker.name} ({worker.id})
                </p>
              </div>
              <div>
                <span className="font-label text-label-md text-text-muted">{t.success.attendance}</span>
                <p className="font-label text-label-lg text-on-success-tint">
                  {att
                    ? `${att.status.replace('_', ' ')} (${formatINR(
                        calculateWagePaise(att.status, att.wageRatePaise)
                      )} wage)`
                    : 'Unchanged'}
                </p>
              </div>
              <div>
                <span className="font-label text-label-md text-text-muted">
                  {t.success.advanceRecorded}
                </span>
                <p className="font-label text-label-lg text-on-surface tabular-nums">
                  {pay ? formatINR(pay.amountPaise) : '—'}
                </p>
              </div>
              <div>
                <span className="font-label text-label-md text-text-muted">{t.success.dateTime}</span>
                <p className="font-label text-label-lg text-on-surface tabular-nums">
                  {new Date(committedAt).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <div className="col-span-2">
                <span className="font-label text-label-md text-text-muted">{t.success.site}</span>
                <p className="font-label text-label-lg text-on-surface">{siteName}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center gap-sm pt-sm">
            <Link
              to="/voice"
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-xs min-h-[52px] px-md rounded-md bg-accent text-on-accent font-label text-label-lg hover:brightness-95"
            >
              <Mic className="w-5 h-5" aria-hidden="true" />
              <span>{t.success.addAnother}</span>
            </Link>
            <Link
              to="/attendance"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[52px] px-lg rounded-md bg-surface text-on-surface border border-border-strong font-label text-label-lg hover:bg-surface-subtle"
            >
              {t.success.viewAttendance}
            </Link>
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[52px] px-lg rounded-md bg-surface text-on-surface border border-border-strong font-label text-label-lg hover:bg-surface-subtle"
            >
              {t.success.backDashboard}
            </Link>
          </div>
        </motion.section>
      </main>

      <footer className="max-w-2xl w-full mx-auto text-center text-text-muted">
        <p className="font-label text-label-md">{t.poweredBy}</p>
      </footer>
    </div>
  );
}
