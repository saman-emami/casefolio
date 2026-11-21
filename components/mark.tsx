export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M8.2 7h10.4L24 12.3V24.2a1.6 1.6 0 0 1-1.6 1.6H8.2A1.6 1.6 0 0 1 6.6 24.2V8.6A1.6 1.6 0 0 1 8.2 7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M18.4 7.2V12h4.7" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.6" cy="19.2" r="3.15" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M16.3 19.25 17.3 20.3 19.15 18.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
