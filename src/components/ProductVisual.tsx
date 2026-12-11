import { useState } from 'react';

interface ProductVisualProps {
  image?: string;
  visualKey?: string;
  alt: string;
  className?: string;
}

export function ProductVisual({
  image,
  visualKey,
  alt,
  className = 'w-full h-full',
}: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  if (image && !failed) {
    return (
      <img
        src={image}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} object-cover transition-transform duration-300 group-hover:scale-[1.03]`}
      />
    );
  }

  // Domain-native crisp SVG editorial artwork for secondary products & resilient fallback
  const palettes: Record<string, { bg: string; accent: string; secondary: string; label: string }> = {
    tetra: { bg: '#052238', accent: '#06B6D4', secondary: '#EF4444', label: 'Cardinal Shoal' },
    guppy: { bg: '#07273E', accent: '#F97316', secondary: '#38BDF8', label: 'Koi Livebearer' },
    angel: { bg: '#062033', accent: '#CBD5E1', secondary: '#0EA5A4', label: 'Veil Angelfish' },
    flowerhorn: { bg: '#081D31', accent: '#E11D48', secondary: '#2DD4BF', label: 'Kamfa Specimen' },
    filter: { bg: '#EDF4F8', accent: '#0284C7', secondary: '#041B2D', label: '800 L/H Canister' },
    light: { bg: '#0B2438', accent: '#38BDF8', secondary: '#14B8A6', label: 'WRGB Full Spectrum' },
    heater: { bg: '#EDF4F8', accent: '#0EA5A4', secondary: '#041B2D', label: '100W Quartz' },
    airpump: { bg: '#EDF4F8', accent: '#0284C7', secondary: '#0D9488', label: '32 dB Dual Outlet' },
  };

  const p = palettes[visualKey || ''] || {
    bg: '#06263D',
    accent: '#0EA5A4',
    secondary: '#38BDF8',
    label: 'Aquarium World',
  };
  const isLight = p.bg.startsWith('#E') || p.bg.startsWith('#F');

  return (
    <div
      className={`${className} relative flex flex-col items-center justify-center overflow-hidden select-none`}
      style={{ backgroundColor: p.bg }}
      aria-label={alt}
    >
      <svg
        viewBox="0 0 320 240"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`glow-${visualKey || 'def'}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={p.accent} stopOpacity={isLight ? '0.18' : '0.32'} />
            <stop offset="100%" stopColor={p.bg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="240" fill={`url(#glow-${visualKey || 'def'})`} />

        {/* Subtle underwater caustics rings */}
        <circle cx="72" cy="54" r="5" stroke={p.accent} strokeOpacity="0.28" strokeWidth="1.2" />
        <circle cx="84" cy="40" r="3" stroke={p.accent} strokeOpacity="0.22" strokeWidth="1" />
        <circle cx="248" cy="64" r="6" stroke={p.secondary} strokeOpacity="0.24" strokeWidth="1.2" />
        <circle cx="262" cy="46" r="2.5" stroke={p.accent} strokeOpacity="0.3" strokeWidth="1" />

        {visualKey === 'filter' || visualKey === 'heater' || visualKey === 'airpump' || visualKey === 'light' ? (
          // Precision aquatic hardware blueprint illustration
          <g transform="translate(88, 52)">
            {visualKey === 'light' ? (
              <>
                <rect x="6" y="42" width="132" height="14" rx="4" fill="#E2EDF4" />
                <rect x="18" y="56" width="108" height="4" rx="2" fill={p.accent} />
                <path d="M24 60 L4 134 L140 134 L120 60 Z" fill={p.accent} fillOpacity="0.16" />
                <path d="M36 60 L26 134 L118 134 L108 60 Z" fill={p.secondary} fillOpacity="0.14" />
                <path d="M12 56 L12 94 M132 56 L132 94" stroke="#94B3C7" strokeWidth="2.5" strokeLinecap="round" />
              </>
            ) : visualKey === 'heater' ? (
              <>
                <rect x="58" y="8" width="28" height="122" rx="14" fill="#FFFFFF" stroke="#041B2D" strokeWidth="2.5" />
                <rect x="64" y="14" width="16" height="22" rx="4" fill="#041B2D" />
                <circle cx="72" cy="25" r="3.5" fill={p.accent} />
                <path d="M67 48 L77 56 L67 64 L77 72 L67 80 L77 88 L67 96 L77 104" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="52" y="114" width="40" height="12" rx="6" fill="#041B2D" />
              </>
            ) : visualKey === 'airpump' ? (
              <>
                <rect x="24" y="46" width="96" height="62" rx="18" fill="#FFFFFF" stroke="#041B2D" strokeWidth="2.5" />
                <circle cx="54" cy="77" r="14" stroke={p.accent} strokeWidth="2.5" />
                <circle cx="54" cy="77" r="5" fill={p.accent} />
                <rect x="82" y="64" width="22" height="6" rx="3" fill="#041B2D" />
                <rect x="82" y="76" width="16" height="6" rx="3" fill={p.secondary} />
                <path d="M120 66 C140 66 138 36 154 36" stroke={p.accent} strokeWidth="2.5" strokeLinecap="round" />
                <path d="M120 84 C144 84 146 54 160 54" stroke={p.secondary} strokeWidth="2.5" strokeLinecap="round" />
              </>
            ) : (
              <>
                <rect x="34" y="24" width="76" height="106" rx="14" fill="#FFFFFF" stroke="#041B2D" strokeWidth="2.5" />
                <rect x="34" y="24" width="76" height="28" rx="10" fill="#041B2D" />
                <rect x="46" y="66" width="52" height="14" rx="4" fill="#DCECF6" />
                <rect x="46" y="88" width="52" height="14" rx="4" fill="#BFE2F5" />
                <rect x="46" y="110" width="52" height="10" rx="4" fill={p.accent} fillOpacity="0.45" />
                <path d="M54 24 V8 H30" stroke="#041B2D" strokeWidth="3" strokeLinecap="round" />
                <path d="M90 24 V8 H114" stroke={p.accent} strokeWidth="3" strokeLinecap="round" />
              </>
            )}
          </g>
        ) : (
          // Graceful aquatic fish silhouette artwork
          <g transform="translate(56, 62)">
            <path
              d="M188 54 C162 20, 112 16, 72 44 C50 28, 22 20, 8 28 C18 46, 18 66, 8 84 C24 92, 52 84, 72 68 C112 96, 162 90, 188 54 Z"
              fill={p.accent}
              fillOpacity="0.88"
            />
            <path
              d="M172 54 C146 38, 108 38, 76 54 C108 70, 146 70, 172 54 Z"
              fill={p.secondary}
              fillOpacity="0.72"
            />
            <path
              d="M126 24 C112 6, 86 6, 74 28"
              stroke={p.secondary}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M122 82 C108 102, 82 100, 72 80"
              stroke={p.accent}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="158" cy="49" r="4.5" fill="#041B2D" />
            <circle cx="159.5" cy="47.5" r="1.4" fill="#FFFFFF" />
          </g>
        )}

        <text
          x="160"
          y="214"
          textAnchor="middle"
          fill={isLight ? '#48657A' : '#A9D3E8'}
          fontSize="11"
          fontWeight="600"
          letterSpacing="0.06em"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {p.label.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}
