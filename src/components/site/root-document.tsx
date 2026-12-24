import type { ComponentProps } from "react";
import { LoadingScreenHost } from "@/components/mascot/otto-loading-screen";
import { RootFrame } from "./root-frame";

export { rootMetadata, ROOT_VIEWPORT } from "./root-frame";

export function RootDocument({ children, ...frame }: ComponentProps<typeof RootFrame>) {
  return (
    <RootFrame {...frame}>
      <LoadingScreenHost>{children}</LoadingScreenHost>
    </RootFrame>
  );
}
