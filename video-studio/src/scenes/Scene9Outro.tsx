import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrandLogo } from '../components/BrandLogo';
import { COLORS } from '../data/timeline';

export const Scene9Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 122.40s -> 136.00s (408 frames)
  // 128.66s = f188 ("digital transformation of Bharat")
  // 132.82s = f312 ("Thank you")
  const titleSpring = spring({ frame, fps, config: { damping: 16 } });
  const logoSpring = spring({ frame: Math.max(0, frame - 140), fps, config: { damping: 14 } });
  const thanksSpring = spring({ frame: Math.max(0, frame - 305), fps, config: { damping: 14 } });

  const endFade = interpolate(frame, [382, 408], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.navy,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      <div
        style={{
          opacity: endFade,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 32,
          zIndex: 2,
          paddingBottom: 50,
        }}
      >
        <div
          style={{
            textAlign: 'center',
            opacity: titleSpring,
            transform: `translateY(${interpolate(titleSpring, [0, 1], [24, 0])}px)`,
          }}
        >
          <p
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: COLORS.amber,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              marginBottom: 12,
            }}
          >
            Built for Bharat
          </p>
          <h2 style={{ fontSize: 58, fontWeight: 800, color: COLORS.white, letterSpacing: '-0.025em' }}>
            Accessible Digital Transformation
          </h2>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: logoSpring,
            transform: `scale(${interpolate(logoSpring, [0, 1], [0.9, 1])})`,
            padding: '22px 38px',
            borderRadius: 24,
            backgroundColor: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
          }}
        >
          <BrandLogo size={88} withBorder />
          <div>
            <div style={{ fontSize: 46, fontWeight: 800, color: COLORS.white, letterSpacing: '-0.02em' }}>
              Haajari <span style={{ color: COLORS.amber }}>Voice AI</span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 600, color: '#CBD5E1', letterSpacing: '0.08em' }}>
              SPEAK. MANAGE. BUILD.
            </div>
          </div>
        </div>

        <div
          style={{
            opacity: thanksSpring,
            transform: `translateY(${interpolate(thanksSpring, [0, 1], [16, 0])}px)`,
            fontSize: 38,
            fontWeight: 700,
            color: COLORS.amber,
          }}
        >
          Thank You
        </div>
      </div>
    </AbsoluteFill>
  );
};
