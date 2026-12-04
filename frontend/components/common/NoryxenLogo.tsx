interface NoryxenLogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function NoryxenLogo({ className = '', showWordmark = true }: NoryxenLogoProps) {
  return (
    <span className={`inline-flex items-center gap-3 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="8"
          fill="#17243A"
          stroke="#2563EB"
          strokeOpacity="0.45"
          strokeWidth="1.25"
        />
        <path
          d="M10.5 25.5V10.5L25.5 25.5V10.5"
          stroke="#F8FAFC"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10.5 10.5L18 18L25.5 10.5"
          stroke="#2563EB"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="18" r="2.1" fill="#2563EB" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-[0.14em] text-slate-50">
          NORYXEN
        </span>
      )}
    </span>
  );
}
