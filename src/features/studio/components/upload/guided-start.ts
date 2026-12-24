import { lazyComponent } from "@/components/ui/lazy";

let requested = false;

export const guidedDraftLoader = lazyComponent(() =>
  import("./guided-draft").then((m) => m.GuidedDraft),
);

export function requestGuidedDraft(): void {
  requested = true;
  void guidedDraftLoader.load().catch(() => {});
}

export function guidedDraftRequested(): boolean {
  return requested;
}

export function clearGuidedDraft(): void {
  requested = false;
}
