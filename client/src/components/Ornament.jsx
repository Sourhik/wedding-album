export function GoldDivider({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 my-4 ${className}`} aria-hidden="true">
      <span className="h-px w-14 sm:w-24 bg-gradient-to-r from-transparent to-[#C5A15B]" />
      <svg
        viewBox="0 0 48 24"
        className="w-10 h-5 text-[#C5A15B] shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      >
        <path d="M24 3 C27 9, 32 12, 24 21 C16 12, 21 9, 24 3 Z" fill="currentColor" fillOpacity="0.2" />
        <path d="M12 12 C16 8, 20 10, 24 12 C20 14, 16 16, 12 12 Z" />
        <path d="M36 12 C32 8, 28 10, 24 12 C28 14, 32 16, 36 12 Z" />
        <circle cx="6" cy="12" r="1.5" fill="currentColor" />
        <circle cx="42" cy="12" r="1.5" fill="currentColor" />
      </svg>
      <span className="h-px w-14 sm:w-24 bg-gradient-to-l from-transparent to-[#C5A15B]" />
    </div>
  );
}

export function FloralCorner({ className = '' }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`pointer-events-none select-none text-[#C5A15B]/35 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      <path d="M8 8 L68 8 C46 18, 18 46, 8 68 Z" fill="currentColor" fillOpacity="0.06" />
      <path d="M16 16 Q42 20 56 38 Q34 40 24 60 Q18 38 16 16 Z" />
      <circle cx="24" cy="24" r="5" />
      <circle cx="46" cy="18" r="2.5" fill="currentColor" fillOpacity="0.4" />
      <circle cx="18" cy="46" r="2.5" fill="currentColor" fillOpacity="0.4" />
    </svg>
  );
}
