"use client";

import { createContext, use, type ReactNode } from "react";
import english from "@/data/texts/en/fields.json";

const Words = createContext(english);

// The fields' own small words (Paste, Clear, Less, More), in the page's language.
export function FieldWords({ words, children }: { words: typeof english; children: ReactNode }) {
  return <Words value={words}>{children}</Words>;
}

export const useFieldWords = () => use(Words);
