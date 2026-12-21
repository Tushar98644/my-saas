"use client";

import { lazy, Suspense } from "react";
import type { NotFoundViewProps } from "./not-found-view";

const View = lazy(() =>
  import("./not-found-view").then((module) => ({ default: module.NotFoundView })),
);

export function LazyNotFoundView(props: NotFoundViewProps) {
  return (
    <Suspense>
      <View {...props} />
    </Suspense>
  );
}
