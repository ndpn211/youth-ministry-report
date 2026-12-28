import React from 'react';

interface TnsvLogoProps {
  size?: number;
}

export const TnsvLogo: React.FC<TnsvLogoProps> = ({ size = 36 }) => {
  const fontSize = Math.round(size * 0.305);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0, display: 'block' }}
      aria-label="TNSV Logo"
    >
      <defs>
        <linearGradient id="tnsv-ui-grad" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3730A3" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#tnsv-ui-grad)" />
      <rect x="2" y="2" width="60" height="60" rx="16" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      <text
        x="32"
        y="39"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="'Be Vietnam Pro', 'Inter', system-ui, -apple-system, sans-serif"
        fontSize={Math.max(16, Math.round((fontSize / size) * 64))}
        fontWeight="800"
        letterSpacing="-0.4"
      >
        TNSV
      </text>
    </svg>
  );
};
