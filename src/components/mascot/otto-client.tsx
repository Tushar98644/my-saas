"use client";

import { Otto, type OttoProps } from "./otto";

// Otto for server pages that only show him: as a client part, a page's RSC payload carries his props instead of his
// whole drawing (about 6 KB, stored again with every cached page). The server still draws the same SVG into the HTML.
export function OttoClient(props: OttoProps) {
  return <Otto {...props} />;
}
