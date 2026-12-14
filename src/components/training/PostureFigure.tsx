/** Side-on line drawings for the "Sit relaxed" tip: wrist straight and hovering (✓) vs bent on the desk (×). */
function Figure({ good }: { good: boolean }) {
  const ok = "#009E73", bad = "#D55E00", ink = "#111827";
  return (
    <figure className="m-0 flex flex-col items-center gap-1">
      <svg viewBox="0 0 300 210" className="h-36 w-52 sm:h-44 sm:w-64" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="20" y="168" width="260" height="10" rx="3" fill="#e5e7eb" />
        <rect x="150" y="156" width="110" height="12" rx="3" fill="#d1d5db" />
        <circle cx="60" cy="34" r="16" stroke={ink} strokeWidth="4" />
        <path d={good ? "M60 50 L58 120" : "M60 50 L70 118"} stroke={ink} strokeWidth="5" />
        <path d="M58 64 L78 120" stroke={ink} strokeWidth="5" />
        {good ? (
          <>
            <path d="M78 120 L170 140" stroke={ink} strokeWidth="5" />
            <path d="M170 140 L212 150 L226 156" stroke={ok} strokeWidth="5" />
            <path d="M240 40 l10 10 l20 -22" stroke={ok} strokeWidth="5" />
          </>
        ) : (
          <>
            <path d="M78 120 L160 162" stroke={ink} strokeWidth="5" />
            <path d="M160 162 L196 138 L214 156" stroke={bad} strokeWidth="5" />
            <circle cx="160" cy="162" r="6" fill={bad} />
            <path d="M244 30 l22 22 M266 30 l-22 22" stroke={bad} strokeWidth="5" />
          </>
        )}
      </svg>
      <figcaption className="text-sm text-gray-600">{good ? "Wrist straight, hovering" : "Wrist bent, pressed on the desk"}</figcaption>
    </figure>
  );
}

export function PostureFigure() {
  return (
    <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
      <Figure good />
      <Figure good={false} />
    </div>
  );
}
