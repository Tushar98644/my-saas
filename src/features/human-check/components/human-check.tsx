"use client";

import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { HumanCheck } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { drawCheck } from "./turnstile";

let last: Promise<unknown> = Promise.resolve();

export function passCheck(check: HumanCheck): Promise<string | null> {
  const proof = last.then(
    () =>
      new Promise<string | null>((answer) => {
        const host = document.body.appendChild(document.createElement("div"));
        const root = createRoot(host);
        const end = (token: string | null) => {
          root.unmount();
          host.remove();
          answer(token);
        };
        root.render(<HumanCheckDialog check={check} onEnd={end} />);
      }),
  );
  last = proof.catch(() => {});
  return proof;
}

export function HumanCheckDialog({
  check,
  onEnd,
}: {
  check: HumanCheck;
  onEnd: (token: string | null) => void;
}) {
  const { words } = check;
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const leave = () => onEnd(null);
    window.addEventListener("popstate", leave);
    const erase = drawCheck(box.current!, check, onEnd, () => setFailed(true));
    return () => {
      window.removeEventListener("popstate", leave);
      erase();
    };
  }, [check, onEnd]);

  return (
    <Dialog
      open
      id="human-check"
      onOpenChange={() => onEnd(null)}
      size="sm"
      title={words.title}
      description={words.text}
      closeLabel={words.cancel}
      footer={
        <Button variant="secondary" onClick={() => onEnd(null)}>
          {words.cancel}
        </Button>
      }
    >
      {failed ? (
        <p role="alert" className="mb-3 text-sm font-medium text-fail-ink">
          {words.failed}
        </p>
      ) : null}
      {/* The widget's own height, so nothing moves when it arrives. */}
      <div
        ref={box}
        className={cn(
          "mx-[clamp(-24px,calc((100%-300px)/2),0px)] leading-[0]",
          !failed && "min-h-16.25 max-[359px]:min-h-35",
        )}
      />
    </Dialog>
  );
}
