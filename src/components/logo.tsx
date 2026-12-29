/** The hill road, small. The app icon (src/app/icon.svg) is the same drawing with fixed colours. */
export const Mark = () => (
  <svg className="mark" viewBox="0 0 32 32" aria-hidden>
    <rect width="32" height="32" rx="10" fill="var(--accent)" /><circle cx="16" cy="15" r="6.500" fill="var(--mark)" />
    <path d="M0 21.500C5 17 10 17.500 15 20.500S26 24 32 19V22A10 10 0 0 1 22 32H10A10 10 0 0 1 0 22Z" fill="#fff" />
    <path d="M12 32C13 27.500 19 27 17.500 23.500" stroke="var(--accent)" strokeWidth="2.200" fill="none" strokeLinecap="round" strokeDasharray="2.600 3" />
  </svg>
);
