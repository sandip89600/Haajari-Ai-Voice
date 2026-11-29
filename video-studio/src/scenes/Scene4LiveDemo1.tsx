import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Mic } from 'lucide-react';
import { BrowserFrame } from '../components/BrowserFrame';
import { VoiceWaveform } from '../components/VoiceWaveform';
import { COLORS } from '../data/timeline';

export const Scene4LiveDemo1: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterSpring = spring({ frame, fps, config: { damping: 16 } });

  // Phase 1: Dashboard (0..160), Phase 2: Voice Assistant (160..357)
  const showVoice = frame >= 160;
  const cursorX = interpolate(frame, [20, 125], [640, 1320], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const cursorY = interpolate(frame, [20, 125], [460, 245], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const clicking = frame >= 130 && frame <= 152;

  // Voice phase
  const voiceTranscriptActive = frame >= 235;
  const waveScale = 1 + 0.14 * Math.sin(frame * 0.25);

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
        <span style={{ width: 10, height: 10, borderRadius: 99, backgroundColor: COLORS.amber }} />
        <span>{showVoice ? 'Voice AI Assistant · Listening (hi-IN)' : 'Haajari Voice AI · Dashboard'}</span>
      </div>

      <div
        style={{
          transform: `scale(${interpolate(enterSpring, [0, 1], [0.94, 1])})`,
          opacity: enterSpring,
          position: 'relative',
        }}
      >
        {!showVoice ? (
          <BrowserFrame
            imageFile="01_dashboard_initial.png"
            urlLabel="localhost:5173/"
            scale={interpolate(frame, [0, 155], [1, 1.04])}
            cursor={{ x: cursorX, y: cursorY, clicking }}
          />
        ) : (
          <BrowserFrame
            imageFile={voiceTranscriptActive ? '05_voice_transcript.png' : '03_voice_idle.png'}
            urlLabel="localhost:5173/voice"
            scale={interpolate(frame, [160, 357], [1, 1.05])}
          >
            {/* Pulsing mic ring overlay */}
            {frame >= 180 && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 238,
                  transform: `translate(-50%, -50%) scale(${waveScale})`,
                  width: 145,
                  height: 145,
                  borderRadius: 9999,
                  border: `4px solid ${COLORS.amber}`,
                  boxShadow: '0 0 40px rgba(245, 158, 11, 0.55)',
                  pointerEvents: 'none',
                }}
              />
            )}

            {/* Live Waveform Floating Pill when speaking Hindi command */}
            {voiceTranscriptActive && (
              <div
                style={{
                  position: 'absolute',
                  right: 36,
                  top: 72,
                  backgroundColor: COLORS.navy,
                  border: `2px solid ${COLORS.amber}`,
                  borderRadius: 16,
                  padding: '14px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  boxShadow: '0 16px 40px rgba(15, 23, 42, 0.3)',
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 9999,
                    backgroundColor: COLORS.amber,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Mic size={22} color={COLORS.navy} />
                </div>
                <VoiceWaveform bars={16} width={180} height={36} />
              </div>
            )}
          </BrowserFrame>
        )}
      </div>
    </AbsoluteFill>
  );
};
