import { useId } from "react";

/**
 * Munshi's mark: a fountain-pen nib whose crown is a voice waveform — speech becoming ink.
 * Drawn on a 48-unit grid so it stays crisp from a 16 px favicon to a billboard.
 */
export function Mark({ size = 28, tone = "brass", className }: { size?: number; tone?: "brass" | "ink" | "paper"; className?: string }) {
  const id = useId().replace(/:/g, "");
  const fill = tone === "brass" ? `url(#g${id})` : tone === "ink" ? "#1c1a16" : "#fbf8f1";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6e1ad" />
          <stop offset=".55" stopColor="#d6ad62" />
          <stop offset="1" stopColor="#9a7234" />
        </linearGradient>
        <mask id={`m${id}`}>
          <rect width="48" height="48" fill="#fff" />
          <circle cx="24" cy="29.2" r="2.8" fill="#000" />
          <rect x="23.1" y="30.6" width="1.8" height="16" fill="#000" />
        </mask>
      </defs>
      <g fill={fill}>
        <path
          mask={`url(#m${id})`}
          d="M10 20.8h28c.3 0 .5.2.5.5c-.3 9.1-6.6 16.3-13.7 24.4a1.05 1.05 0 0 1-1.6 0C16.1 37.6 9.8 30.4 9.5 21.3c0-.3.2-.5.5-.5Z"
        />
        <rect x="11.6" y="12.4" width="3.7" height="6.6" rx="1.85" />
        <rect x="17.1" y="7" width="3.7" height="12" rx="1.85" />
        <rect x="22.15" y="2.2" width="3.7" height="16.8" rx="1.85" />
        <rect x="27.2" y="8.9" width="3.7" height="10.1" rx="1.85" />
        <rect x="32.7" y="13.6" width="3.7" height="5.4" rx="1.85" />
      </g>
    </svg>
  );
}

export function Wordmark({ size = 28, sub = true, className }: { size?: number; sub?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <Mark size={size} />
      <span className="flex items-baseline gap-2 leading-none">
        <span className="font-display tracking-[-0.01em] text-fg" style={{ fontSize: size * 0.82 }}>
          Munshi
        </span>
        {sub && (
          <span className="font-deva-display text-brass/80" style={{ fontSize: size * 0.5 }}>
            मुंशी
          </span>
        )}
      </span>
    </span>
  );
}
