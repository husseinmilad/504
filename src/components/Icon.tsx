import type { ReactNode } from "react";

export type IconName =
  | "book"
  | "grid"
  | "play"
  | "bookmark"
  | "search"
  | "speaker"
  | "chevron"
  | "check"
  | "arrowLeft"
  | "arrowRight"
  | "close"
  | "brain"
  | "headphones"
  | "repeat"
  | "keyboard"
  | "target"
  | "list"
  | "volume"
  | "external";

export const iconShapes: Record<IconName, ReactNode> = {
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
      <path d="M4 5.5v16M8 7h8M8 11h7" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  play: <path d="m9 6 10 6-10 6z" />,
  bookmark: (
    <>
      <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-3.8L6 21z" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.5 15.5 4.2 4.2" />
    </>
  ),
  speaker: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9z" />
      <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  chevron: <path d="m9 18 6-6-6-6" />,
  check: <path d="m5 12 4.2 4.2L19 6.8" />,
  arrowLeft: <path d="M19 12H5m7-7-7 7 7 7" />,
  arrowRight: <path d="M5 12h14m-7-7 7 7-7 7" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  brain: (
    <>
      <path d="M12 4.5a3.2 3.2 0 0 0-6.1 1.4A3.5 3.5 0 0 0 5 12a3.5 3.5 0 0 0 1.9 6.2A3.2 3.2 0 0 0 12 19.5z" />
      <path d="M12 4.5a3.2 3.2 0 0 1 6.1 1.4A3.5 3.5 0 0 1 19 12a3.5 3.5 0 0 1-1.9 6.2 3.2 3.2 0 0 1-5.1 1.3zM8 9h4m-4 6h4m4-4h-4" />
    </>
  ),
  headphones: (
    <>
      <path d="M3.5 13v-1a8.5 8.5 0 0 1 17 0v1" />
      <rect x="3.5" y="12" width="4" height="7" rx="2" />
      <rect x="16.5" y="12" width="4" height="7" rx="2" />
    </>
  ),
  repeat: (
    <>
      <path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <path d="M6 9h.01M9.5 9h.01M13 9h.01M16.5 9h.01M6 12.5h.01M9.5 12.5h.01M13 12.5h.01M16.5 12.5h.01M8 16h8" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r=".8" fill="currentColor" stroke="none" />
    </>
  ),
  list: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9z" />
      <path d="M16 9.5a3.5 3.5 0 0 1 0 5" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
    </>
  ),
};

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="icon"
    >
      {iconShapes[name]}
    </svg>
  );
}
