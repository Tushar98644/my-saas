"use client";

import { use } from "react";
import { MessagesContext } from "@/i18n/provider";
import { OttoFrame, type OttoFrameProps } from "./otto-frame";

export function OttoNamed(props: OttoFrameProps) {
  const title = use(MessagesContext)?.messages.common?.otto ?? "Otto the otter";
  return <OttoFrame {...props} title={title} />;
}
