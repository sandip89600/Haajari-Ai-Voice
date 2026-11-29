import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CheckCircle2, Mic, Radio } from 'lucide-react';
import { VoiceWaveform } from '../components/VoiceWaveform';
import { COLORS } from '../data/timeline';

export const Scene3Solution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerSpring = spring({ frame, fps, config: { damping: 16 } });
  const micSpring = spring({ frame: Math.max(0, frame - 80), fps, config: { damping: 14 } });

  // Local frames synced to 30.20s offset:
  // Hindi 40.66s = f314, Marathi 41.12s = f328, English 42.06s = f356
  // Live demo slate 45.02s = f444
  const lang1 = spring({ frame: Math.max(0, frame - 310), fps, config: { damping: 13 } });
  const lang2 = spring({ frame: Math.max(0, frame - 328), fps, config: { damping: 13 } });
  const lang3 = spring({ frame: Math.max(0, frame - 355), fps, config: { damping: 13 } });

  const liveSlateOpacity = interpolate(frame, [415, 435], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pulse = 1 + 0.12 * Math.sin(frame * 0.14);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      {/* Main Solution Content */}
      <AbsoluteFill
        style={{
          padding: '72px 100px 120px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: 1 - liveSlateOpacity,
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
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 18px',
              borderRadius: 9999,
              backgroundColor: COLORS.successTint,
              color: COLORS.success,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: '0.06em',
              marginBottom: 14,
            }}
          >
            <CheckCircle2 size={20} />
            <span>THE SOLUTION</span>
          </div>
          <h2 style={{ fontSize: 56, fontWeight: 800, color: COLORS.navy, letterSpacing: '-0.025em' }}>
            Natural Voice Commands in Your Language
          </h2>
        </div>

        {/* Central Mic & Waveform */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
            transform: `scale(${micSpring})`,
          }}
        >
          <div
            style={{
              width: 148,
              height: 148,
              borderRadius: 9999,
              backgroundColor: COLORS.amberTint,
              border: `3px solid rgba(245, 158, 11, 0.45)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${pulse})`,
              boxShadow: '0 20px 60px rgba(245, 158, 11, 0.25)',
            }}
          >
            <div
              style={{
                width: 108,
                height: 108,
                borderRadius: 9999,
                backgroundColor: COLORS.amber,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Mic size={52} color={COLORS.navy} strokeWidth={2.4} />
            </div>
          </div>
          <VoiceWaveform bars={30} width={480} height={54} />
        </div>

        {/* 3 Language Cards */}
        <div style={{ display: 'flex', gap: 28, width: '100%' }}>
          {[
            {
              lang: 'हिंदी · Hindi',
              sample: '“आज रमेश की हाजिरी लगाओ”',
              prog: lang1,
            },
            {
              lang: 'मराठी · Marathi',
              sample: '“आज सुरेशची हजेरी लावा”',
              prog: lang2,
            },
            {
              lang: 'English',
              sample: '“Mark Amit absent today”',
              prog: lang3,
            },
          ].map((card) => (
            <div
              key={card.lang}
              style={{
                flex: 1,
                opacity: card.prog,
                transform: `translateY(${interpolate(card.prog, [0, 1], [28, 0])}px)`,
                backgroundColor: COLORS.white,
                border: `2px solid ${COLORS.border}`,
                borderRadius: 20,
                padding: '28px 28px',
                boxShadow: '0 14px 36px rgba(15, 23, 42, 0.06)',
              }}
            >
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: COLORS.amber,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 10,
                }}
              >
                {card.lang}
              </div>
              <div
                style={{
                  fontFamily: "'Noto Sans Devanagari', 'Inter', sans-serif",
                  fontSize: 26,
                  fontWeight: 700,
                  color: COLORS.navy,
                  lineHeight: 1.35,
                }}
              >
                {card.sample}
              </div>
            </div>
          ))}
        </div>
      </AbsoluteFill>

      {/* Live Demonstration Transition Slate */}
      {liveSlateOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            backgroundColor: COLORS.navy,
            opacity: liveSlateOpacity,
            justifyContent: 'center',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 24px',
              borderRadius: 9999,
              backgroundColor: 'rgba(245, 158, 11, 0.16)',
              border: '1px solid rgba(245, 158, 11, 0.5)',
              color: COLORS.amber,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            <Radio size={22} />
            <span>REAL PRODUCT WALKTHROUGH</span>
          </div>
          <h2 style={{ fontSize: 76, fontWeight: 800, color: COLORS.white, letterSpacing: '-0.03em' }}>
            Live Demonstration
          </h2>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
