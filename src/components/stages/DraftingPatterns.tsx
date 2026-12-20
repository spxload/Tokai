/**
 * Shared SVG hand-drawn graphite pencil patterns, cross-hatched steel shading,
 * organic pencil-stroke filter, and 1-to-1 "826" thin-line pencil technical icons.
 */
export function DraftingSvgDefs({ prefix }: { prefix: string }) {
  return (
    <defs>
      {/* Subtle organic graphite pencil-tooth stroke displacement filter */}
      <filter id={`${prefix}-pencil`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.9" xChannelSelector="R" yChannelSelector="G" />
      </filter>

      {/* Hand-shaded graphite pencil cylinder gradient matching 826 drawn steel shaft */}
      <linearGradient id={`${prefix}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#94938d" />
        <stop offset="15%" stopColor="#d7d5ce" />
        <stop offset="28%" stopColor="#f3f0e7" />
        <stop offset="46%" stopColor="#c9c6be" />
        <stop offset="72%" stopColor="#8f8d87" />
        <stop offset="90%" stopColor="#6c6a64" />
        <stop offset="100%" stopColor="#4f4d48" />
      </linearGradient>

      {/* Darker pencil-shaded cast steel for 3-jaw chuck / guide bushing */}
      <linearGradient id={`${prefix}-chuck`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#72706b" />
        <stop offset="20%" stopColor="#b5b2aa" />
        <stop offset="42%" stopColor="#918e87" />
        <stop offset="76%" stopColor="#66645f" />
        <stop offset="100%" stopColor="#42403c" />
      </linearGradient>

      {/* Rich hand-drawn 45° + subtle cross-hatched graphite pencil shading over steel surfaces */}
      <pattern
        id={`${prefix}-hatch`}
        width="5.5"
        height="5.5"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(42)"
      >
        <line x1="0" y1="0" x2="0" y2="5.5" stroke="#2a2824" strokeWidth="0.72" strokeOpacity="0.30" />
        <line x1="2.8" y1="0" x2="2.8" y2="5.5" stroke="#2a2824" strokeWidth="0.45" strokeOpacity="0.16" />
        <line x1="0" y1="2.75" x2="5.5" y2="2.75" stroke="#2a2824" strokeWidth="0.38" strokeOpacity="0.12" />
      </pattern>

      {/* Fine horizontal lathe turning pencil strokes for cylindrical volume */}
      <pattern id={`${prefix}-turn-grain`} width="16" height="4.5" patternUnits="userSpaceOnUse">
        <line x1="0" y1="1.2" x2="16" y2="1.2" stroke="#ffffff" strokeWidth="0.55" strokeOpacity="0.26" />
        <line x1="0" y1="3.4" x2="16" y2="3.4" stroke="#282622" strokeWidth="0.6" strokeOpacity="0.20" />
      </pattern>

      {/* Red-pencil diagonal crosshatch for G40 uncut / gouged error zones */}
      <pattern
        id={`${prefix}-error-hatch`}
        width="5.5"
        height="5.5"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-45)"
      >
        <rect width="5.5" height="5.5" fill="#ef4444" fillOpacity="0.22" />
        <line x1="0" y1="0" x2="0" y2="5.5" stroke="#b91c1c" strokeWidth="1.15" strokeOpacity="0.72" />
      </pattern>

      {/* High-contrast dark-teal watercolor + pencil hatch raw stock allowance */}
      <linearGradient id={`${prefix}-stock-grad`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0e5b73" stopOpacity="0.46" />
        <stop offset="55%" stopColor="#127491" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#0a4a5e" stopOpacity="0.46" />
      </linearGradient>
      <pattern
        id={`${prefix}-stock`}
        width="7"
        height="7"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-35)"
      >
        <rect width="7" height="7" fill={`url(#${prefix}-stock-grad)`} />
        <line x1="0" y1="0" x2="0" y2="7" stroke="#083344" strokeWidth="1.05" strokeOpacity="0.50" />
      </pattern>

      {/* Slender drafted dark-graphite engineering dimension arrowheads like 826 */}
      <marker
        id={`${prefix}-dim-end`}
        viewBox="0 0 10 8"
        refX="9"
        refY="4"
        markerWidth="6.2"
        markerHeight="5"
        orient="auto"
      >
        <path d="M0 1.2 L9.5 4 L0 6.8 L2.2 4 Z" fill="#23211d" />
      </marker>
      <marker
        id={`${prefix}-dim-start`}
        viewBox="0 0 10 8"
        refX="1"
        refY="4"
        markerWidth="6.2"
        markerHeight="5"
        orient="auto"
      >
        <path d="M10 1.2 L0.5 4 L10 6.8 L7.8 4 Z" fill="#23211d" />
      </marker>
    </defs>
  );
}

/** 1-to-1 "826" thin-line graphite pencil lathe illustration (header & album footer) */
export function LatheHeaderIconSvg({ className = 'w-10 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 54 28"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Bed ways & foot */}
      <path d="M3 22.5 H51 M5 19.5 H49 V22.5 H5 Z" />
      <line x1="8" y1="21" x2="46" y2="21" strokeWidth="0.7" opacity="0.55" />
      {/* Headstock with pencil hatch lines */}
      <rect x="5" y="7.5" width="12" height="12" rx="0.8" />
      <line x1="7.5" y1="10.5" x2="14.5" y2="10.5" strokeWidth="0.8" opacity="0.65" />
      <circle cx="11" cy="14.5" r="2.4" strokeWidth="1" />
      {/* 3-jaw chuck */}
      <rect x="17" y="9.5" width="3.5" height="8" rx="0.4" />
      <line x1="17" y1="12" x2="20.5" y2="12" strokeWidth="0.8" />
      <line x1="17" y1="15" x2="20.5" y2="15" strokeWidth="0.8" />
      {/* Turned workpiece & centerline */}
      <rect x="20.5" y="12" width="14" height="3" />
      <line x1="20.5" y1="13.5" x2="36.5" y2="13.5" strokeDasharray="2 1.2" strokeWidth="0.7" opacity="0.6" />
      {/* Toolpost & saddle */}
      <rect x="24" y="15.5" width="7.5" height="4" rx="0.5" />
      <path d="M26.5 4.5 H30.5 V10.5 L28.5 12 V10.5 H26.5 Z" />
      {/* Tailstock */}
      <path d="M39 8.5 H46.5 V19.5 H39 Z" />
      <line x1="34.5" y1="13.5" x2="39" y2="13.5" strokeWidth="1.05" />
      <circle cx="48.5" cy="13.5" r="1.7" />
      <line x1="46.5" y1="13.5" x2="47" y2="13.5" />
    </svg>
  );
}

/** 1-to-1 "826" delicate open sketchbook / textbook pencil icon */
export function BookIconSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 5.5 C5.8 4.4 9.2 4.8 12 6.8 C14.8 4.8 18.2 4.4 21.5 5.5 V18.2 C18.2 17.1 14.8 17.5 12 19.5 C9.2 17.5 5.8 17.1 2.5 18.2 Z" />
      <line x1="12" y1="6.8" x2="12" y2="19.5" />
      <path d="M5.5 9.2 C7.3 8.8 9 9.1 10.2 9.8" strokeWidth="0.85" opacity="0.55" />
      <path d="M5.5 12.2 C7.3 11.8 9 12.1 10.2 12.8" strokeWidth="0.85" opacity="0.55" />
      <path d="M18.5 9.2 C16.7 8.8 15 9.1 13.8 9.8" strokeWidth="0.85" opacity="0.55" />
      <path d="M18.5 12.2 C16.7 11.8 15 12.1 13.8 12.8" strokeWidth="0.85" opacity="0.55" />
    </svg>
  );
}

/** 1-to-1 "826" thin isometric wireframe pencil cube icon */
export function CubeIconSvg({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="10,2.2 17.2,6.2 17.2,13.8 10,17.8 2.8,13.8 2.8,6.2" />
      <polyline points="2.8,6.2 10,10.2 17.2,6.2" />
      <line x1="10" y1="10.2" x2="10" y2="17.8" />
    </svg>
  );
}

/** 1-to-1 "826" thin crosshair reticle pencil icon */
export function TargetIconSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="5.6" />
      <circle cx="10" cy="10" r="1.4" fill="currentColor" />
      <line x1="10" y1="1.6" x2="10" y2="4.4" />
      <line x1="10" y1="15.6" x2="10" y2="18.4" />
      <line x1="1.6" y1="10" x2="4.4" y2="10" />
      <line x1="15.6" y1="10" x2="18.4" y2="10" />
    </svg>
  );
}

