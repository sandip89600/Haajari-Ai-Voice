import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Mic, CheckCircle2, Circle, AudioWaveform, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';

const LANG_OPTIONS = [
  { code: 'en', label: 'English', display: 'English', isDevanagari: false },
  { code: 'hi', label: 'हिंदी (Hindi)', display: 'हिंदी', isDevanagari: true },
  { code: 'mr', label: 'मराठी (Marathi)', display: 'मराठी', isDevanagari: true },
];

export function WelcomePage() {
  const { lang, setLang, t, user } = useApp();
  const navigate = useNavigate();

  const currentLangLabel = LANG_OPTIONS.find((l) => l.code === lang)?.label || 'English';

  return (
    <div className="min-h-screen flex flex-col justify-between px-md py-xl lg:px-xl bg-background text-on-background">
      {/* Top Brand Header */}
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-compact">
          <BrandLogo size={48} />
          <div>
            <p className="font-headline text-headline-md text-on-background">{t.brand}</p>
            <p className="font-label text-label-md text-text-muted">{t.tagline}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate(user ? '/' : '/login')}
          className="font-label text-label-md px-md py-xs rounded-full bg-surface border border-border text-on-surface hover:bg-surface-subtle"
        >
          {user ? 'Dashboard' : 'Sign In'}
        </button>
      </header>

      {/* Main Onboarding Card */}
      <main className="max-w-4xl w-full mx-auto my-xl">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="bg-surface border border-border rounded-lg p-lg lg:p-xl flex flex-col gap-lg shadow-sm"
        >
          <div className="flex flex-col gap-sm text-center max-w-xl mx-auto">
            <div className="mx-auto w-16 h-16 rounded-full bg-accent-tint text-on-accent-tint flex items-center justify-center mb-xs">
              <Mic className="w-8 h-8" aria-hidden="true" />
            </div>
            <h1 className="font-display text-display-lg text-on-surface text-balance">
              {t.welcome.headline}
            </h1>
            <p className="font-body text-body-lg text-text-secondary text-pretty">
              {t.welcome.subhead}
            </p>
          </div>

          {/* Language Selection Cards */}
          <div className="flex flex-col gap-sm">
            <h2 className="font-label text-label-lg text-text-secondary">
              {t.welcome.chooseLang}
            </h2>
            <div
              className="grid grid-cols-1 sm:grid-cols-3 gap-md"
              role="radiogroup"
              aria-label="Select Language"
            >
              {LANG_OPTIONS.map((opt) => {
                const isSelected = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setLang(opt.code)}
                    className={`text-left border-2 rounded-lg p-lg flex items-center justify-between gap-sm min-h-[80px] transition-colors duration-state-change ${
                      isSelected
                        ? 'bg-accent-tint border-accent'
                        : 'bg-surface border-border hover:border-border-strong'
                    }`}
                  >
                    <span
                      className={
                        opt.isDevanagari
                          ? 'font-devanagari text-devanagari-lg text-on-surface'
                          : 'font-headline text-headline-md text-on-surface'
                      }
                    >
                      {opt.display}
                    </span>
                    {isSelected ? (
                      <CheckCircle2 className="w-6 h-6 text-on-accent-tint shrink-0" aria-hidden="true" />
                    ) : (
                      <Circle className="w-6 h-6 text-border-strong shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Microphone Permission Explanation */}
          <div className="bg-surface-subtle border border-border rounded-DEFAULT p-md flex items-start gap-compact">
            <AudioWaveform className="w-5 h-5 text-on-surface-subtle shrink-0 mt-xs" aria-hidden="true" />
            <div className="flex flex-col gap-xs">
              <p className="font-label text-label-lg text-on-surface">{t.welcome.micTitle}</p>
              <p className="font-body text-body-md text-text-secondary">{t.welcome.micDesc}</p>
            </div>
          </div>

          {/* Primary CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-md pt-sm">
            <p className="font-body text-body-md text-text-secondary">
              {t.welcome.selected}: <strong className="text-on-surface">{currentLangLabel}</strong>
            </p>
            <button
              type="button"
              onClick={() => navigate(user ? '/' : '/login')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-sm min-h-[52px] px-xl py-compact rounded-md bg-accent text-on-accent font-label text-label-lg hover:brightness-95 active:scale-[0.98] transition-all"
            >
              <span>{t.welcome.getStarted}</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </motion.section>
      </main>

      {/* Footer */}
      <footer className="max-w-3xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-sm text-text-muted">
        <p className="font-label text-label-md">{t.poweredBy}</p>
        <p className="font-label text-label-md">Build for Bharat — Livelihoods &amp; Small Business</p>
      </footer>
    </div>
  );
}
