"use client";

import { CircleExclamationPoint, ClipboardPaste, X } from "lucide-react";
import {
  useId,
  useRef,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from "react";
import { useFieldWords } from "@/components/ui/field-words";
import type { Format } from "@/i18n/intl";
import { cn } from "@/lib/utils";

const never = () => () => {};
const canRead = () => typeof navigator.clipboard?.readText === "function";

const ACTION =
  "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium transition-colors duration-150 pointer-coarse:h-11 pointer-coarse:px-4 [&_svg]:size-4";

export const BOX_BODY = "min-h-54 sm:min-h-74";

// One field made of parts: a head (its switch), the text and a foot. Only the outside has a line.
export function BoxFrame({
  invalid = false,
  className,
  ...props
}: ComponentProps<"div"> & { invalid?: boolean }) {
  return (
    <div
      {...props}
      data-invalid={invalid || undefined}
      className={cn(
        "flex min-w-0 flex-col overflow-clip rounded-2xl border border-field-line bg-field transition-[border-color,box-shadow] duration-150 hover:border-field-line-hover has-data-dragging:border-(--deep) data-invalid:border-fail keys:has-[textarea:focus-visible,input:focus-visible]:border-(--deep) keys:has-[textarea:focus-visible,input:focus-visible]:ring-4 keys:has-[textarea:focus-visible,input:focus-visible]:ring-(--soft)",
        className,
      )}
    />
  );
}

type PasteTextProps = Omit<
  ComponentProps<"textarea">,
  "value" | "onChange" | "onPaste" | "ref" | "children"
> & {
  label: string;
  // The label in sight, over the box; else the card's band already says it.
  named?: boolean;
  hint: ReactNode;
  error?: ReactNode;
  value: string;
  onText: (text: string) => void;
  onClear?: () => void;
  // Takes what was pasted into the empty box somewhere else, as a link to read: true when it did.
  onTake?: (pasted: string) => boolean;
  max: number;
  count?: number;
  format: Format;
  ref?: Ref<HTMLTextAreaElement>;
};

export function PasteText({
  label,
  named = false,
  hint,
  error,
  value,
  onText,
  onClear,
  onTake,
  max,
  count = value.trim().length,
  format,
  className,
  ref,
  ...props
}: PasteTextProps) {
  const own = useId();
  const id = props.id ?? own;
  const words = useFieldWords();
  const box = useRef<HTMLTextAreaElement | null>(null);
  const pasteable = useSyncExternalStore(never, canRead, () => false);
  const empty = value === "";
  const counting = !error && count > 0;

  async function paste() {
    const text = await navigator.clipboard.readText().catch(() => "");
    if (text.trim() && !onTake?.(text.trim())) onText(text.slice(0, props.maxLength));
    // A phone's keyboard would cover what was just pasted.
    if (!text || !matchMedia("(pointer: coarse)").matches) box.current?.focus();
  }

  return (
    <div className={cn("flex flex-1 flex-col", BOX_BODY)}>
      {named ? null : (
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
      )}
      <textarea
        {...props}
        ref={(node) => {
          box.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        id={id}
        value={value}
        aria-describedby={error ? `${id}-error` : `${id}-hint`}
        aria-invalid={error ? true : undefined}
        onChange={(event) => onText(event.target.value)}
        onPaste={(event) => {
          if (event.currentTarget.value.trim() !== "") return;
          if (onTake?.(event.clipboardData.getData("text").trim())) event.preventDefault();
        }}
        className={cn(
          "block min-h-36 w-full flex-1 resize-none scroll-mt-40! bg-transparent px-4 pt-3.5 pb-1 text-[16px]/[1.6] text-ink outline-hidden placeholder:text-subtle",
          className,
        )}
      />
      <div className="flex min-h-14 items-center justify-between gap-3 py-2 pr-2.5 pl-4 text-[14px]/5 text-muted">
        <div className="grid min-w-0 *:[grid-area:1/1]">
          <p id={`${id}-hint`} className={cn((error || counting) && "invisible")}>
            {hint}
          </p>
          {counting ? (
            <p className={cn("tabular-nums", count > max && "font-medium text-fail-ink")}>
              {format.number(count)} / {format.number(max)}
            </p>
          ) : null}
          {error ? (
            <p
              id={`${id}-error`}
              className="flex items-start gap-1.5 font-medium text-pretty text-fail-ink"
            >
              <CircleExclamationPoint className="mt-0.5 size-4 flex-none" aria-hidden />
              {error}
            </p>
          ) : null}
        </div>
        {empty ? (
          <button
            type="button"
            onClick={() => void paste()}
            className={cn(
              ACTION,
              "flex-none bg-(--soft) text-(--deep) hover:bg-(--deep) hover:text-white",
              !pasteable && "invisible",
            )}
          >
            <ClipboardPaste aria-hidden />
            {words.paste}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (onClear) onClear();
              else onText("");
              box.current?.focus();
            }}
            className={cn(ACTION, "flex-none text-muted hover:bg-surface-strong/70 hover:text-ink")}
          >
            <X aria-hidden />
            {words.clear}
          </button>
        )}
      </div>
    </div>
  );
}

export function PasteBox({ named = false, ...props }: PasteTextProps) {
  const id = useId();
  const box = (
    <BoxFrame invalid={Boolean(props.error)}>
      <PasteText {...props} id={id} named={named} />
    </BoxFrame>
  );
  if (!named) return box;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-medium text-ink">
        {props.label}
      </label>
      {box}
    </div>
  );
}
