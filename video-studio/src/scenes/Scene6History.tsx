import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CalendarCheck, Wallet } from 'lucide-react';
import { BrowserFrame } from '../components/BrowserFrame';
import { COLORS } from '../data/timeline';

export const Scene6History: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 76.30s -> 85.40s (273 frames)
  // 0..145: Attendance Records, 145..273: Payments & Advances
  const isPayments = frame >= 145;
  const pillSpring = spring({
    frame: isPayments ? Math.max(0, frame - 145) : frame,
    fps,
    config: { damping: 14 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.navy,
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 56,
      }}
    >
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
          opacity: pillSpring,
        }}
      >
        {isPayments ? <Wallet size={18} color={COLORS.amber} /> : <CalendarCheck size={18} color={COLORS.amber} />}
        <span>{isPayments ? 'Payments & Advance History' : 'Digital Attendance Records'}</span>
      </div>

      {!isPayments ? (
        <BrowserFrame
          imageFile="10_attendance_records.png"
          urlLabel="localhost:5173/attendance"
          scale={interpolate(frame, [0, 145], [1, 1.04])}
        />
      ) : (
        <BrowserFrame
          imageFile="11_payments_history.png"
          urlLabel="localhost:5173/payments"
          scale={interpolate(frame, [145, 273], [1, 1.04])}
        />
      )}
    </AbsoluteFill>
  );
};
