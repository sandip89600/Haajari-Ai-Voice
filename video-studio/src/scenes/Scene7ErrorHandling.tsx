import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { ShieldAlert, Users } from 'lucide-react';
import { BrowserFrame } from '../components/BrowserFrame';
import { COLORS } from '../data/timeline';

export const Scene7ErrorHandling: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 85.40s -> 103.93s (556 frames)
  // 0..68: Error Handling header
  // 68..333: Unclear command -> Clarification Needed
  // 333..556: Duplicate worker disambiguation
  const phase = frame < 68 ? 'intro' : frame < 333 ? 'unclear' : 'duplicate';

  const introSpring = spring({ frame, fps, config: { damping: 14 } });
  const shieldSpring = spring({ frame: Math.max(0, frame - 180), fps, config: { damping: 14 } });

  const cursorX = interpolate(frame, [420, 490], [720, 520], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const cursorY = interpolate(frame, [420, 490], [340, 515], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const clicking = frame >= 498 && frame <= 525;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.navy,
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 56,
      }}
    >
      {phase === 'intro' && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
            transform: `scale(${introSpring})`,
          }}
        >
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 24,
              backgroundColor: 'rgba(245, 158, 11, 0.16)',
              border: `2px solid ${COLORS.amber}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShieldAlert size={48} color={COLORS.amber} />
          </div>
          <h2 style={{ fontSize: 68, fontWeight: 800, color: COLORS.white, letterSpacing: '-0.03em' }}>
            Smart Error Handling
          </h2>
          <p style={{ fontSize: 28, color: '#CBD5E1' }}>Built for noisy construction sites</p>
        </div>
      )}

      {phase === 'unclear' && (
        <div style={{ position: 'relative' }}>
          <div
            style={{
              position: 'absolute',
              top: -54,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 20px',
              borderRadius: 9999,
              backgroundColor: 'rgba(245, 158, 11, 0.16)',
              border: `1px solid ${COLORS.amber}`,
              color: COLORS.amber,
              fontSize: 18,
              fontWeight: 700,
              zIndex: 20,
            }}
          >
            <ShieldAlert size={18} />
            <span>Noisy Environment · Clarification Requested</span>
          </div>

          <BrowserFrame
            imageFile="04_voice_unclear.png"
            urlLabel="localhost:5173/voice"
            scale={interpolate(frame, [68, 333], [1, 1.04])}
          />

          <div
            style={{
              position: 'absolute',
              right: -32,
              top: 300,
              opacity: shieldSpring,
              transform: `translateX(${interpolate(shieldSpring, [0, 1], [32, 0])}px)`,
              backgroundColor: COLORS.white,
              border: `2px solid ${COLORS.amber}`,
              borderRadius: 16,
              padding: '16px 22px',
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.3)',
              maxWidth: 300,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.amber, textTransform: 'uppercase' }}>
              Safety Guardrail
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.navy, marginTop: 4 }}>
              Zero Incorrect Saves
            </div>
            <div style={{ fontSize: 16, color: COLORS.textSecondary, marginTop: 4 }}>
              Asks to repeat instead of guessing.
            </div>
          </div>
        </div>
      )}

      {phase === 'duplicate' && (
        <div style={{ position: 'relative' }}>
          <div
            style={{
              position: 'absolute',
              top: -54,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 20px',
              borderRadius: 9999,
              backgroundColor: 'rgba(245, 158, 11, 0.16)',
              border: `1px solid ${COLORS.amber}`,
              color: COLORS.amber,
              fontSize: 18,
              fontWeight: 700,
              zIndex: 20,
            }}
          >
            <Users size={18} />
            <span>Duplicate Name Disambiguation</span>
          </div>

          <BrowserFrame
            imageFile="06_disambiguation.png"
            urlLabel="localhost:5173/voice"
            scale={interpolate(frame, [333, 556], [1, 1.05])}
            cursor={{ x: cursorX, y: cursorY, clicking }}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};
