"use client";

import { Otto, type OttoProps } from "./otto";

// A client part, so a page's RSC payload carries his props and not his whole drawing (6 KB).
export function OttoClient(props: OttoProps) {
  return <Otto {...props} />;
}
