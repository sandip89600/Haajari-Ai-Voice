import React from 'react';
import { COLORS } from '../data/timeline';

interface BrandLogoProps {
  size?: number;
  withBorder?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 96, withBorder = false }) => {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        backgroundColor: COLORS.navy,
        border: withBorder ? `2px solid rgba(245, 158, 11, 0.45)` : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 20px 50px rgba(15, 23, 42, 0.35)',
        flexShrink: 0,
      }}
    >
      <svg
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M5 15C5 10.0294 9.02944 6 14 6C18.9706 6 23 10.0294 23 15"
          stroke={COLORS.amber}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path d="M3 15H25" stroke={COLORS.amber} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M14 4V6" stroke={COLORS.amber} strokeWidth="2.2" strokeLinecap="round" />
        <rect x="11.5" y="16.5" width="5" height="7" rx="2.5" fill={COLORS.amber} />
        <path
          d="M9 20.5C9 23.2614 11.2386 25.5 14 25.5C16.7614 25.5 19 23.2614 19 20.5"
          stroke={COLORS.white}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
