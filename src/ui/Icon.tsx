import type { ReactNode } from 'react';

/** Набор линейных иконок Shuaq: 24×24, скруглённые концы, одна толщина линии. */
const P: Record<string, ReactNode> = {
  today: (<><circle cx="12" cy="13" r="4" /><path d="M12 4v2M5.6 6.6l1.4 1.4M18.4 6.6 17 8M3 13h2M19 13h2M4 19h16" /></>),
  cards: (<><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="3.5" /></>),
  progress: (<><path d="M12 20v-8" /><path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6Z" /><path d="M12 15c0-3-2.5-5-6-5 0 3 2.5 5 6 5Z" /><path d="M7 20h10" /></>),
  profile: (<><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></>),
  back: <path d="M15 5l-7 7 7 7" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  search: (<><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></>),
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.8l-10-6.5A1 1 0 0 0 8 5.5Z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  clock: (<><circle cx="12" cy="12" r="8" /><path d="M12 8v4l2.5 2" /></>),
  lock: (<><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>),
  plus: <path d="M12 5v14M5 12h14" />,
  star: <path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4-3.9-3.8 5.4-.8Z" />,
  trash: (<><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" /></>),
  bell: (<><path d="M6.5 16V11a5.5 5.5 0 0 1 11 0v5l1.5 2h-14Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>),
  globe: (<><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16" /></>),
  sound: (<><path d="M5 10h3l4-3.5v11L8 14H5Z" /><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10" /></>),
  voice: (<><rect x="9" y="4" width="6" height="10" rx="3" /><path d="M6 11a6 6 0 0 0 12 0M12 17v3" /></>),
  motion: (<><path d="M4 12c2.5-4 5.5-4 8 0s5.5 4 8 0" /></>),
  edit: (<><path d="M5 19l1-4 9.5-9.5a2.1 2.1 0 0 1 3 3L9 18Z" /><path d="M13.5 7.5l3 3" /></>),
  info: (<><circle cx="12" cy="12" r="8" /><path d="M12 11v5M12 8v.01" /></>),
  shield: (<><path d="M12 4 5.5 6.5V12c0 4 2.8 6.8 6.5 8 3.7-1.2 6.5-4 6.5-8V6.5Z" /><path d="m9 12 2 2 4-4" /></>),
  heart: <path d="M12 19s-7-4.4-7-9.3A3.8 3.8 0 0 1 12 7.6a3.8 3.8 0 0 1 7 2.1C19 14.6 12 19 12 19Z" />,
  home: (<><path d="M4.5 11 12 5l7.5 6" /><path d="M6.5 9.5V19h11V9.5" /></>),
  target: (<><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="3.5" /><circle cx="12" cy="12" r=".6" /></>),
  bubble: (<><circle cx="9" cy="13" r="5" /><circle cx="16.5" cy="7.5" r="2.5" /><circle cx="17.5" cy="15.5" r="1.5" /></>),
  speech: (<><path d="M5 6.5h14v9H11l-4 3v-3H5Z" /></>),
  smile: (<><circle cx="12" cy="12" r="8" /><path d="M8.8 14c1.8 2 4.6 2 6.4 0" /><path d="M9.5 10v.01M14.5 10v.01" /></>),
  puzzle: (<><path d="M5 8h3.5a2 2 0 1 1 4 0H16v3.5a2 2 0 1 1 0 4V19H5Z" /></>),
  hand: (<><path d="M8 13V7a1.3 1.3 0 0 1 2.6 0v5M10.6 11.5V5.5a1.3 1.3 0 0 1 2.6 0v6M13.2 11.5V6.8a1.3 1.3 0 0 1 2.6 0v6.5" /><path d="M15.8 10.5a1.3 1.3 0 0 1 2.6 0V14c0 3.5-2.5 6-6 6s-5-1.5-6.5-4L5 13.5c-.7-1.3 1.2-2.4 2.1-1.2L8 13.5" /></>),
  book: (<><path d="M12 7c-2-1.5-4.5-2-7-1.5v12c2.5-.5 5 0 7 1.5 2-1.5 4.5-2 7-1.5v-12c-2.5-.5-5 0-7 1.5Z" /><path d="M12 7v12" /></>),
  sparkle: <path d="M12 4c.6 4.2 3.8 7.4 8 8-4.2.6-7.4 3.8-8 8-.6-4.2-3.8-7.4-8-8 4.2-.6 7.4-3.8 8-8Z" />,
  calendar: (<><rect x="4.5" y="5.5" width="15" height="14" rx="2.5" /><path d="M4.5 10h15M9 4v3M15 4v3" /></>),
  wave: <path d="M3 14c2 0 2-3 4.5-3S9.5 14 12 14s2-3 4.5-3 2.5 3 4.5 3" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 24, className }: { name: IconName | string; size?: number; className?: string }) {
  return (
    <svg
      className={`ic ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {P[name] ?? P.sparkle}
    </svg>
  );
}
