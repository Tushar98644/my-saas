"use client";

import { useState } from "react";
import { useMessages } from "@/i18n/client";
import { btn } from "../ui/ui";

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
      className="flex flex-[0_1_340px] items-center gap-2 max-sm:flex-[1_1_100%]"
      onSubmit={(e) => {
        e.preventDefault();
        onFind(typed.trim());
      }}
    >
      <input
        className="h-9.5 min-w-0 flex-1 rounded-full bg-white px-4 text-[14.5px] text-neutral-950 shadow-[inset_0_0_0_1px_#d4d4d4] placeholder:text-[#6b6b6b] max-sm:text-[16px]"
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
      <button type="submit" className={btn("light")}>
        {submit}
      </button>
    </form>
  );
}
