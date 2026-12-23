"use client";

import { dismissToast, toast } from "./toast";

const UNDO_MS = 6_000;

export type UndoToastOptions = {
  title: string;
  description?: string;
  onUndo: () => void;
  onCommit?: (options: { keepalive: boolean }) => void;
  // The Undo key in the reader's language.
  undoLabel?: string;
};

export type UndoHandle = {
  undo: () => void;
  // Now, without waiting for the toast to close.
  commit: () => void;
};

export function undoToast({
  title,
  description,
  onUndo,
  onCommit,
  undoLabel = "Undo",
}: UndoToastOptions): UndoHandle {
  if (typeof window === "undefined") return { undo: () => {}, commit: () => {} };
  let settled = false;

  function commit(keepalive: boolean) {
    if (settled) return;
    settled = true;
    window.removeEventListener("pagehide", onPageHide);
    onCommit?.({ keepalive });
  }

  function onPageHide() {
    commit(true);
  }

  if (onCommit) window.addEventListener("pagehide", onPageHide);

  function drop() {
    settled = true;
    window.removeEventListener("pagehide", onPageHide);
  }

  const id = toast({
    title,
    description,
    durationMs: UNDO_MS,
    action: { label: undoLabel, onAction: onUndo },
    onClose: (reason) => {
      if (reason === "action") drop();
      else commit(false);
    },
  });

  return {
    undo: () => {
      if (settled) return;
      drop();
      dismissToast(id);
      onUndo();
    },
    commit: () => {
      if (settled) return;
      commit(false);
      dismissToast(id);
    },
  };
}
