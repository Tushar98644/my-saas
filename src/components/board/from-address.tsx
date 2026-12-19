"use client";

import { useSyncExternalStore, type ComponentProps } from "react";
import { CityPage } from "./city-page";
import { CompanyPage } from "./company-page";

// Pages kept as one static file, whose last word is in the address: the browser reads it once the page is shown.

const never = () => () => {};
const useAddress = (read: () => string) => useSyncExternalStore(never, read, () => null);

// /company/<slug>, in any language: the last part of the path.
const slugOf = () =>
  decodeURIComponent(window.location.pathname.replace(/\/+$/, "").split("/").at(-1) ?? "")
    .toLowerCase()
    .slice(0, 100);
const wordsOf = () => (new URLSearchParams(window.location.search).get("q") ?? "").slice(0, 100);

export function CompanyFromAddress() {
  const slug = useAddress(slugOf);
  return slug === null ? null : <CompanyPage key={slug} slug={slug} />;
}

// A city's page keeps the search it was opened with (?q=), which the static file can't know.
export function CityFromAddress(props: Omit<ComponentProps<typeof CityPage>, "q" | "fixture">) {
  const q = useAddress(wordsOf) ?? "";
  return <CityPage key={q} {...props} q={q} />;
}