/** 1-to-1 "826" thin drafted blueprint sheet pencil icon */
export function BlueprintSheetIconSvg({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="3.5" width="15" height="13" rx="1.4" />
      <line x1="5" y1="10" x2="15" y2="10" strokeDasharray="2 1.5" strokeWidth="0.9" />
      <polyline points="5.5,13 8.8,13 11.8,7.5 14.5,7.5" />
    </svg>
  );
}

/** 1-to-1 "826" monochrome thin-pencil stepped lathe toolholder icon (for Радиус R) */
export function RadiusIconSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Stepped vertical holder silhouette matching 826 reference 1-to-1 */}
      <path d="M9.5 3.5 H17.5 V15.5 L12.5 23.5 L9.5 23.5 Z" fill="#dfd7c6" fillOpacity="0.48" />
      <line x1="9.5" y1="15.5" x2="17.5" y2="15.5" strokeWidth="0.9" opacity="0.65" />
      {/* Subtle diagonal pencil shade strokes */}
      <line x1="11.2" y1="6.5" x2="15.8" y2="11.1" strokeWidth="0.65" opacity="0.4" />
      <line x1="11.2" y1="10.2" x2="15.8" y2="14.8" strokeWidth="0.65" opacity="0.4" />
      <circle cx="11.4" cy="21.6" r="1.2" fill="currentColor" stroke="none" opacity="0.85" />
    </svg>
  );
}

