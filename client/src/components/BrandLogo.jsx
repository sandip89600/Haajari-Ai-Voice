import React from 'react';

export function BrandLogo({ size = 40 }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-md bg-primary flex items-center justify-center text-accent shrink-0"
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M5 15C5 10.0294 9.02944 6 14 6C18.9706 6 23 10.0294 23 15"
          stroke="#F59E0B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path d="M3 15H25" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M14 4V6" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="11.5" y="16.5" width="5" height="7" rx="2.5" fill="#F59E0B" />
        <path
          d="M9 20.5C9 23.2614 11.2386 25.5 14 25.5C16.7614 25.5 19 23.2614 19 20.5"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
