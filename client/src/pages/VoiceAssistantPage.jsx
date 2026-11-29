import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Mic,
  Square,
  Languages,
  AudioWaveform,
  Pencil,
  RotateCcw,
  ArrowRight,
  AlertTriangle,
  MicOff,
  Loader2,
  Volume2,
} from 'lucide-react';
import { formatINR } from '@haajari/shared';
import { useApp } from '../context/AppContext.jsx';
import { LANGUAGES } from '../i18n/dictionaries.js';
import { dataService } from '../services/dataService.js';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';

const SAMPLE_COMMANDS = [
  { lang: 'Hindi', locale: 'hi-IN', text: 'आज सुरेश की हाजिरी लगाओ।' },
  { lang: 'Marathi', locale: 'mr-IN', text: 'आज सुरेशची हजेरी लावा.' },
  { lang: 'English', locale: 'en-IN', text: 'Mark Amit present today.' },
  { lang: 'Combined (Hindi)', locale: 'hi-IN', text: 'आज रमेश की हाजिरी लगाओ और 500 रुपये एडवांस दर्ज करो।' },
];

export function VoiceAssistantPage() {
  const { t, lang, activeSite, businessDate, setPendingPreview, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [speechLocale, setSpeechLocale] = useState(LANGUAGES[lang]?.locale || 'hi-IN');
  const [transcript, setTranscript] = useState(
    location.state?.presetTranscript || ''
  );
  const [manualOpen, setManualOpen] = useState(Boolean(location.state?.presetTranscript));
  const [uiState, setUiState] = useState('idle'); // idle | listening | processing | clarification | query_result | error
  const [clarification, setClarification] = useState(null);
  const [queryResult, setQueryResult] = useState(null);

  const { speak } = useSpeechSynthesis();

  const handleAnalyze = async (rawText, selectedWorkerId = null) => {
    const cleaned = (rawText || '').trim();
    if (!cleaned) {
      setClarification({
        clarificationType: 'unclear_command',
        message: t.voice.clarify.empty,
      });
      setUiState('clarification');
      return;
    }

    if (!activeSite?.id) {
      showToast('Please create or select a construction site first.', 'error');
      return;
    }

    setUiState('processing');
    setClarification(null);
    setQueryResult(null);

    try {
      const res = await dataService.parseCommand({
        transcript: cleaned,
        locale: speechLocale,
        siteId: activeSite.id,
        selectedWorkerId,
        date: businessDate,
      });

      if (res.status === 'preview') {
        setPendingPreview({
          ...res,
          transcript: cleaned,
        });
        navigate('/confirm');
        return;
      }

      if (res.status === 'query') {
        setQueryResult(res);
        setUiState('query_result');
        speak(res.answerText, speechLocale);
        return;
      }

      if (res.status === 'clarification') {
        const keyMap = {
          duplicate_worker: t.voice.clarify.duplicateWorker,
          unknown_worker: t.voice.clarify.unknownWorker,
          missing_amount: t.voice.clarify.missingAmount,
          unclear_command: t.voice.clarify.unclearCommand,
        };
        setClarification({
          ...res,
          message:
            res.messageKey === 'voice.clarify.negativeAmount'
              ? t.voice.clarify.negativeAmount
              : keyMap[res.clarificationType] || t.voice.clarify.unclearCommand,
        });
        setUiState('clarification');
      }
    } catch (err) {
      showToast(err.message || 'Failed to parse command', 'error');
      setUiState('error');
    }
  };

  const {
    isSupported,
    isListening,
    interimTranscript,
    errorCode,
    setErrorCode,
    start,
    stop,
  } = useSpeechRecognition({
    lang: speechLocale,
    onFinalResult: (finalText) => {
      setTranscript(finalText);
      handleAnalyze(finalText);
    },
  });

  useEffect(() => {
    if (isListening) {
      setUiState('listening');
    } else if (errorCode) {
      setUiState('error');
    }
  }, [isListening, errorCode]);

  const toggleMic = () => {
    if (isListening) {
      stop();
      setUiState('idle');
      return;
    }
    setClarification(null);
    setQueryResult(null);
    setErrorCode(null);
    const started = start(speechLocale);
    if (!started) {
      setUiState('error');
    }
  };

  const displayTranscript = interimTranscript || transcript;

  const micErrorMessage = () => {
    if (!isSupported || errorCode === 'unsupported') {
      return 'Browser speech recognition is not supported here. Recommended: Chrome or Edge, or use manual text entry below.';
    }
    if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') {
      return 'Microphone permission was denied. Allow mic access in browser settings or type your command below.';
    }
    if (errorCode === 'no-speech') {
      return "I couldn't hear you clearly. Please tap the mic and speak away from machinery noise, or type instead.";
    }
    if (errorCode === 'network') {
      return 'Speech recognition network error. Check your internet connection or use manual text entry.';
    }
    return 'Microphone session interrupted. Please retry or use manual text entry.';
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background text-on-background">
      {/* Task Flow Header */}
      <header className="bg-surface border-b border-border px-md lg:px-xl py-compact flex items-center justify-between gap-md">
        <div className="flex items-center gap-compact">
          <Link
            to="/"
            aria-label="Back to Dashboard"
            className="inline-flex items-center justify-center w-12 h-12 rounded-md border border-border bg-surface text-on-surface hover:bg-surface-subtle"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>
          <div>
            <h1 className="font-headline text-headline-md text-on-surface">{t.brand}</h1>
            <p className="font-label text-label-md text-text-muted">
              {activeSite?.name || 'No site selected'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-sm">
          <span
            aria-live="polite"
            className={`inline-flex items-center gap-xs px-compact py-xs rounded-full font-label text-label-md ${
              isListening
                ? 'bg-accent-tint text-on-accent-tint'
                : isSupported
                ? 'bg-success-tint text-on-success-tint'
                : 'bg-error-tint text-on-error-tint'
            }`}
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span>{isListening ? t.voice.micListening : isSupported ? t.voice.micReady : 'Manual Mode'}</span>
          </span>

          <div className="inline-flex items-center gap-xs min-h-[44px] px-compact rounded-DEFAULT border border-border bg-surface">
            <Languages className="w-4 h-4 text-text-secondary" aria-hidden="true" />
            <select
              aria-label="Speech recognition language"
              value={speechLocale}
              onChange={(e) => setSpeechLocale(e.target.value)}
              className="bg-transparent font-label text-label-md text-on-surface focus:outline-none cursor-pointer"
            >
              <option value="hi-IN">हिंदी (hi-IN)</option>
              <option value="mr-IN">मराठी (mr-IN)</option>
              <option value="en-IN">English (en-IN)</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main Voice Interaction Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-md py-lg lg:py-xl flex flex-col items-center justify-center gap-lg">
        <div className="text-center flex flex-col gap-xs">
          <h2 className="font-display text-display-lg text-on-background text-balance">
            {t.voice.title}
          </h2>
          <p className="font-body text-body-lg text-text-secondary">{t.voice.subtitle}</p>
        </div>

        {/* Central Microphone Orb */}
        <div className="relative flex flex-col items-center justify-center py-sm">
          <div className="relative flex items-center justify-center w-44 h-44">
            {isListening && (
              <motion.div
                animate={{ scale: [1, 1.15, 1], opacity: [0.45, 0.15, 0.45] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full bg-accent-ring"
              />
            )}
            <div className="absolute inset-4 rounded-full bg-accent-tint border border-accent/40" />
            <button
              type="button"
              onClick={toggleMic}
              aria-label={isListening ? 'Stop Listening' : 'Tap to Speak'}
              className="relative z-10 w-28 h-28 rounded-full bg-accent text-on-accent shadow-md flex items-center justify-center hover:brightness-95 active:scale-95 transition-transform"
            >
              {uiState === 'processing' ? (
                <Loader2 className="w-11 h-11 animate-spin" aria-hidden="true" />
              ) : isListening ? (
                <Square className="w-10 h-10 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="w-12 h-12" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex flex-col items-center gap-sm mt-xs" aria-live="polite">
            {isListening && (
              <div className="flex items-center gap-xs h-6" aria-label="Listening indicator">
                {[12, 20, 24, 16, 24, 12].map((h, i) => (
                  <motion.span
                    key={i}
                    animate={{ height: [h * 0.5, h, h * 0.5] }}
                    transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.1 }}
                    className="w-1.5 rounded-full bg-accent"
                  />
                ))}
              </div>
            )}
            <p className="font-label text-label-lg text-on-accent-tint">
              {uiState === 'processing'
                ? t.voice.processingLabel
                : isListening
                ? t.voice.listeningLabel
                : t.voice.idleLabel}
            </p>
          </div>
        </div>

        {/* Error / Unclear Audio Banner */}
        {uiState === 'error' && (
          <div
            role="alert"
            className="w-full bg-error-tint border border-error/30 rounded-lg p-md flex flex-col sm:flex-row sm:items-center justify-between gap-md"
          >
            <div className="flex items-start gap-compact">
              <MicOff className="w-5 h-5 text-on-error-tint shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-label text-label-lg text-on-error-tint">Microphone / Recognition Issue</p>
                <p className="font-body text-body-md text-on-surface">{micErrorMessage()}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setManualOpen(true);
                setErrorCode(null);
                setUiState('idle');
              }}
              className="min-h-[44px] px-md rounded-md bg-primary text-on-primary font-label text-label-md shrink-0"
            >
              {t.voice.typeInstead}
            </button>
          </div>
        )}

        {/* Clarification / Duplicate Worker Disambiguation */}
        {uiState === 'clarification' && clarification && (
          <section className="w-full bg-accent-tint border-2 border-accent rounded-lg p-lg flex flex-col gap-md">
            <div className="flex items-start gap-compact">
              <AlertTriangle className="w-6 h-6 text-on-accent-tint shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-headline text-headline-md text-on-surface">Clarification Needed</h3>
                <p className="font-body text-body-md text-on-surface">{clarification.message}</p>
              </div>
            </div>

            {clarification.clarificationType === 'duplicate_worker' &&
              Array.isArray(clarification.candidates) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                  {clarification.candidates.map((cand) => (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => handleAnalyze(transcript, cand.id)}
                      className="p-md rounded-DEFAULT bg-surface border border-border hover:border-primary text-left flex items-center justify-between"
                    >
                      <div>
                        <p className="font-label text-label-lg text-on-surface">{cand.name}</p>
                        <p className="font-label text-label-md text-text-muted">
                          {cand.profession} · {cand.id} · {formatINR(cand.dailyWagePaise)}/day
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-on-surface" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
          </section>
        )}

        {/* Read-only Query Result */}
        {uiState === 'query_result' && queryResult && (
          <section className="w-full bg-primary text-on-primary rounded-lg p-lg flex flex-col gap-md">
            <div className="flex items-center justify-between gap-md">
              <span className="font-label text-label-md text-accent-ring">Read-only Summary (No Changes Saved)</span>
              <button
                type="button"
                onClick={() => speak(queryResult.answerText, speechLocale)}
                className="inline-flex items-center gap-xs px-compact py-xs rounded-full bg-accent text-on-accent font-label text-label-md"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Replay</span>
              </button>
            </div>
            <p className="font-headline text-headline-md text-on-primary">{queryResult.answerText}</p>
            {queryResult.metrics && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-sm text-center">
                <div className="bg-surface/10 rounded-DEFAULT p-sm">
                  <p className="font-label text-label-md text-accent-ring">Present</p>
                  <p className="font-headline text-headline-md tabular-nums">{queryResult.metrics.presentCount}</p>
                </div>
                <div className="bg-surface/10 rounded-DEFAULT p-sm">
                  <p className="font-label text-label-md text-accent-ring">Half Day</p>
                  <p className="font-headline text-headline-md tabular-nums">{queryResult.metrics.halfDayCount}</p>
                </div>
                <div className="bg-surface/10 rounded-DEFAULT p-sm">
                  <p className="font-label text-label-md text-accent-ring">Absent</p>
                  <p className="font-headline text-headline-md tabular-nums">{queryResult.metrics.absentCount}</p>
                </div>
                <div className="bg-surface/10 rounded-DEFAULT p-sm">
                  <p className="font-label text-label-md text-accent-ring">Not Marked</p>
                  <p className="font-headline text-headline-md tabular-nums">{queryResult.metrics.notMarkedCount}</p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Recognized Voice Transcript Card */}
        <section className="w-full bg-surface border-2 border-accent rounded-lg p-lg flex flex-col gap-md shadow-sm">
          <div className="flex items-center justify-between gap-sm flex-wrap">
            <span className="inline-flex items-center gap-xs font-label text-label-md text-on-accent-tint bg-accent-tint px-compact py-xs rounded-full">
              <AudioWaveform className="w-4 h-4" aria-hidden="true" />
              <span>{t.voice.liveTranscript} ({speechLocale})</span>
            </span>
            <div className="flex items-center gap-sm">
              <button
                type="button"
                onClick={() => setManualOpen((v) => !v)}
                className="inline-flex items-center gap-xs min-h-[40px] px-compact rounded-DEFAULT border border-border text-text-secondary hover:bg-surface-subtle font-label text-label-md"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
                <span>{t.voice.edit}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTranscript('');
                  setClarification(null);
                  setQueryResult(null);
                  setUiState('idle');
                }}
                className="inline-flex items-center gap-xs min-h-[40px] px-compact rounded-DEFAULT border border-border text-text-secondary hover:bg-surface-subtle font-label text-label-md"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{t.voice.retry}</span>
              </button>
            </div>
          </div>

          <p className="font-devanagari text-devanagari-lg text-on-surface min-h-[32px]">
            {displayTranscript ? `“${displayTranscript}”` : 'Tap the microphone or type a command below...'}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-md pt-sm border-t border-border">
            <button
              type="button"
              onClick={() => setManualOpen((v) => !v)}
              className="font-label text-label-lg text-text-secondary hover:text-on-surface underline min-h-[44px]"
            >
              {t.voice.typeInstead}
            </button>
            <button
              type="button"
              disabled={!displayTranscript.trim() || uiState === 'processing'}
              onClick={() => handleAnalyze(displayTranscript)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-sm min-h-[52px] px-xl py-compact rounded-md bg-accent text-on-accent font-label text-label-lg hover:brightness-95 disabled:opacity-50"
            >
              <span>{t.voice.reviewDetails}</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Editable / Manual Fallback Input (also supports external desktop dictation like Wispr Flow) */}
          {manualOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAnalyze(transcript);
              }}
              className="pt-sm flex flex-col sm:flex-row gap-sm"
            >
              <input
                type="text"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Type or dictate command (e.g. Suresh ka 500 rupees advance add karo)"
                aria-label="Editable command transcript"
                className="flex-1 min-h-[48px] px-md rounded-DEFAULT border border-border-strong font-devanagari text-devanagari-md text-on-surface"
              />
              <button
                type="submit"
                className="min-h-[48px] px-lg rounded-md bg-primary text-on-primary inline-flex items-center justify-center font-label text-label-lg"
              >
                {t.voice.submitText}
              </button>
            </form>
          )}
        </section>

        {/* Example Multilingual Commands */}
        <section className="w-full flex flex-col gap-sm">
          <h3 className="font-label text-label-md text-text-muted uppercase tracking-wide">
            {t.voice.trySaying}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            {SAMPLE_COMMANDS.map((sample) => (
              <button
                key={sample.text}
                type="button"
                onClick={() => {
                  setSpeechLocale(sample.locale);
                  setTranscript(sample.text);
                  setManualOpen(true);
                  setClarification(null);
                  setQueryResult(null);
                  setUiState('idle');
                }}
                className="text-left p-md rounded-DEFAULT bg-surface border border-border hover:border-accent flex flex-col gap-xs transition-colors"
              >
                <span className="font-label text-label-md text-text-muted">{sample.lang}</span>
                <span className="font-devanagari text-devanagari-md text-on-surface">
                  “{sample.text}”
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="px-md py-md text-center border-t border-border bg-surface">
        <Link
          to="/voice-states"
          className="font-label text-label-md text-text-secondary hover:text-on-surface underline"
        >
          {t.voice.viewStates}
        </Link>
      </footer>
    </div>
  );
}
