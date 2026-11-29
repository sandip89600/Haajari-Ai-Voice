import React from 'react';
import { Img, staticFile } from 'remotion';
import { COLORS } from '../data/timeline';

interface BrowserFrameProps {
  imageFile: string;
  urlLabel?: string;
  scale?: number;
  translateX?: number;
  translateY?: number;
  cursor?: { x: number; y: number; clicking?: boolean };
  children?: React.ReactNode;
}

export const BrowserFrame: React.FC<BrowserFrameProps> = ({
  imageFile,
  urlLabel = 'haajari.voice.ai',
  scale = 1,
  translateX = 0,
  translateY = 0,
  cursor,
  children,
}) => {
  return (
    <div
      style={{
        width: 1480,
        height: 860,
        borderRadius: 20,
        backgroundColor: COLORS.white,
        border: '1px solid rgba(15, 23, 42, 0.14)',
        boxShadow: '0 30px 90px rgba(15, 23, 42, 0.25)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      {/* Minimal macOS-style browser chrome */}
      <div
        style={{
          height: 44,
          backgroundColor: '#F1F5F9',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          padding: '0 18px',
          gap: 14,
          flexShrink: 0,
          zIndex: 5,
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <span style={{ width: 12, height: 12, borderRadius: 99, backgroundColor: '#EF4444' }} />
          <span style={{ width: 12, height: 12, borderRadius: 99, backgroundColor: '#F59E0B' }} />
          <span style={{ width: 12, height: 12, borderRadius: 99, backgroundColor: '#22C55E' }} />
        </div>
        <div
          style={{
            flex: 1,
            maxWidth: 460,
            margin: '0 auto',
            height: 28,
            borderRadius: 8,
            backgroundColor: COLORS.white,
            border: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 13,
            fontWeight: 600,
            color: COLORS.textMuted,
          }}
        >
          {urlLabel}
        </div>
        <div style={{ width: 52 }} />
      </div>

      {/* Viewport */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', backgroundColor: COLORS.bg }}>
        <div
          style={{
            width: '100%',
            height: '100%',
            transform: `scale(${scale}) translate(${translateX}px, ${translateY}px)`,
            transformOrigin: 'center center',
            position: 'relative',
          }}
        >
          <Img
            src={staticFile(`captures/${imageFile}`)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top center',
            }}
          />
          {children}
        </div>

        {/* Animated Cursor */}
        {cursor && (
          <div
            style={{
              position: 'absolute',
              left: cursor.x,
              top: cursor.y,
              zIndex: 30,
              pointerEvents: 'none',
            }}
          >
            {cursor.clicking && (
              <div
                style={{
                  position: 'absolute',
                  left: -18,
                  top: -18,
                  width: 44,
                  height: 44,
                  borderRadius: 9999,
                  border: `3px solid ${COLORS.amber}`,
                  backgroundColor: 'rgba(245, 158, 11, 0.25)',
                }}
              />
            )}
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 3L19 12L12 14L9 21L5 3Z"
                fill={COLORS.navy}
                stroke={COLORS.white}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
};
