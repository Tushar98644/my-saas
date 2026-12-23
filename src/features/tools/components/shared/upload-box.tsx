import { CircleCheck } from "lucide-react";
import type { Ref } from "react";
import { siteButton } from "@/components/site/button";
import { Dropzone, type DropzoneProps } from "@/components/ui/dropzone";
import { Spinner } from "@/components/ui/spinner";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { cn } from "@/lib/utils";
import { WORK_BOX, WorkError } from "./workbench";

export type UploadState =
  | { status: "idle" }
  | { status: "reading"; file: File }
  | { status: "read"; file: File; words: number }
  | { status: "failed"; message: string };

export type UploadWords = {
  // What the box is for, to a screen reader.
  label: string;
  reading: string;
  read: string;
  // The button, and the line under it where a file can be dropped.
  choose: string;
  drop: string;
};

// A tool's file box, with everything that can happen to the file. `error` says why the tool can't start with what is
// here; while a file is read it waits. `formats` is the line under the box: the types and the size.
export function UploadBox({
  state,
  words,
  formats,
  error,
  format,
  className,
  ref,
  ...drop
}: Pick<DropzoneProps, "onFile" | "onReject" | "accept" | "maxBytes" | "className"> & {
  state: UploadState;
  words: UploadWords;
  formats: string;
  error?: string | null;
  format: Format;
  ref?: Ref<HTMLDivElement>;
}) {
  const reading = state.status === "reading";
  const problem = state.status === "failed" ? state.message : reading ? null : error;
  const said =
    state.status === "reading"
      ? fmt(words.reading, { name: state.file.name })
      : state.status === "read"
        ? `${state.file.name}. ${fmt(words.read, { words: format.number(state.words) })}`
        : "";
  return (
    <div ref={ref} className="flex flex-col gap-2">
      <Dropzone
        {...drop}
        disabled={reading}
        label={said || [words.label, problem].filter(Boolean).join(". ")}
        className={cn(
          "gap-3 rounded-xl border border-solid bg-(--surface-2) py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          WORK_BOX,
          problem ? "border-fail" : "border-border",
          className,
        )}
      >
        {state.status === "reading" ? (
          <p className="flex items-center gap-2 text-sm text-ink">
            <Spinner />
            <span className="break-all">{said}</span>
          </p>
        ) : state.status === "read" ? (
          <>
            <CircleCheck className="size-6 text-pass" aria-hidden />
            <p className="font-medium break-all text-ink">{state.file.name}</p>
            <p className="text-sm text-balance text-muted">
              {fmt(words.read, { words: format.number(state.words) })}
            </p>
          </>
        ) : (
          <>
            {/* The whole box is the button; this is where the eye goes. */}
            <span className={siteButton({ size: "lg" })}>{words.choose}</span>
            <span className="text-[15px] text-muted pointer-coarse:hidden">{words.drop}</span>
          </>
        )}
      </Dropzone>
      <p role="status" className="sr-only">
        {said}
      </p>
      {problem ? (
        <WorkError>{problem}</WorkError>
      ) : (
        <p className="text-center text-sm text-muted">{formats}</p>
      )}
    </div>
  );
}

// Brings the reader to the box when a press finds it empty.
export function focusUpload(box: HTMLElement | null): void {
  box?.querySelector<HTMLElement>('[role="button"]')?.focus();
}
