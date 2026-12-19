"use client";

import { useState } from "react";
import { useMessages } from "@/i18n/client";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import g from "./pages.module.css";

// The search at the top of one company's or one city's jobs. An emptied box shows all of them again.
export function ListFind({
  label,
  applied,
  onFind,
}: {
  label: string;
  // The words the list shows now; "Show all" elsewhere on the page empties the box through it.
  applied: string;
  onFind: (q: string) => void;
}) {
  const t = useMessages("boardCompany");
  const { submit } = useMessages("board").search;
  const [typed, setTyped] = useState(applied);
  const [shown, setShown] = useState(applied);
  if (shown !== applied) {
    setShown(applied);
    setTyped(applied);
  }
  return (
    <form
      role="search"
      className={g.coFind}
      onSubmit={(e) => {
        e.preventDefault();
        onFind(typed.trim());
      }}
    >
      <input
        type="search"
        value={typed}
        enterKeyHint="search"
        onChange={(e) => {
          setTyped(e.target.value);
          if (!e.target.value && applied) onFind("");
        }}
        placeholder={t.find}
        aria-label={label}
      />
      <button type="submit" className={cn(s.btn, s.line, s.small)}>
        {submit}
      </button>
    </form>
  );
}
