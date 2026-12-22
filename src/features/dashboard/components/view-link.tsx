"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { IntentLink } from "@/components/site/intent-link";
import { canOpen, openView } from "./open-view";

type Props = Omit<ComponentProps<typeof Link>, "prefetch" | "onNavigate" | "href"> & {
  href: string;
};

// A link to one of the app's own pages: shown from what is in the browser, or fetched like any link from elsewhere.
export function ViewLink(props: Props) {
  return (
    <IntentLink
      {...props}
      held={canOpen}
      onNavigate={(event) => {
        if (openView(props.href)) event.preventDefault();
      }}
    />
  );
}
