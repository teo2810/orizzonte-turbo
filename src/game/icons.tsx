type Props = { className?: string };

export function IconTwin({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="40" rx="26" ry="14" className="fill-orange" />
      <circle cx="16" cy="44" r="8" className="fill-ink" />
      <circle cx="48" cy="44" r="8" className="fill-ink" />
      <circle cx="16" cy="44" r="3" className="fill-sun" />
      <circle cx="48" cy="44" r="3" className="fill-sun" />
      <circle cx="22" cy="30" r="6" className="fill-sea" />
      <circle cx="42" cy="30" r="6" className="fill-sea" />
    </svg>
  );
}

export function IconBones({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="40" rx="26" ry="14" className="fill-cream" stroke="#1c2430" strokeWidth="3" />
      <circle cx="32" cy="28" r="10" className="fill-cream" stroke="#1c2430" strokeWidth="3" />
      <circle cx="28" cy="27" r="2" className="fill-ink" />
      <circle cx="36" cy="27" r="2" className="fill-ink" />
      <path d="M28 32c2 2 6 2 8 0" fill="none" stroke="#1c2430" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="46" r="7" className="fill-ink" />
      <circle cx="48" cy="46" r="7" className="fill-ink" />
    </svg>
  );
}

export function IconShark({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="42" rx="26" ry="13" className="fill-sea" />
      <path d="M32 30 40 14 44 32Z" className="fill-sky" />
      <circle cx="18" cy="46" r="7" className="fill-ink" />
      <circle cx="46" cy="46" r="7" className="fill-ink" />
      <circle cx="24" cy="38" r="3" className="fill-cream" />
    </svg>
  );
}

export function IconMud({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="14" y="26" width="36" height="16" rx="6" className="fill-mud" />
      <circle cx="18" cy="46" r="10" className="fill-ink" />
      <circle cx="46" cy="46" r="10" className="fill-ink" />
      <circle cx="18" cy="46" r="4" className="fill-sun" />
      <circle cx="46" cy="46" r="4" className="fill-sun" />
      <circle cx="24" cy="24" r="4" className="fill-leaf" />
    </svg>
  );
}

export function IconRod({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M8 42c8-16 40-16 48 0v8H8Z" className="fill-orange" />
      <circle cx="18" cy="48" r="8" className="fill-ink" />
      <circle cx="46" cy="48" r="8" className="fill-ink" />
      <path d="M40 28l2 6 6 .5-5 3.5 2 6-5-3.5-5 3.5 2-6-5-3.5 6-.5Z" className="fill-sun" />
    </svg>
  );
}

export function IconScorch({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="42" rx="26" ry="13" className="fill-orange" />
      <path d="M24 34c2-10 6-10 8 0 2-12 8-12 8 2 6-8 12-4 8 8H22Z" className="fill-sun" />
      <circle cx="16" cy="48" r="7" className="fill-ink" />
      <circle cx="48" cy="48" r="7" className="fill-ink" />
    </svg>
  );
}

export function IconHunter({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="42" rx="26" ry="13" className="fill-leaf" />
      <circle cx="32" cy="30" r="10" className="fill-cream" stroke="#1c2430" strokeWidth="3" />
      <path d="M32 24v12M26 30h12" stroke="#1c2430" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="48" r="7" className="fill-ink" />
      <circle cx="48" cy="48" r="7" className="fill-ink" />
    </svg>
  );
}

export function IconRoom({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="8" y="28" width="48" height="22" rx="6" className="fill-sea" />
      <rect x="12" y="24" width="16" height="10" rx="3" className="fill-cream" />
      <circle cx="46" cy="20" r="8" className="fill-leaf" />
      <circle cx="49" cy="18" r="2" className="fill-ink" />
    </svg>
  );
}

export function IconKitchen({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M14 40c10-8 26-8 36 0" stroke="#ffd056" strokeWidth="8" strokeLinecap="round" fill="none" />
      <rect x="18" y="28" width="28" height="20" rx="4" className="fill-orange" />
      <circle cx="40" cy="22" r="6" className="fill-leaf" />
    </svg>
  );
}

export function IconGarden({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="8" className="fill-sun" />
      <circle cx="18" cy="30" r="6" className="fill-bubble" />
      <circle cx="46" cy="28" r="6" className="fill-bubble" />
      <circle cx="24" cy="42" r="6" className="fill-bubble" />
      <circle cx="40" cy="42" r="6" className="fill-bubble" />
      <path d="M32 42v12" stroke="#3cbe6e" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function IconStar({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.6 14.7 8l6 .6-4.5 4 1.3 5.9L12 15.8 6.5 18.5 7.8 12.6 3.3 8.6 9.3 8Z"
        className={filled ? "fill-sun" : "fill-cream"}
        stroke="#1c2430"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
