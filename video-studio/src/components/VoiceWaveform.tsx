import React from 'react';
import { useCurrentFrame } from 'remotion';
import { COLORS } from '../data/timeline';

interface VoiceWaveformProps {
  bars?: number;
  width?: number;
  height?: number;
  color?: string;
  active?: boolean;
}

export const VoiceWaveform: React.FC<VoiceWaveformProps> = ({
  bars = 24,
  width = 360,
  height = 64,
  color = COLORS.amber,
  active = true,
}) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Math.max(4, Math.floor(width / (bars * 2.2))),
        width,
        height,
      }}
    >
      {Array.from({ length: bars }).map((_, i) => {
        const centerDist = Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2);
        const envelope = 1 - centerDist * 0.55;
        const wave = active
          ? 0.35 +
            0.65 *
              Math.abs(
                Math.sin(frame * 0.22 + i * 0.55) * Math.cos(frame * 0.11 - i * 0.25)
              )
          : 0.18;
        const barHeight = Math.max(6, Math.round(height * envelope * wave));
        return (
          <div
            key={i}
            style={{
              width: Math.max(4, Math.floor(width / (bars * 2))),
              height: barHeight,
              borderRadius: 9999,
              backgroundColor: color,
              opacity: 0.85 + 0.15 * envelope,
            }}
          />
        );
      })}
    </div>
  );
};
