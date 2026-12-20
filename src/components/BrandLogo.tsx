import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md';
}

/**
 * Stylized AscendX+ Tech Home logo mark:
 * An ascending geometric chevron fused directly into an electric neon X+ emblem.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md' }) => {
  const isSm = size === 'sm';
  const gradId = React.useId().replace(/:/g, '');
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none">
      <svg
        width={isSm ? 34 : 42}
        height={isSm ? 26 : 32}
        viewBox="0 0 64 46"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_0_10px_rgba(0,240,255,0.48)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="42" x2="62" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00F0FF" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#FF2E93" />
          </linearGradient>
        </defs>
        {/* Dark framed badge silhouette */}
        <rect
          x="1.5"
          y="2"
          width="61"
          height="42"
          rx="11"
          fill="#090B16"
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
        />
        {/* Ascending "A" wing flowing straight into the left arm of X */}
        <path
          d="M11 33L21.5 11L32 33"
          stroke="#00F0FF"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Attached "X" cross-stroke interlocking right onto the ascending wing */}
        <path
          d="M27.5 12L44.5 34M44.5 12L27.5 34"
          stroke={`url(#${gradId})`}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Attached "+" mark tightly locked to upper-right of X */}
        <path
          d="M52 10.5V21.5M46.5 16H57.5"
          stroke="#FF2E93"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>

      <span className="flex flex-col justify-center leading-none">
        <span
          className={`font-extrabold tracking-tight text-white leading-[0.95] ${
            isSm ? 'text-[14.5px]' : 'text-[18.5px]'
          }`}
          style={{ fontFamily: 'var(--font-outfit)' }}
        >
          Ascend<span className="gradient-neon">X+</span>
        </span>
        <span className="mt-[3px] flex items-center gap-1.5">
          <span
            className={`font-bold uppercase bg-gradient-to-r from-[#00F0FF] via-[#A78BFA] to-[#FF2E93] bg-clip-text text-transparent leading-none ${
              isSm
                ? 'text-[8.5px] tracking-[0.22em]'
                : 'text-[10px] tracking-[0.26em]'
            }`}
            style={{ fontFamily: 'var(--font-outfit)' }}
          >
            Tech&nbsp;Home
          </span>
          <span
            className={`rounded-full bg-gradient-to-r from-[#00F0FF] via-[#8B5CF6] to-[#FF2E93] opacity-85 ${
              isSm ? 'h-[1.5px] w-4' : 'h-[1.5px] w-6'
            }`}
            aria-hidden="true"
          />
        </span>
      </span>
    </span>
  );
};
