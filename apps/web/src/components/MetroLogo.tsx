'use client';

export function MetroLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="MetroVoice Pune Logo"
      className="shrink-0 drop-shadow-md"
    >
      <defs>
        <linearGradient id="mvp-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7B2CBF" />
          <stop offset="50%" stopColor="#0096C7" />
          <stop offset="100%" stopColor="#E83E8C" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" fill="url(#mvp-grad)" />
      {/* Metro train front silhouette */}
      <rect x="13" y="11" width="22" height="20" rx="6" fill="#09090B" fillOpacity="0.88" />
      {/* Windshield */}
      <rect x="16" y="14" width="16" height="7" rx="2.5" fill="#E4E4E7" />
      {/* Voice waveform inside windshield */}
      <path
        d="M19 17.5H20.5L22 15.2L24 19.8L26 15.8L27.5 17.5H29"
        stroke="#7B2CBF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Headlights */}
      <circle cx="18" cy="26.5" r="1.8" fill="#34D399" />
      <circle cx="30" cy="26.5" r="1.8" fill="#34D399" />
      {/* Rail track lines */}
      <path d="M16 33L13 38M32 33L35 38M15 36H33" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
