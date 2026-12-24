import type { ReactNode } from "react";

export function StillLoadingScreen({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="contents">{children}</div>
      <div role="status" aria-live="polite" className="sr-only" />
    </>
  );
}
