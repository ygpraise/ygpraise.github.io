const solid = { fill: 'currentColor', stroke: 'none' };

const PATHS = {
  play: <path d="M8 5.5a1 1 0 0 1 1.5-.86l10 6.5a1 1 0 0 1 0 1.72l-10 6.5A1 1 0 0 1 8 18.500z" {...solid} />,
  pause: (
    <>
      <rect x="6" y="5" width="4.2" height="14" rx="1.6" {...solid} />
      <rect x="13.8" y="5" width="4.2" height="14" rx="1.6" {...solid} />
    </>
  ),
  prev: (
    <>
      <path d="M19 6.8v10.4a1 1 0 0 1-1.55.84l-7.8-5.2a1 1 0 0 1 0-1.68l7.8-5.2A1 1 0 0 1 19 6.8z" {...solid} />
      <path d="M6 6v12" />
    </>
  ),
  next: (
    <>
      <path d="M5 6.8v10.4a1 1 0 0 0 1.55.84l7.8-5.2a1 1 0 0 0 0-1.68l-7.8-5.2A1 1 0 0 0 5 6.8z" {...solid} />
      <path d="M18 6v12" />
    </>
  ),
  note: (
    <>
      <path d="M9 18V6l11-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="17.500" cy="16" r="2.5" />
    </>
  ),
  home: <path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M4 10h16M8 3v4M16 3v4" />
    </>
  ),
  bell: <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4" />,
  left: <path d="M15 5l-7 7 7 7" />,
  right: <path d="M9 5l7 7-7 7" />,
  up: <path d="M5 15l7-7 7 7" />,
  down: <path d="M5 9l7 7 7-7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  eye: (
    <>
      <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: <path d="M4 4l16 16M9.5 5.9A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6.500 7.600A17 17 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9" />,
  logout: <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" />,
  upload: <path d="M12 16V5M7 10l5-5 5 5M5 19h14" />,
  image: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="9" cy="9.500" r="1.500" />
      <path d="M5 18l5-5 3 3 3-3 4 4" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="3" />
      <path d="M16 10.500l5-3v9l-5-3z" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.500" />
      <path d="M3 20a6 6 0 0 1 12 0M16 5a3.500 3.500 0 0 1 0 7M18 14.500a6 6 0 0 1 3 5.500" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2.500" />
      <path d="M5 15a2 2 0 0 1-1-1.700V6a2 2 0 0 1 2-2h7.300A2 2 0 0 1 15 5" />
    </>
  ),
  edit: <path d="M14 5l5 5L9 20H4v-5zM12 7l5 5" />,
  trash: <path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" />,
  smile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.500 14.500a4.500 4.500 0 0 0 7 0M9 10h.01M15 10h.01" />
    </>
  ),
  heart: <path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z" />,
  restart: <path d="M5 12a7 7 0 1 0 2.300-5.200M7 3v4h4" />,
  storage: (
    <>
      <ellipse cx="12" cy="6" rx="8" ry="3" />
      <path d="M4 6v12c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {PATHS[name]}
  </svg>
);
