import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Mic, HardHat, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { VoiceWaveform } from '../components/VoiceWaveform';
import { COLORS } from '../data/timeline';

export const Scene1Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoSpring = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const titleSpring = spring({ frame: Math.max(0, frame - 90), fps, config: { damping: 16, stiffness: 110 } });
  const subOpacity = interpolate(frame, [115, 138], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const pill1 = spring({ frame: Math.max(0, frame - 168), fps, config: { damping: 14 } });
  const pill2 = spring({ frame: Math.max(0, frame - 193), fps, config: { damping: 14 } });
  const pill3 = spring({ frame: Math.max(0, frame - 270), fps, config: { damping: 14 } });

  const ringScale = 1 + 0.14 * Math.sin(frame * 0.09);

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
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Ambient Amber glow */}
      <div
        style={{
          position: 'absolute',
          width: 720,
          height: 720,
          borderRadius: 9999,
          background: 'radial-gradient(circle, rgba(245,158,11,0.16) 0%, rgba(15,23,42,0) 70%)',
          transform: `scale(${ringScale})`,
        }}
      />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 28,
          zIndex: 2,
          paddingBottom: 60,
        }}
      >
        <div
          style={{
            transform: `scale(${logoSpring})`,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: 156,
              height: 156,
              borderRadius: 40,
              border: '2px solid rgba(245, 158, 11, 0.28)',
              transform: `scale(${ringScale})`,
            }}
          />
          <BrandLogo size={118} withBorder />
        </div>

        <div
          style={{
            textAlign: 'center',
            transform: `translateY(${interpolate(titleSpring, [0, 1], [28, 0])}px)`,
            opacity: titleSpring,
          }}
        >
          <h1
            style={{
              fontSize: 82,
              fontWeight: 800,
              color: COLORS.white,
              letterSpacing: '-0.03em',
              lineHeight: 1.05,
            }}
          >
            Haajari <span style={{ color: COLORS.amber }}>Voice AI</span>
          </h1>
          <p
            style={{
              marginTop: 14,
              fontSize: 30,
              fontWeight: 600,
              color: '#CBD5E1',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              opacity: subOpacity,
            }}
          >
            Speak. Manage. Build.
          </p>
        </div>

        <div style={{ opacity: subOpacity }}>
          <VoiceWaveform bars={28} width={420} height={46} />
        </div>

        {/* Synchronized Feature Pills */}
        <div style={{ display: 'flex', gap: 18, marginTop: 8 }}>
          {[
            { label: 'Voice-First', icon: Mic, prog: pill1 },
            { label: 'Construction Workforce', icon: HardHat, prog: pill2 },
            { label: 'Designed for Bharat', icon: Sparkles, prog: pill3 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                style={{
                  opacity: item.prog,
                  transform: `translateY(${interpolate(item.prog, [0, 1], [18, 0])}px)`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '12px 22px',
                  borderRadius: 9999,
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  color: COLORS.white,
                  fontSize: 22,
                  fontWeight: 600,
                }}
              >
                <Icon size={22} color={COLORS.amber} />
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
