import type { ReactNode } from "react";
import p from "./picks.module.css";

// Small drawings in the manner of the pages' own (ink lines, filled colours), 24 by 24.
const PICTURES = {
  remote: (
    <>
      <path d="M5 11v9.5h14V11l-7-6z" fill="#fff" />
      <path d="M2.6 11.6 12 3.4l9.4 8.2-1.8 2L12 7l-7.6 6.6z" fill="#5b7ce6" />
      <path d="M10 14.3h4v6.2h-4z" fill="#f5a697" />
    </>
  ),
  week: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.4" fill="#fff" />
      <path d="M3.5 10V7.4A2.4 2.4 0 0 1 5.9 5h12.2a2.4 2.4 0 0 1 2.4 2.4V10z" fill="#f0897a" />
      <path d="M8 3v3.6M16 3v3.6" />
      <rect x="12.6" y="12.8" width="4.6" height="4.4" rx="1" fill="#a79df0" />
    </>
  ),
  startup: (
    <>
      <path d="M5 11h14v9.5H5z" fill="#fff" />
      <path
        d="M5.6 3.8h12.8L21 9.8a2.25 2.25 0 0 1-4.5.2 2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0A2.25 2.25 0 0 1 3 9.8z"
        fill="#a79df0"
      />
      <path d="M13 14.2h3.8v6.3H13z" fill="#5b7ce6" />
      <path d="M7.2 14.2h3.4v3H7.2z" fill="#cfe0ff" />
    </>
  ),
  pay: (
    <>
      <rect x="2.5" y="6" width="19" height="12.5" rx="2" fill="#b9cffb" />
      <circle cx="12" cy="12.25" r="3.3" fill="#fff" />
      <path d="M5.6 9.2v.1M18.4 15.2v.1" strokeWidth="2" />
      <path d="M12 10.7v3.1" />
    </>
  ),
  world: (
    <>
      <circle cx="12" cy="12" r="8.8" fill="#b9cffb" />
      <path
        d="M8.5 4.200c2.6-.6 4.700.4 4.5 2.300-.2 1.700-2.5 1.5-3.200 3-.7 1.6-2.6 2.100-4.6 1.300-.6-2.700.8-5.5 3.300-6.6z"
        fill="#a79df0"
      />
      <path
        d="M13.4 12.6c2.200-1 5.4-.5 6.700 1.200-.7 2.800-2.700 5-5.300 5.900-2-1.5-3.6-6-1.4-7.100z"
        fill="#f5a697"
      />
    </>
  ),
  level: (
    <>
      <path d="M3 15.5h5.5v5H3z" fill="#cfe0ff" />
      <path d="M8.5 11H14v9.5H8.5z" fill="#a79df0" />
      <path d="M14 6.5h6v14h-6z" fill="#f0897a" />
      <path d="M17 6.5V2.6l2.800 1.300L17 5.200" fill="#ffe08a" />
    </>
  ),
  all: (
    <>
      <path d="M8.5 9.5V7a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2.5" />
      <rect x="3" y="9.5" width="18" height="11" rx="2" fill="#f0897a" />
      <path d="M3 13.8h18" />
      <rect x="10" y="12" width="4" height="3.8" rx=".9" fill="#ffe08a" />
    </>
  ),
  resume: (
    <>
      <path d="M5.5 3h9.2L19 7.3V21H5.5z" fill="#fff" />
      <path d="M14.7 3v4.3H19z" fill="#b9cffb" />
      <circle cx="9.8" cy="9.4" r="2" fill="#5b7ce6" />
      <path d="M8.6 14.2h7.2M8.6 17.3h4.8" />
    </>
  ),
  job: (
    <>
      <path d="m15.6 15.6 4.9 4.9" strokeWidth="4.4" />
      <path d="m16.4 16.4 4 4" stroke="#f0897a" strokeWidth="1.6" />
      <circle cx="10.3" cy="10.3" r="6.8" fill="#cfe0ff" />
      <path d="M6.9 10a3.6 3.6 0 0 1 3-3.2" stroke="#fff" />
    </>
  ),
  apply: (
    <>
      <rect x="3" y="5.5" width="18" height="13.5" rx="2" fill="#c9c0fa" />
      <path d="m3.7 6.6 8.3 6.7 8.3-6.7z" fill="#fff" />
    </>
  ),
  leave: (
    <>
      <path d="M3 21h18" />
      <path d="M7 3h10.5v18H7z" fill="#3a55c4" />
      <path d="m7 3 7 2.6V23l-7-2z" fill="#f5a697" />
      <circle cx="11.9" cy="13.6" r=".7" fill="#1b1b1b" />
    </>
  ),
} satisfies Record<string, ReactNode>;
export type Picture = keyof typeof PICTURES;

// One of the drawings, for a title or a line of text. It says nothing the words beside it don't.
export function Sketch({ name, size }: { name: Picture; size: number }) {
  return (
    <svg
      className={p.sketch}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      focusable="false"
    >
      {PICTURES[name]}
    </svg>
  );
}

export type Pick = {
  picture: Picture;
  label: string;
  // How many it finds, written out; none while it is being counted.
  count?: string;
  on: boolean;
  onPick: () => void;
};

// The choices under a page's search: a drawing, a few words and how many there are.
export function Picks({ label, picks }: { label: string; picks: readonly Pick[] }) {
  return (
    <div className={p.picks} role="group" aria-label={label}>
      {picks.map(({ picture, label: name, count, on, onPick }) => (
        <button key={picture} type="button" aria-pressed={on} onClick={onPick}>
          <Sketch name={picture} size={22} />
          {name} {count === undefined ? null : <small>{count}</small>}
        </button>
      ))}
    </div>
  );
}
