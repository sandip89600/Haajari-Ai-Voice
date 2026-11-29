import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, SUBTITLES } from '../data/timeline';

function renderHighlightedText(text: string, highlights: string[] = []) {
  if (!highlights.length) return text;
  const escaped = highlights.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    const isHit = highlights.some((h) => h.toLowerCase() === part.toLowerCase());
    if (isHit) {
      return (
        <span key={idx} style={{ color: COLORS.amber, fontWeight: 700 }}>
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const active = SUBTITLES.find((c) => t >= c.startSec && t <= c.endSec);
  if (!active) return null;

  const fadeIn = interpolate(t, [active.startSec, active.startSec + 0.15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(t, [active.endSec - 0.15, active.endSec], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(fadeIn, fadeOut);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 36,
        left: '50%',
        transform: 'translateX(-50%)',
        maxWidth: 1380,
        zIndex: 100,
        opacity,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 14,
          padding: '12px 26px',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
          textAlign: 'center',
        }}
      >
        <p
          style={{
            fontFamily: "'Inter', 'Noto Sans Devanagari', sans-serif",
            fontSize: 27,
            lineHeight: 1.38,
            fontWeight: 500,
            color: COLORS.white,
            letterSpacing: '-0.01em',
          }}
        >
          {renderHighlightedText(active.text, active.highlights)}
        </p>
        {active.translation && (
          <p
            style={{
              marginTop: 4,
              fontFamily: "'Inter', sans-serif",
              fontSize: 20,
              lineHeight: 1.35,
              fontWeight: 500,
              color: '#CBD5E1',
            }}
          >
            {active.translation}
          </p>
        )}
      </div>
    </div>
  );
};
