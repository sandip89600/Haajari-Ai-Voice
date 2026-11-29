import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Zap, Target, ShieldCheck, Mic, Cpu, CheckCircle2, Database, ArrowRight } from 'lucide-react';
import { COLORS } from '../data/timeline';

export const Scene8Impact: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 103.93s -> 122.40s (554 frames)
  // 106.28s = f70, 108.66s = f142, 110.60s = f200
  // 115.46s = f346 (Voice-first accessibility architecture)
  const headerSpring = spring({ frame, fps, config: { damping: 16 } });
  const p1 = spring({ frame: Math.max(0, frame - 65), fps, config: { damping: 14 } });
  const p2 = spring({ frame: Math.max(0, frame - 135), fps, config: { damping: 14 } });
  const p3 = spring({ frame: Math.max(0, frame - 195), fps, config: { damping: 14 } });

  const archSpring = spring({ frame: Math.max(0, frame - 340), fps, config: { damping: 14 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        padding: '72px 100px 120px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div
        style={{
          textAlign: 'center',
          opacity: headerSpring,
          transform: `translateY(${interpolate(headerSpring, [0, 1], [20, 0])}px)`,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '8px 18px',
            borderRadius: 9999,
            backgroundColor: COLORS.amberTint,
            color: '#92400E',
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.06em',
            marginBottom: 14,
          }}
        >
          OUR GOAL & IMPACT
        </div>
        <h2 style={{ fontSize: 54, fontWeight: 800, color: COLORS.navy, letterSpacing: '-0.025em' }}>
          Empowering India&apos;s Construction Workforce
        </h2>
      </div>

      {/* 3 Impact Pillars */}
      <div style={{ display: 'flex', gap: 28 }}>
        {[
          {
            title: 'Reduce Admin Work',
            desc: 'Instant voice logging replaces hours of manual paperwork.',
            icon: Zap,
            color: COLORS.amber,
            bg: COLORS.amberTint,
            prog: p1,
          },
          {
            title: 'Improve Accuracy',
            desc: 'Smart confirmation and disambiguation prevent mistakes.',
            icon: Target,
            color: COLORS.navy,
            bg: '#E2E8F0',
            prog: p2,
          },
          {
            title: 'Transparent Wages',
            desc: 'Clear, verifiable attendance and advance records for every worker.',
            icon: ShieldCheck,
            color: COLORS.success,
            bg: COLORS.successTint,
            prog: p3,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              style={{
                flex: 1,
                opacity: card.prog,
                transform: `translateY(${interpolate(card.prog, [0, 1], [32, 0])}px)`,
                backgroundColor: COLORS.white,
                border: `2px solid ${COLORS.border}`,
                borderRadius: 22,
                padding: '32px 28px',
                boxShadow: '0 16px 40px rgba(15, 23, 42, 0.06)',
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  backgroundColor: card.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 20,
                }}
              >
                <Icon size={32} color={card.color} />
              </div>
              <h3 style={{ fontSize: 28, fontWeight: 800, color: COLORS.navy }}>{card.title}</h3>
              <p style={{ fontSize: 20, color: COLORS.textSecondary, marginTop: 10, lineHeight: 1.45 }}>
                {card.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Voice-First Accessibility Architecture Bar */}
      <div
        style={{
          opacity: archSpring,
          transform: `translateY(${interpolate(archSpring, [0, 1], [24, 0])}px)`,
          backgroundColor: COLORS.navy,
          borderRadius: 20,
          padding: '26px 40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: COLORS.white,
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.18)',
        }}
      >
        {[
          { label: 'Voice Primary Interface', sub: 'Hindi · Marathi · English', icon: Mic },
          { label: 'Multilingual AI Parser', sub: 'Extracts Worker & Amount', icon: Cpu },
          { label: 'Smart Confirmation', sub: 'Zero Accidental Writes', icon: CheckCircle2 },
          { label: 'Digital Ledger', sub: 'Attendance & Wages', icon: Database },
        ].map((step, i, arr) => {
          const Icon = step.icon;
          return (
            <React.Fragment key={step.label}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    backgroundColor: 'rgba(245, 158, 11, 0.16)',
                    border: `1px solid ${COLORS.amber}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={26} color={COLORS.amber} />
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700 }}>{step.label}</div>
                  <div style={{ fontSize: 15, color: '#94A3B8' }}>{step.sub}</div>
                </div>
              </div>
              {i < arr.length - 1 && <ArrowRight size={24} color={COLORS.amber} />}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
