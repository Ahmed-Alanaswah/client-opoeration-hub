const CIRCLE = 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z';

/** Drawn on a 24-unit grid with round strokes. */
const PATHS = {
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
  'arrow-up': 'M12 19V5M6 11l6-6 6 6',
  balance: 'M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z',
  bell: 'M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
  board: 'M4 4h4.5v16H4zM9.75 4h4.5v11h-4.5zM15.5 4H20v13h-4.5z',
  bolt: 'M13 3 5 13.5h6L10 21l8.5-11h-6z',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  'check-circle': `${CIRCLE}m-3.5 8.7 2.4 2.4 4.6-4.9`,
  'chevron-down': 'm6 9 6 6 6-6',
  circle: CIRCLE,
  clock: `${CIRCLE}M12 7.5V12l3 2`,
  close: 'M6 6l12 12M18 6 6 18',
  dashboard: 'M4 4h7v8H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  enter: 'M19 6v5a3 3 0 0 1-3 3H5M9 10l-4 4 4 4',
  equal: 'M6 9.5h12M6 14.5h12',
  filter: 'M4 5h16l-6 8v6l-4-2v-4z',
  flag: 'M6 21V4h11l-2.5 4L17 12H6',
  grip: 'M9 6v.1M15 6v.1M9 12v.1M15 12v.1M9 18v.1M15 18v.1',
  high: 'm6 12 6-6 6 6M6 18l6-6 6 6',
  history: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 8.5M4.5 4v4.5H9M12 8v4l2.5 1.5',
  inbox: 'm4 13 3-8h10l3 8v6H4zM4 13h5l1 2.5h4l1-2.5h5',
  info: `${CIRCLE}M12 11v5M12 8v.1`,
  language: `${CIRCLE}M3.5 12h17M12 3.5c3 2.5 3.5 5.5 3.5 8.5s-.5 6-3.5 8.5c-3-2.5-3.5-5.5-3.5-8.5s.5-6 3.5-8.5z`,
  menu: 'M4 7h16M4 12h16M4 17h16',
  monitor: 'M4 5h16v11H4zM9 20h6M12 16v4',
  moon: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z',
  pause: `${CIRCLE}M10 9v6M14 9v6`,
  pencil: 'm4 20 1-4L16 5l3 3L8 19z',
  play: `${CIRCLE}M10.2 8.6l5.2 3.4-5.2 3.4z`,
  plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
  plus: 'M12 5v14M5 12h14',
  pulse: 'M3 12h4l3-8 4 16 3-8h4',
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3l2.2 1.8M19.5 4v4.5H15',
  search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 20 20',
  send: 'M20 4 3.5 11l6.5 3 3 6.5zM20 4 10 14',
  skip: 'm6 6 8 6-8 6zM18 6v12',
  sun: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M18.4 5.6l-1.1 1.1M6.7 17.3l-1.1 1.1',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
  'user-plus': 'M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 20a7 7 0 0 1 14 0M19 8v6M16 11h6',
  warning: 'M12 4 2.8 19.5h18.4zM12 10v4M12 16.9v.1',
  'x-circle': `${CIRCLE}m-2.8 5.7 5.6 5.6M14.8 9.2l-5.6 5.6`,
} as const;
export type IconName = keyof typeof PATHS;

/** Icons that point along the reading direction are mirrored in Arabic. */
const DIRECTIONAL: IconName[] = ['arrow-right', 'enter', 'play', 'send', 'skip'];

/** Decorative: the text beside it, or the label of its button, carries the meaning. */
export function Icon({ name, className = 'size-4' }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${DIRECTIONAL.includes(name) ? 'rtl:-scale-x-100' : ''} ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
