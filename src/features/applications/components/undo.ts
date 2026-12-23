"use client";

import { failToast } from "@/features/account/components/fail-toast";
import { undoToast } from "@/components/ui/undo-toast";
import type { Application } from "@/features/applications/lib/schema";
import { commitDelete, hideApplication, restoreApplication } from "./use-applications";

// Gone from the list at once, from the server when the Undo toast closes.
export function deleteWithUndo(
  application: Application,
  { title, cantDelete, onUndo }: { title: string; cantDelete: string; onUndo?: () => void },
): void {
  hideApplication(application, () => toastHandle.commit());
  const toastHandle = undoToast({
    title,
    description: application.company,
    onUndo: () => {
      restoreApplication(application);
      onUndo?.();
    },
    onCommit: (options) => {
      commitDelete(application, options).catch((error: unknown) => failToast(cantDelete, error));
    },
  });
}

// An application was just logged: when Otto reminds about it, and Undo.
export function loggedToast(
  application: Application,
  {
    title,
    remind,
    cantUndo,
    onUndo,
  }: {
    title: string;
    remind: (followUpAt: number) => string;
    cantUndo: string;
    onUndo?: () => void;
  },
): void {
  const { followUpAt } = application;
  undoToast({
    title,
    description: followUpAt === null ? undefined : remind(followUpAt),
    onUndo: () => {
      onUndo?.();
      hideApplication(application);
      commitDelete(application, { keepalive: false }).catch((error: unknown) =>
        failToast(cantUndo, error),
      );
    },
  });
}
