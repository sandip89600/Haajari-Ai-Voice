import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CheckCircle2, UserCheck, IndianRupee, LayoutDashboard } from 'lucide-react';
import { BrowserFrame } from '../components/BrowserFrame';
import { COLORS } from '../data/timeline';

export const Scene5LiveDemo2: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Offset 59.10s:
  // 0..328 = Smart Confirmation (/confirm)
  // 328..415 = Success (/success)
  // 415..516 = Updated Dashboard (/)
  const phase = frame < 328 ? 'confirm' : frame < 415 ? 'success' : 'updated';

  // Callout springs on /confirm
  const c1 = spring({ frame: Math.max(0, frame - 60), fps, config: { damping: 14 } }); // Worker
  const c2 = spring({ frame: Math.max(0, frame - 145), fps, config: { damping: 14 } }); // Status
  const c3 = spring({ frame: Math.max(0, frame - 215), fps, config: { damping: 14 } }); // Advance

  const cursorX = interpolate(frame, [245, 295], [740, 1005], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const cursorY = interpolate(frame, [245, 295], [420, 585], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const clicking = frame >= 298 && frame <= 322;

  const updatedBadge = spring({ frame: Math.max(0, frame - 430), fps, config: { damping: 14 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.navy,
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 56,
      }}
    >
      {/* Top context pill */}
      <div
        style={{
          position: 'absolute',
          top: 28,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 20px',
          borderRadius: 9999,
          backgroundColor: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.16)',
          color: COLORS.white,
          fontSize: 18,
          fontWeight: 600,
          zIndex: 20,
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: 99,
            backgroundColor: phase === 'confirm' ? COLORS.amber : COLORS.success,
          }}
        />
        <span>
          {phase === 'confirm'
            ? 'Smart Confirmation · Review Before Saving'
            : phase === 'success'
            ? 'Record Saved · Spoken & Visual Confirmation'
            : 'Dashboard Updated · Live KPIs'}
        </span>
      </div>

      {phase === 'confirm' && (
        <div style={{ position: 'relative' }}>
          <BrowserFrame
            imageFile="07_smart_confirmation.png"
            urlLabel="localhost:5173/confirm"
            scale={interpolate(frame, [0, 328], [1, 1.04])}
            cursor={frame >= 240 ? { x: cursorX, y: cursorY, clicking } : undefined}
          />

          {/* Right-side Synchronized Extraction Callouts */}
          <div
            style={{
              position: 'absolute',
              right: -40,
              top: 180,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              zIndex: 40,
            }}
          >
            {[
              { label: 'Worker Identified', val: 'Ramesh Kumar', icon: UserCheck, prog: c1, color: COLORS.navy },
              { label: 'Attendance Status', val: 'Present (₹750)', icon: CheckCircle2, prog: c2, color: COLORS.success },
              { label: 'Advance Recorded', val: '₹500', icon: IndianRupee, prog: c3, color: COLORS.amber },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  style={{
                    opacity: item.prog,
                    transform: `translateX(${interpolate(item.prog, [0, 1], [36, 0])}px)`,
                    backgroundColor: COLORS.white,
                    border: `2px solid ${item.color}`,
                    borderRadius: 14,
                    padding: '14px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    boxShadow: '0 18px 40px rgba(15, 23, 42, 0.28)',
                    minWidth: 290,
                  }}
                >
                  <Icon size={26} color={item.color} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: COLORS.textMuted, textTransform: 'uppercase' }}>
                      {item.label}
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.navy }}>{item.val}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {phase === 'success' && (
        <BrowserFrame
          imageFile="08_success.png"
          urlLabel="localhost:5173/success"
          scale={interpolate(frame, [328, 415], [1, 1.05])}
        />
      )}

      {phase === 'updated' && (
        <div style={{ position: 'relative' }}>
          <BrowserFrame
            imageFile="09_dashboard_updated.png"
            urlLabel="localhost:5173/"
            scale={interpolate(frame, [415, 516], [1.02, 1.06])}
          />
          <div
            style={{
              position: 'absolute',
              right: -30,
              bottom: 120,
              opacity: updatedBadge,
              transform: `scale(${interpolate(updatedBadge, [0, 1], [0.85, 1])})`,
              backgroundColor: COLORS.success,
              color: COLORS.white,
              borderRadius: 16,
              padding: '16px 24px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              boxShadow: '0 20px 50px rgba(22, 163, 74, 0.45)',
              zIndex: 40,
            }}
          >
            <LayoutDashboard size={26} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, opacity: 0.9 }}>LIVE SYNC</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>Present: 1 · Advance: ₹500</div>
            </div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
