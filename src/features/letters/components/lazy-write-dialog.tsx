"use client";

import { Lazy, lazyComponent, useOpenedOnce } from "@/components/ui/lazy";
import type { WriteDialogProps } from "./write-dialog";

const loader = lazyComponent(() => import("./write-dialog").then((m) => m.WriteDialog));

export function LazyWriteDialog(props: WriteDialogProps) {
  return <Lazy loader={loader} wanted={useOpenedOnce(props.open)} props={props} />;
}
