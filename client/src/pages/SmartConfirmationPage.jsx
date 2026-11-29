import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Clock,
  Mic,
  ShieldCheck,
  ClipboardCheck,
  Wallet,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { formatINR, parseConfirmOrCancel } from '@haajari/shared';
import { useApp } from '../context/AppContext.jsx';
import { buildSpokenConfirmation } from '../i18n/dictionaries.js';
import { dataService } from '../services/dataService.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';

export function SmartConfirmationPage() {
  const {
    t,
    lang,
    langMeta,
    activeSite,
    pendingPreview,
    setPendingPreview,
    setLastSavedResult,
    triggerRefresh,
    showToast,
  } = useApp();
  const navigate = useNavigate();
  const { speak } = useSpeechSynthesis();

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Stable idempotency key per pending preview so retries never duplicate
  const requestIdRef = useRef(crypto.randomUUID());

  const [editedStatus, setEditedStatus] = useState(() => {
    const att = pendingPreview?.command?.actions?.find((a) => a.type === 'attendance');
    return att?.status || '';
  });
  const [editedAmountRupees, setEditedAmountRupees] = useState(() => {
    const pay = pendingPreview?.command?.actions?.find(
      (a) => a.type === 'advance' || a.type === 'wage_payment'
    );
    return pay ? String(Math.round(pay.amountPaise / 100)) : '';
  });
  const [isEditing, setIsEditing] = useState(false);

  const attendanceAction = useMemo(
    () => pendingPreview?.command?.actions?.find((a) => a.type === 'attendance'),
    [pendingPreview]
  );
  const paymentAction = useMemo(
    () =>
      pendingPreview?.command?.actions?.find(
        (a) => a.type === 'advance' || a.type === 'wage_payment'
      ),
    [pendingPreview]
  );

  const handleConfirm = async () => {
    if (!pendingPreview || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const updatedActions = [];
      if (attendanceAction) {
        updatedActions.push({
          type: 'attendance',
          status: editedStatus || attendanceAction.status,
        });
      }
      if (paymentAction) {
        const rupees = Number(editedAmountRupees);
        if (!Number.isFinite(rupees) || rupees <= 0) {
          throw new Error('Payment amount must be a positive number');
        }
        updatedActions.push({
          type: paymentAction.type,
          amountPaise: Math.round(rupees * 100),
        });
      }

      const saved = await dataService.confirmCommand({
        previewToken: pendingPreview.previewToken,
        requestId: requestIdRef.current,
        overrides: {
          actions: updatedActions,
        },
      });

      const spokenText = buildSpokenConfirmation({
        workerName: saved.worker.name,
        attendanceStatus: saved.attendance?.[0]?.status || null,
        amountPaise: saved.payments?.[0]?.amountPaise || 0,
        lang,
      });

      setLastSavedResult({
        ...saved,
        siteName: activeSite?.name || '',
        spokenText,
      });
      setPendingPreview(null);
      triggerRefresh();
      showToast('Record saved successfully', 'success');
      speak(spokenText, langMeta.locale);
      navigate('/success');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save record. Your preview is preserved for retry.');
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (pendingPreview?.previewToken) {
      await dataService.cancelCommand({ previewToken: pendingPreview.previewToken }).catch(() => {});
    }
    setPendingPreview(null);
    navigate('/voice');
  };

  const { isSupported, isListening, start, stop } = useSpeechRecognition({
    lang: langMeta.locale,
    onFinalResult: (spoken) => {
      const intent = parseConfirmOrCancel(spoken);
      if (intent === 'confirm') handleConfirm();
      else if (intent === 'cancel') handleCancel();
    },
  });

  if (!pendingPreview) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-md">
        <div className="max-w-md w-full bg-surface border border-border rounded-lg p-xl text-center flex flex-col gap-md">
          <AlertCircle className="w-12 h-12 text-on-accent-tint mx-auto" aria-hidden="true" />
          <h1 className="font-headline text-headline-md text-on-surface">{t.confirm.noPendingTitle}</h1>
          <p className="font-body text-body-md text-text-secondary">{t.confirm.noPendingDesc}</p>
          <Link
            to="/voice"
            className="min-h-[48px] px-lg rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center"
          >
            {t.confirm.goToVoice}
          </Link>
        </div>
      </div>
    );
  }

  const { worker, command, transcript } = pendingPreview;
  const initials = worker.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background text-on-background">
      {/* Task Flow Header */}
      <header className="bg-surface border-b border-border px-md lg:px-xl py-compact flex items-center justify-between gap-md">
        <div className="flex items-center gap-compact">
          <button
            type="button"
            onClick={() => navigate('/voice')}
            aria-label="Back to Voice Assistant"
            className="inline-flex items-center justify-center w-12 h-12 rounded-md border border-border bg-surface text-on-surface hover:bg-surface-subtle"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div>
            <h1 className="font-headline text-headline-md text-on-surface">{t.confirm.title}</h1>
            <p className="font-label text-label-md text-text-muted">{t.confirm.subtitle}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-xs px-compact py-xs rounded-full bg-accent-tint text-on-accent-tint font-label text-label-md">
          <Clock className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t.confirm.awaiting}</span>
        </span>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-md py-lg lg:py-xl flex flex-col gap-lg">
        {/* Original Voice Command */}
        <section className="bg-surface-subtle border border-border rounded-lg p-md flex items-start gap-compact">
          <Mic className="w-5 h-5 text-on-accent-tint shrink-0 mt-xs" aria-hidden="true" />
          <div>
            <p className="font-label text-label-md text-text-muted">{t.confirm.recognizedCmd}</p>
            <p className="font-devanagari text-devanagari-md text-on-surface">“{transcript}”</p>
          </div>
        </section>

        {errorMsg && (
          <div role="alert" className="bg-error-tint border border-error/30 rounded-lg p-md text-on-error-tint font-body text-body-md">
            {errorMsg}
          </div>
        )}

        {/* Structured Extracted Details Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-lg shadow-sm"
        >
          {/* Worker Information */}
          <div className="flex items-center justify-between gap-md pb-md border-b border-border">
            <div className="flex items-center gap-md">
              <div className="w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0">
                {initials}
              </div>
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">{worker.name}</h2>
                <p className="font-body text-body-md text-text-secondary">
                  {worker.id} · {worker.profession}
                </p>
                <p className="font-label text-label-md text-text-muted">Site: {activeSite?.name || ''}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-xs px-compact py-xs rounded-full bg-success-tint text-on-success-tint font-label text-label-md">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t.confirm.matched}</span>
            </span>
          </div>

          {/* Attendance & Payment Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            {attendanceAction && (
              <div className="bg-background border border-border rounded-DEFAULT p-md flex flex-col gap-sm">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-text-muted">{t.confirm.attendanceDetails}</span>
                  <ClipboardCheck className="w-4 h-4 text-on-success-tint" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-text-secondary">{t.confirm.date}</span>
                  <span className="font-label text-label-lg text-on-surface">{command.date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-text-secondary">{t.confirm.status}</span>
                  {isEditing ? (
                    <select
                      aria-label="Edit attendance status"
                      value={editedStatus}
                      onChange={(e) => setEditedStatus(e.target.value)}
                      className="px-sm py-xs rounded-DEFAULT border border-border-strong bg-surface font-label text-label-md"
                    >
                      <option value="present">Present</option>
                      <option value="half_day">Half Day</option>
                      <option value="absent">Absent</option>
                    </select>
                  ) : (
                    <StatusBadge status={editedStatus || attendanceAction.status} />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-text-secondary">{t.confirm.dailyWage}</span>
                  <span className="font-label text-label-lg text-on-surface tabular-nums">
                    {formatINR(worker.dailyWagePaise)}
                  </span>
                </div>
              </div>
            )}

            {paymentAction && (
              <div className="bg-background border border-border rounded-DEFAULT p-md flex flex-col gap-sm">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-text-muted">{t.confirm.advanceDetails}</span>
                  <Wallet className="w-4 h-4 text-on-accent-tint" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-text-secondary">{t.confirm.txType}</span>
                  <span className="font-label text-label-lg text-on-surface">
                    {paymentAction.type === 'wage_payment' ? 'Wage Payment' : 'Advance Payment'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-text-secondary">{t.confirm.amount}</span>
                  {isEditing ? (
                    <input
                      type="number"
                      min="1"
                      aria-label="Edit amount in rupees"
                      value={editedAmountRupees}
                      onChange={(e) => setEditedAmountRupees(e.target.value)}
                      className="w-28 px-sm py-xs rounded-DEFAULT border border-border-strong bg-surface font-headline text-headline-md text-right tabular-nums"
                    />
                  ) : (
                    <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                      {formatINR(Number(editedAmountRupees || 0) * 100)}
                    </span>
                  )}
                </div>
                <p className="font-label text-label-md text-text-muted">{t.confirm.ledgerNote}</p>
              </div>
            )}
          </div>

          {/* Voice Confirmation Guidance */}
          <div className="bg-accent-tint border border-accent/40 rounded-DEFAULT p-md flex items-center justify-between gap-md">
            <div className="flex items-center gap-compact">
              <button
                type="button"
                disabled={!isSupported}
                onClick={() => (isListening ? stop() : start(langMeta.locale))}
                aria-label={isListening ? 'Stop voice confirmation' : 'Listen for confirm or cancel'}
                className="w-12 h-12 rounded-full bg-accent text-on-accent flex items-center justify-center shrink-0 hover:brightness-95 disabled:opacity-50"
              >
                <Mic className="w-6 h-6" aria-hidden="true" />
              </button>
              <div>
                <p className="font-label text-label-lg text-on-accent-tint">{t.confirm.voiceConfirmTitle}</p>
                <p className="font-body text-body-md text-on-surface">{t.confirm.voiceConfirmPrompt}</p>
              </div>
            </div>
            {isListening && (
              <span className="hidden sm:inline font-label text-label-md text-on-accent-tint">
                Listening...
              </span>
            )}
          </div>

          {/* Touch Action Buttons */}
          <footer className="flex flex-col sm:flex-row items-center justify-between gap-sm pt-md border-t border-border">
            <div className="flex items-center gap-sm w-full sm:w-auto">
              <button
                type="button"
                disabled={submitting}
                onClick={handleCancel}
                className="flex-1 sm:flex-none inline-flex items-center justify-center min-h-[48px] px-lg rounded-md bg-surface text-on-error-tint border border-border-strong font-label text-label-lg hover:bg-error-tint"
              >
                {t.confirm.cancel}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsEditing((v) => !v)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center min-h-[48px] px-lg rounded-md bg-surface text-on-surface border border-border-strong font-label text-label-lg hover:bg-surface-subtle"
              >
                {isEditing ? 'Done Editing' : t.confirm.editDetails}
              </button>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-sm min-h-[52px] px-xl rounded-md bg-accent text-on-accent font-label text-label-lg hover:brightness-95 disabled:opacity-60"
            >
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span>{submitting ? t.confirm.saving : t.confirm.confirmSave}</span>
            </button>
          </footer>
        </motion.section>
      </main>
    </div>
  );
}
