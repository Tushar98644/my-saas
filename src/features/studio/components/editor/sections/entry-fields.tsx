"use client";

import { useRef } from "react";
import { flushSync } from "react-dom";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMessages } from "@/i18n/client";
import { isPresentDate, patchItem, PRESENT, singleLine } from "../edits";
import { entryFieldId } from "../focus";
import { CHAR_LIMITS } from "../limits";
import type { EntryItem, EntryStore } from "./entry-list";

type TextKey<T> = {
  [K in keyof T]-?: T[K] extends string | undefined ? K : never;
}[keyof T] &
  string;

export type EntryField<T> = {
  key: TextKey<T>;
  label: string;
  max: number;
  placeholder?: string;
  hint?: string;
  optional?: boolean;
  wide?: boolean;
  kind?: "url" | "long";
};

const URL_INPUT = {
  type: "url",
  inputMode: "url",
  autoCapitalize: "none",
  spellCheck: false,
} as const;

export type EntryFieldsProps<T extends EntryItem> = {
  resumeId: string;
  store: EntryStore<T>;
  item: T;
  fields: EntryField<T>[];
  presentLabel?: string;
};

// The first field is the one that takes focus when the entry is added or its details open.
export function EntryFields<T extends EntryItem>({
  resumeId,
  store,
  item,
  fields,
  presentLabel,
}: EntryFieldsProps<T>) {
  const update = (patch: Partial<EntryItem>) =>
    store.edit(resumeId, (items) =>
      patchItem(items, item.id, (current) => ({ ...current, ...patch })),
    );

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map(({ key, label, max, placeholder, hint, optional, wide, kind }, index) => {
        const control = {
          id: index === 0 ? entryFieldId(item.id, "first") : undefined,
          value: String(item[key] ?? ""),
          maxLength: max,
          placeholder,
        };
        return (
          <Field
            key={key}
            label={label}
            hint={hint}
            optional={optional}
            className={wide ? "sm:col-span-2" : undefined}
          >
            {kind === "long" ? (
              <Textarea
                {...control}
                autoResize
                onChange={(event) => update({ [key]: singleLine(event.target.value) })}
              />
            ) : (
              <Input
                {...control}
                {...(kind === "url" ? URL_INPUT : null)}
                onChange={(event) => update({ [key]: event.target.value })}
              />
            )}
          </Field>
        );
      })}
      {presentLabel === undefined ? null : (
        <DateRangeFields
          startDate={item.startDate ?? ""}
          endDate={item.endDate ?? ""}
          presentLabel={presentLabel}
          onChange={update}
        />
      )}
    </div>
  );
}

type DateRange = { startDate: string; endDate: string };

function DateRangeFields({
  startDate,
  endDate,
  presentLabel,
  onChange,
}: DateRange & { presentLabel: string; onChange: (patch: Partial<DateRange>) => void }) {
  const endRef = useRef<HTMLInputElement>(null);
  const present = isPresentDate(endDate);
  const t = useMessages("studioSections").dates;

  function togglePresent(checked: boolean) {
    if (checked) {
      onChange({ endDate: PRESENT });
      return;
    }
    flushSync(() => onChange({ endDate: "" }));
    endRef.current?.focus();
  }

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:col-span-2">
      <Field label={t.start}>
        <Input
          value={startDate}
          onChange={(event) => onChange({ startDate: event.target.value })}
          maxLength={CHAR_LIMITS.date}
          placeholder={t.startPlaceholder}
        />
      </Field>
      <Field label={t.end}>
        <Input
          ref={endRef}
          value={endDate}
          disabled={present}
          onChange={(event) => onChange({ endDate: event.target.value })}
          maxLength={CHAR_LIMITS.date}
          placeholder={t.endPlaceholder}
        />
      </Field>
      <label className="col-start-2 inline-flex min-h-11 items-center gap-3 text-sm text-ink">
        <input
          type="checkbox"
          checked={present}
          onChange={(event) => togglePresent(event.target.checked)}
          className="size-5 shrink-0 accent-(--paint-blue)"
        />
        {presentLabel}
      </label>
    </div>
  );
}
