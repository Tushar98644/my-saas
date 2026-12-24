"use client";

import { useMemo } from "react";
import { useFormat, useMessages } from "@/i18n/client";
import { ottoLines, type OttoLines } from "./lines";

export function useOtto(): OttoLines {
  const otto = useMessages("otto");
  const signIn = useMessages("signIn");
  const { usage } = useMessages("app");
  const format = useFormat();
  return useMemo(() => ottoLines({ otto, signIn, usage }, format), [otto, signIn, usage, format]);
}
