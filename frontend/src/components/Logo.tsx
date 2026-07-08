export function Logo({ height = 22 }: { height?: number }) {
  return (
    <svg viewBox="0 0 470 120" fill="none" style={{ height, width: 'auto', color: 'currentColor' }} aria-label="MODO">
      <g transform="translate(8,10)">
        <path fill="currentColor" d="M0 100 L0 0 L26 0 L45 40 L64 0 L90 0 L90 100 L66 100 L66 44 L52 72 L38 72 L24 44 L24 100 Z" />
        <circle cx="158" cy="50" r="37" stroke="currentColor" strokeWidth="26" />
        <path fill="currentColor" fillRule="evenodd" d="M226 0 L266 0 C293.6 0 316 22.4 316 50 C316 77.6 293.6 100 266 100 L226 100 Z M252 26 L264 26 C277.3 26 288 36.7 288 50 C288 63.3 277.3 74 264 74 L252 74 Z" />
        <g>
          <circle cx="386" cy="50" r="48" stroke="currentColor" strokeWidth="4" opacity="0.55" />
          <circle cx="386" cy="50" r="33" stroke="currentColor" strokeWidth="14" />
          <circle cx="386" cy="50" r="12" fill="#FFD400" />
        </g>
      </g>
    </svg>
  );
}
