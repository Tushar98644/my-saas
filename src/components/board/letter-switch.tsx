"use client";

// Development only, until the owner picks: the letters of every title (--serif in board.module.css).
import { useEffect, useSyncExternalStore } from "react";

const LETTERS = [
  ["new", "New letters"],
  ["old", "Old letters"],
] as const;
const KEY = "board-letters";
const CHANGED = "otto-board-letters";
const subscribe = (changed: () => void) => {
  window.addEventListener(CHANGED, changed);
  return () => window.removeEventListener(CHANGED, changed);
};

export function LetterSwitch() {
  const picked = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(KEY) ?? "new",
    () => "new",
  );
  useEffect(() => {
    document.documentElement.dataset.letters = picked;
  }, [picked]);
  if (process.env.NODE_ENV === "production") return null;
  return (
    <div
      role="group"
      // eslint-disable-next-line otto/no-literal-copy -- only on the laptop, and gone once the letters are picked
      aria-label="Try the letters"
      style={{
        position: "fixed",
        left: "50%",
        bottom: 18,
        transform: "translateX(-50%)",
        display: "flex",
        gap: 4,
        padding: 5,
        borderRadius: 999,
        background: "#fff",
        boxShadow: "0 0 0 1px #d9d9d9, 0 8px 24px -10px rgb(0 0 0 / 0.3)",
      }}
    >
      {LETTERS.map(([key, name]) => (
        <button
          key={key}
          type="button"
          aria-pressed={picked === key}
          onClick={() => {
            window.localStorage.setItem(KEY, key);
            window.dispatchEvent(new Event(CHANGED));
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            height: 36,
            padding: "0 14px",
            border: 0,
            borderRadius: 999,
            background: picked === key ? "#f0f0f0" : "none",
            font: "500 14px/1 inherit",
            fontFamily: "inherit",
            color: "#0a0a0a",
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
