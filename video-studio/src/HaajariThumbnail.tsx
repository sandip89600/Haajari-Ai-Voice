import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Mic } from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { COLORS } from './data/timeline';

export const HaajariThumbnail: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.navy,
        padding: '64px 72px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Left Column: Brand & Headline */}
      <div style={{ width: 600, zIndex: 2, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <BrandLogo size={76} withBorder />
          <div
            style={{
              padding: '8px 18px',
              borderRadius: 9999,
              backgroundColor: 'rgba(245, 158, 11, 0.18)',
              border: `1.5px solid ${COLORS.amber}`,
              color: COLORS.amber,
              fontSize: 20,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Mic size={20} />
            <span>VOICE-FIRST FOR BHARAT</span>
          </div>
        </div>

        <h1
          style={{
            fontSize: 74,
            fontWeight: 800,
            color: COLORS.white,
            lineHeight: 1.05,
            letterSpacing: '-0.03em',
          }}
        >
          Haajari <span style={{ color: COLORS.amber }}>Voice AI</span>
        </h1>

        <p style={{ fontSize: 30, fontWeight: 600, color: '#E2E8F0', lineHeight: 1.35 }}>
          Speak. Manage. Build.
        </p>

        <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
          {['हिंदी', 'मराठी', 'English'].map((l) => (
            <span
              key={l}
              style={{
                padding: '10px 20px',
                borderRadius: 12,
                backgroundColor: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.16)',
                color: COLORS.white,
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              {l}
            </span>
          ))}
        </div>
      </div>

      {/* Right Column: Real Product Preview */}
      <div
        style={{
          width: 560,
          height: 520,
          borderRadius: 22,
          overflow: 'hidden',
          border: `3px solid ${COLORS.amber}`,
          boxShadow: '0 30px 80px rgba(0, 0, 0, 0.55)',
          transform: 'rotate(-2deg)',
          zIndex: 2,
          backgroundColor: COLORS.white,
        }}
      >
        <Img
          src={staticFile('captures/09_dashboard_updated.png')}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top left' }}
        />
      </div>
    </AbsoluteFill>
  );
};