/** 1-to-1 "826" monochrome thin-pencil triangular/rhombic insert icon with 3 corner dots (for Вершина T) */
export function InsertIconSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Crisp pencil polygon insert matching 826 "Инструмент T" glyph 1-to-1 */}
      <path d="M8 5 L22.5 14 L8 23 Z" fill="#dfd7c6" fillOpacity="0.48" />
      <circle cx="13.2" cy="14" r="2.2" />
      <circle cx="9.8" cy="8.2" r="0.95" fill="currentColor" stroke="none" />
      <circle cx="9.8" cy="19.8" r="0.95" fill="currentColor" stroke="none" />
      <circle cx="19.2" cy="14" r="0.95" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** 1-to-1 "826" decorative pencil-drawn bottom sketchbook footer strip (tiny lathe + diagonal hatch) */
export function SketchbookFooterVignette() {
  return (
    <div className="flex items-center justify-between gap-3 pt-2 opacity-65 select-none pointer-events-none" aria-hidden="true">
      <div className="flex items-center gap-2 text-[#4c473d]">
        <LatheHeaderIconSvg className="w-14 h-7" />
        <svg viewBox="0 0 64 14" className="w-16 h-3.5" fill="none" stroke="currentColor" strokeWidth="0.95">
          <line x1="2" y1="12" x2="10" y2="2" />
          <line x1="10" y1="12" x2="18" y2="2" />
          <line x1="18" y1="12" x2="26" y2="2" />
          <line x1="26" y1="12" x2="34" y2="2" />
          <line x1="34" y1="12" x2="42" y2="2" />
          <line x1="42" y1="12" x2="50" y2="2" />
        </svg>
      </div>
      <svg viewBox="0 0 88 14" className="w-20 h-3.5 text-[#4c473d]" fill="none" stroke="currentColor" strokeWidth="0.95">
        <line x1="4" y1="12" x2="12" y2="2" />
        <line x1="12" y1="12" x2="20" y2="2" />
        <line x1="20" y1="12" x2="28" y2="2" />
        <line x1="28" y1="12" x2="36" y2="2" />
        <line x1="36" y1="12" x2="44" y2="2" />
        <line x1="44" y1="12" x2="52" y2="2" />
        <line x1="52" y1="12" x2="60" y2="2" />
        <line x1="60" y1="12" x2="68" y2="2" />
        <line x1="68" y1="12" x2="76" y2="2" />
      </svg>
    </div>
  );
}
