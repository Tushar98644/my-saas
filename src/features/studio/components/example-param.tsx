"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { isEnabledLocale } from "@/i18n/config";
import { useStudioHydrated } from "@/features/resume/lib/store/resume-store";

// The resume examples' "Start from this example" button (src/lean/client/example.ts) comes here.
const EXAMPLE_PARAM = "example";
const EXAMPLE_LANG_PARAM = "lang";

// /studio?example=<slug>[&lang=<locale>] adds a copy of that example in that language and opens it on Fix; a Free
// account with a resume already saved is asked for room first, and replacing the old one opens the example after all.
export function ExampleParam() {
  const params = useSearchParams();
  const slug = params.get(EXAMPLE_PARAM);
  const lang = params.get(EXAMPLE_LANG_PARAM);
  const hydrated = useStudioHydrated();

  useEffect(() => {
    if (!hydrated || !slug) return;
    // Next patches replaceState in its own mount effect, which runs after this one: wait a tick.
    const timer = window.setTimeout(() => {
      const url = new URL(window.location.href);
      for (const key of [EXAMPLE_PARAM, EXAMPLE_LANG_PARAM]) url.searchParams.delete(key);
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
      const locale = lang && isEnabledLocale(lang) ? lang : "en";
      // Loaded only here: it carries every sample resume (117 KB), which most people never open.
      const open = () =>
        void import("./open-example").then((m) => m.openExampleInStudio(slug, open, locale));
      open();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [hydrated, slug, lang]);

  return null;
}
