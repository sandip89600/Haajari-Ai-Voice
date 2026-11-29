import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mic,
  AudioWaveform,
  Hourglass,
  CheckCircle2,
  Volume2,
  EarOff,
  MicOff,
} from 'lucide-react';

export function VoiceStatesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-border px-md lg:px-xl py-md flex items-center justify-between gap-md">
        <div className="flex items-center gap-compact">
          <Link
            to="/voice"
            aria-label="Back to Voice Assistant"
            className="inline-flex items-center justify-center w-11 h-11 rounded-md border border-border hover:bg-surface-subtle"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Mandatory Voice Interaction States (01–08)
            </h1>
            <p className="font-body text-body-md text-text-secondary">
              Complete state matrix for noisy construction sites and multilingual recovery.
            </p>
          </div>
        </div>
        <Link
          to="/"
          className="min-h-[44px] px-md rounded-md bg-primary text-on-primary inline-flex items-center font-label text-label-lg"
        >
          Dashboard
        </Link>
      </header>

      <main className="p-md lg:p-xl max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-md items-stretch">
        {/* State 01: Idle */}
        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col justify-between gap-md h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-text-muted">State 01</span>
            <span className="px-sm py-xs rounded-full bg-surface-subtle text-on-surface-subtle font-label text-label-md">
              Idle
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-sm py-sm">
            <div className="w-20 h-20 rounded-full bg-accent text-on-accent flex items-center justify-center shadow-sm">
              <Mic className="w-9 h-9" aria-hidden="true" />
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">Tap to Speak</h2>
            <p className="font-body text-body-md text-text-secondary">“Mark Amit present today”</p>
          </div>
          <div className="flex flex-wrap justify-center gap-xs">
            <span className="px-compact py-xs rounded-full bg-surface-subtle font-label text-label-md">
              Mark attendance
            </span>
            <span className="px-compact py-xs rounded-full bg-surface-subtle font-label text-label-md">
              Add advance
            </span>
          </div>
        </article>

        {/* State 02: Listening */}
        <article className="bg-surface border-2 border-accent rounded-lg p-lg flex flex-col justify-between gap-md h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-accent-tint">State 02</span>
            <span className="px-sm py-xs rounded-full bg-accent-tint text-on-accent-tint font-label text-label-md">
              Listening
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-sm py-sm">
            <div className="w-20 h-20 rounded-full bg-accent text-on-accent ring-8 ring-accent-ring flex items-center justify-center">
              <AudioWaveform className="w-9 h-9" aria-hidden="true" />
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">Listening to your voice...</h2>
            <p className="font-devanagari text-devanagari-md text-on-surface">“आज रमेश की हाजिरी...”</p>
          </div>
          <Link
            to="/voice"
            className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center"
          >
            Try Live in Voice AI
          </Link>
        </article>

        {/* State 03: Processing */}
        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col justify-between gap-md h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-text-muted">State 03</span>
            <span className="px-sm py-xs rounded-full bg-surface-subtle text-on-surface-subtle font-label text-label-md">
              Processing
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-sm py-sm">
            <div className="w-20 h-20 rounded-full bg-primary text-on-primary flex items-center justify-center">
              <Hourglass className="w-9 h-9" aria-hidden="true" />
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">
              Understanding your command...
            </h2>
            <p className="font-devanagari text-devanagari-md text-text-secondary">
              “आज रमेश की हाजिरी लगाओ और 500 रुपये एडवांस दर्ज करो।”
            </p>
          </div>
          <span className="text-center font-label text-label-md text-text-muted">
            Extracting worker &amp; amount
          </span>
        </article>

        {/* State 04: Confirmation */}
        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col justify-between gap-md h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-text-muted">State 04</span>
            <span className="px-sm py-xs rounded-full bg-accent-tint text-on-accent-tint font-label text-label-md">
              Confirmation
            </span>
          </div>
          <div className="flex flex-col gap-xs">
            <h2 className="font-headline text-headline-md text-on-surface">Ramesh Kumar</h2>
            <p className="font-body text-body-md text-text-secondary">Mason · Present (₹700)</p>
            <p className="font-body text-body-md text-on-surface">
              Advance: <strong className="tabular-nums">₹500</strong>
            </p>
          </div>
          <div className="flex gap-xs">
            <span className="flex-1 min-h-[44px] rounded-md border border-border-strong font-label text-label-md inline-flex items-center justify-center">
              Cancel
            </span>
            <span className="flex-1 min-h-[44px] rounded-md bg-accent text-on-accent font-label text-label-md inline-flex items-center justify-center">
              Confirm
            </span>
          </div>
        </article>

        {/* State 05: Success */}
        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col justify-between gap-md h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-success-tint">State 05</span>
            <span className="px-sm py-xs rounded-full bg-success-tint text-on-success-tint font-label text-label-md">
              Success
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-xs">
            <CheckCircle2 className="w-10 h-10 text-on-success-tint" aria-hidden="true" />
            <h2 className="font-headline text-headline-md text-on-surface">Successfully Recorded!</h2>
            <p className="font-devanagari text-devanagari-md text-text-secondary">
              “रमेश की हाजिरी दर्ज हो गई।”
            </p>
          </div>
          <div className="flex items-center justify-center gap-xs text-on-surface font-label text-label-md">
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>Playing audio reply</span>
          </div>
        </article>

        {/* State 06: Unclear Voice */}
        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col justify-between gap-md h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-accent-tint">State 06</span>
            <span className="px-sm py-xs rounded-full bg-accent-tint text-on-accent-tint font-label text-label-md">
              Unclear Audio
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-xs">
            <EarOff className="w-9 h-9 text-on-accent-tint" aria-hidden="true" />
            <h2 className="font-headline text-headline-md text-on-surface">
              I couldn&apos;t hear you clearly.
            </h2>
            <p className="font-body text-body-md text-text-secondary">
              Please try again away from machinery noise.
            </p>
          </div>
          <Link
            to="/voice"
            className="w-full min-h-[44px] rounded-md bg-accent text-on-accent font-label text-label-md inline-flex items-center justify-center"
          >
            Retry Microphone
          </Link>
        </article>

        {/* State 07: Duplicate Worker */}
        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col justify-between gap-md h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-text-muted">State 07</span>
            <span className="px-sm py-xs rounded-full bg-accent-tint text-on-accent-tint font-label text-label-md">
              Disambiguation
            </span>
          </div>
          <div className="flex flex-col gap-sm">
            <h2 className="font-headline text-headline-md text-on-surface">Which Ramesh do you mean?</h2>
            <div className="p-sm rounded-DEFAULT border border-border">
              <p className="font-label text-label-lg text-on-surface">Ramesh Kumar</p>
              <p className="font-label text-label-md text-text-muted">Mason · HM-W-001</p>
            </div>
            <div className="p-sm rounded-DEFAULT border border-border">
              <p className="font-label text-label-lg text-on-surface">Ramesh Patil</p>
              <p className="font-label text-label-md text-text-muted">Helper · HM-W-014</p>
            </div>
          </div>
          <p className="font-label text-label-md text-text-muted">Tap a worker card to continue</p>
        </article>

        {/* State 08: Network or Mic Error */}
        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col justify-between gap-md h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-error-tint">State 08</span>
            <span className="px-sm py-xs rounded-full bg-error-tint text-on-error-tint font-label text-label-md">
              Mic / Network Error
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-xs">
            <MicOff className="w-9 h-9 text-on-error-tint" aria-hidden="true" />
            <h2 className="font-headline text-headline-md text-on-surface">Microphone is blocked</h2>
            <p className="font-body text-body-md text-text-secondary">
              Allow mic access in browser settings or use manual entry. Nothing was saved.
            </p>
          </div>
          <Link
            to="/voice"
            className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-md inline-flex items-center justify-center"
          >
            Manual Input Fallback
          </Link>
        </article>
      </main>
    </div>
  );
}
