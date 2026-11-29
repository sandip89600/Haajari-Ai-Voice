import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { AlertTriangle, FileWarning, IndianRupee, Clock, XCircle } from 'lucide-react';
import { COLORS } from '../data/timeline';

export const Scene2Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerSpring = spring({ frame, fps, config: { damping: 16 } });
  const bookSpring = spring({ frame: Math.max(0, frame - 45), fps, config: { damping: 15 } });

  // Local frames synced to 11.10s offset:
  // 19.48s = f251, 20.54s = f283, 21.36s = f308
  // 24.12s = f390, 25.94s = f445, 27.40s = f489
  const tag1 = spring({ frame: Math.max(0, frame - 245), fps, config: { damping: 14 } });
  const tag2 = spring({ frame: Math.max(0, frame - 278), fps, config: { damping: 14 } });
  const tag3 = spring({ frame: Math.max(0, frame - 305), fps, config: { damping: 14 } });

  const err1 = spring({ frame: Math.max(0, frame - 385), fps, config: { damping: 14 } });
  const err2 = spring({ frame: Math.max(0, frame - 440), fps, config: { damping: 14 } });
  const err3 = spring({ frame: Math.max(0, frame - 485), fps, config: { damping: 14 } });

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
      {/* Header */}
      <div
        style={{
          opacity: headerSpring,
          transform: `translateY(${interpolate(headerSpring, [0, 1], [20, 0])}px)`,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            alignSelf: 'flex-start',
            padding: '8px 18px',
            borderRadius: 9999,
            backgroundColor: COLORS.errorTint,
            color: COLORS.error,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.06em',
          }}
        >
          <AlertTriangle size={20} />
          <span>THE PROBLEM</span>
        </div>
        <h2 style={{ fontSize: 54, fontWeight: 800, color: COLORS.navy, letterSpacing: '-0.025em' }}>
          Paper Registers Slow Down Construction Sites
        </h2>
      </div>

      {/* Main Split Visual */}
      <div style={{ display: 'flex', gap: 56, alignItems: 'center', flex: 1 }}>
        {/* Left: Illustrated Messy Paper Muster Roll */}
        <div
          style={{
            flex: 1,
            opacity: bookSpring,
            transform: `translateX(${interpolate(bookSpring, [0, 1], [-40, 0])}px)`,
            backgroundColor: '#FFFBEB',
            border: '2px solid #FDE68A',
            borderRadius: 20,
            padding: 36,
            boxShadow: '0 24px 60px rgba(15, 23, 42, 0.08)',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: '#92400E' }}>
              Site Muster Roll (Paper Register)
            </span>
            <span style={{ fontSize: 16, fontWeight: 600, color: COLORS.error }}>Manual Entry</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { name: 'Ramesh', att: 'P / ? ', adv: '₹500 (crossed)', strike: true },
              { name: 'Suresh', att: 'A / P', adv: '₹300 ?', strike: true },
              { name: 'Amit', att: 'Half?', adv: 'Missing entry', strike: false },
              { name: 'Manoj', att: 'P', adv: '₹200 + ₹400?', strike: true },
            ].map((row, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 18px',
                  borderRadius: 10,
                  backgroundColor: 'rgba(255,255,255,0.75)',
                  borderBottom: '1px dashed #CBD5E1',
                  fontSize: 20,
                  color: COLORS.navy,
                }}
              >
                <span style={{ fontWeight: 600, width: 120 }}>{row.name}</span>
                <span
                  style={{
                    color: COLORS.error,
                    textDecoration: row.strike ? 'line-through' : 'none',
                    fontWeight: 600,
                  }}
                >
                  {row.att}
                </span>
                <span style={{ color: '#B45309', fontWeight: 600 }}>{row.adv}</span>
              </div>
            ))}
          </div>

          {/* Tracked Items Pills */}
          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            {[
              { label: 'Attendance', prog: tag1 },
              { label: 'Wages', prog: tag2 },
              { label: 'Advance Payments', prog: tag3 },
            ].map((t) => (
              <div
                key={t.label}
                style={{
                  opacity: t.prog,
                  transform: `scale(${interpolate(t.prog, [0, 1], [0.85, 1])})`,
                  padding: '8px 16px',
                  borderRadius: 10,
                  backgroundColor: COLORS.navy,
                  color: COLORS.white,
                  fontSize: 18,
                  fontWeight: 600,
                }}
              >
                {t.label}
              </div>
            ))}
          </div>
        </div>

        {/* Right: 3 Pain Point Cards */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 22 }}>
          {[
            {
              title: 'Inaccurate Records',
              desc: 'Missing entries, overwritten logs, and illegible handwriting.',
              icon: FileWarning,
              prog: err1,
            },
            {
              title: 'Payment Disputes',
              desc: 'Mismatched daily wages and forgotten advance deductions.',
              icon: IndianRupee,
              prog: err2,
            },
            {
              title: 'Unnecessary Admin Work',
              desc: 'Hours wasted tallying registers instead of managing the site.',
              icon: Clock,
              prog: err3,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                style={{
                  opacity: item.prog,
                  transform: `translateX(${interpolate(item.prog, [0, 1], [40, 0])}px)`,
                  backgroundColor: COLORS.white,
                  border: `2px solid rgba(220, 38, 38, 0.22)`,
                  borderRadius: 18,
                  padding: '24px 28px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  boxShadow: '0 12px 32px rgba(15, 23, 42, 0.06)',
                }}
              >
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 14,
                    backgroundColor: COLORS.errorTint,
                    color: COLORS.error,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={30} />
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: 26, fontWeight: 700, color: COLORS.navy }}>{item.title}</h3>
                  <p style={{ fontSize: 19, color: COLORS.textSecondary, marginTop: 4 }}>{item.desc}</p>
                </div>
                <XCircle size={28} color={COLORS.error} />
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
