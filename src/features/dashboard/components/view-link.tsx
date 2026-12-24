"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { IntentLink } from "@/components/site/intent-link";
import { canOpen, openView } from "./open-view";

type Props = Omit<ComponentProps<typeof Link>, "prefetch" | "onNavigate" | "href"> & {
  href: string;
};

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
