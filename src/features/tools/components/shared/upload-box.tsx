import { CircleCheck, FileUp } from "lucide-react";
import type { Ref } from "react";
import { siteButton } from "@/components/site/button";
import { Dropzone, type DropzoneProps } from "@/components/ui/dropzone";
import { Spinner } from "@/components/ui/spinner";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { cn } from "@/lib/utils";
import { BOX_BODY, BoxFrame } from "./paste-box";
import { WorkError } from "./workbench";

export type UploadState =
  | { status: "idle" }
  | { status: "reading"; file: File }
  | { status: "read"; file: File; words: number }
  | { status: "failed"; message: string };

export type UploadWords = {
  label: string;
  reading: string;
  read: string;
  choose: string;
  drop: string;
};

type UploadProps = Pick<
  DropzoneProps,
  "onFile" | "onReject" | "accept" | "maxBytes" | "className"
> & {
  state: UploadState;
  words: UploadWords;
  formats: string;
  error?: string | null;
  format: Format;
  ref?: Ref<HTMLDivElement>;
};

export function UploadArea({
  state,
  words,
  formats,
  error,
  format,
  className,
  ref,
  ...drop
}: UploadProps) {
  const reading = state.status === "reading";
  const problem = state.status === "failed" ? state.message : reading ? null : error;
  const said =
    state.status === "reading"
      ? fmt(words.reading, { name: state.file.name })
      : state.status === "read"
        ? `${state.file.name}. ${fmt(words.read, { words: format.number(state.words) })}`
        : "";
  return (
    <div ref={ref} className={cn("flex flex-1 flex-col", BOX_BODY, className)}>
      <Dropzone
        {...drop}
        disabled={reading}
        label={said || [words.label, problem].filter(Boolean).join(". ")}
        className="group/drop m-1.5 flex-1 gap-3 rounded-[10px] border-0 bg-transparent px-4 py-4 duration-150 hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--deep) aria-disabled:bg-transparent data-dragging:bg-(--soft)"
      >
        {state.status === "reading" ? (
          <p className="flex items-center gap-2 text-[15px] text-ink">
            <Spinner />
            <span className="break-all">{said}</span>
          </p>
        ) : state.status === "read" ? (
          <>
            <CircleCheck className="size-6 text-(--deep)" aria-hidden />
            <p className="font-medium break-all text-ink">{state.file.name}</p>
            <p className="text-[14px] text-balance text-muted">
              {fmt(words.read, { words: format.number(state.words) })}
            </p>
          </>
        ) : (
          <>
            <FileUp
              className="size-7 text-(--deep) transition-transform duration-150 group-data-dragging/drop:-translate-y-1"
              strokeWidth={1.6}
              aria-hidden
            />
            <span className={siteButton({ size: "lg" })}>{words.choose}</span>
            <span className="text-[15px] text-muted group-data-dragging/drop:text-ink pointer-coarse:hidden">
              {words.drop}
            </span>
          </>
        )}
      </Dropzone>
      <p role="status" className="sr-only">
        {said}
      </p>
      <div className="flex min-h-11 items-center justify-center px-4 pb-2 text-center text-[14px]/5 text-muted">
        {problem ? <WorkError>{problem}</WorkError> : formats}
      </div>
    </div>
  );
}

export function UploadBox(props: UploadProps) {
  return (
    <BoxFrame
      invalid={props.state.status === "failed" || Boolean(props.error)}
      className="flex-1 border-dashed border-field-line-hover"
    >
      <UploadArea {...props} />
    </BoxFrame>
  );
}

export function focusUpload(box: HTMLElement | null): void {
  box?.querySelector<HTMLElement>('[role="button"]')?.focus();
}
