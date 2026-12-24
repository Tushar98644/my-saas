"use client";

import { ArrowUpRight } from "lucide-react";
import type { ClipboardEvent, RefObject } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { TabPanel } from "@/components/ui/tabs";
import { TEXT_LIMITS } from "@/config/plans";
import { BOX_BODY, PasteText } from "@/features/tools/components/shared/paste-box";
import { WORK_LINK } from "@/features/tools/components/shared/workbench";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import { cn } from "@/lib/utils";
import { InputCard } from "./input-head";
import { isJobLink, isPostText, type JobMode } from "./inputs";
import type { HiringSystemLink } from "./job-link";
import type { JobLinkReader } from "./use-job-link";

const pasted = (event: ClipboardEvent) => event.clipboardData.getData("text").trim();

type LinkWords = MatchCheckMessages["link"];

function SystemLine({ system, t }: { system: HiringSystemLink; t: LinkWords }) {
  return (
    <p className="text-sm/6 text-muted">
      {fmt(t.system, { name: system.name })}{" "}
      <a
        href={system.href}
        target="_blank"
        rel="noopener"
        className={cn(WORK_LINK, "inline-flex items-center gap-0.5")}
      >
        {fmt(t.guide, { name: system.name })}
        <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
        <span className="sr-only"> {t.newTab}</span>
      </a>
    </p>
  );
}

function TextButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(WORK_LINK, "mt-1.5 self-start text-sm/6")}
    >
      {children}
    </button>
  );
}

type LinkPanelProps = {
  reader: JobLinkReader;
  linkRef: RefObject<HTMLInputElement | null>;
  error: string | null;
  onShowText: () => void;
  t: LinkWords;
};

function LinkPanel({ reader, linkRef, error, onShowText, t }: LinkPanelProps) {
  const { read, reading } = reader;
  const posting = read?.ok && !reading ? read.posting : null;
  const meta = posting ? [posting.company, posting.location].filter(Boolean).join(" · ") : "";
  const shownError = reading ? null : (reader.error ?? error);
  return (
    <div className="flex flex-col gap-3">
      <Field
        label={t.label}
        hideLabel
        error={shownError}
        hint={shownError || reading || posting ? null : t.hint}
      >
        <Input
          ref={linkRef}
          type="url"
          className="bg-surface"
          inputMode="url"
          value={reader.link}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="https://"
          enterKeyHint="go"
          onFocus={reader.prepare}
          onChange={(event) => reader.edit(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            void reader.readLink();
          }}
          onPaste={(event) => {
            const text = pasted(event);
            const whole = event.currentTarget.value.trim() === "" || isJobLink(text);
            if (!text || !(whole || isPostText(text))) return;
            event.preventDefault();
            reader.edit(text);
            void reader.readLink(text);
          }}
        />
      </Field>
      <p aria-live="polite" className="sr-only">
        {reading
          ? t.readingStatus
          : posting
            ? fmt(t.readStatus, { title: posting.title || t.untitledStatus })
            : (shownError ?? "")}
      </p>
      {reading ? (
        <p aria-hidden className="-mt-1 text-sm text-muted">
          {t.reading}
        </p>
      ) : null}
      {posting && read?.ok ? (
        <div className="flex flex-col rounded-xl bg-surface px-4 py-3 shadow-(--ring)">
          <p className="text-[14px]/5 text-muted">{t.from}</p>
          <p className="mt-0.5 text-[15px]/6 font-semibold break-words text-ink">
            {posting.title || t.untitled}
          </p>
          {meta ? <p className="text-sm/6 text-muted">{meta}</p> : null}
          {read.system ? <SystemLine system={read.system} t={t} /> : null}
          <TextButton onClick={onShowText}>{t.seeText}</TextButton>
        </div>
      ) : null}
      {reader.error && !reading ? (
        <div className="-mt-1 flex flex-col">
          {read?.system ? <SystemLine system={read.system} t={t} /> : null}
          <TextButton onClick={onShowText}>{t.pasteInstead}</TextButton>
        </div>
      ) : null}
    </div>
  );
}

export type JobPostCardProps = {
  mode: JobMode;
  onModeChange: (mode: JobMode) => void;
  text: string;
  onTextChange: (text: string) => void;
  error: string | null;
  textRef: RefObject<HTMLTextAreaElement | null>;
  linkRef: RefObject<HTMLInputElement | null>;
  reader: JobLinkReader;
  onFocus: () => void;
  onShowText: () => void;
  onPasteLink: (link: string) => void;
  t: MatchCheckMessages;
  format: Format;
};

export function JobPostCard({
  mode,
  onModeChange,
  text,
  onTextChange,
  error,
  textRef,
  linkRef,
  reader,
  onFocus,
  onShowText,
  onPasteLink,
  t,
  format,
}: JobPostCardProps) {
  return (
    <InputCard
      title={t.post.title}
      label={t.post.tabs}
      tabs={[
        { value: "paste", text: t.pasteText },
        { value: "link", text: t.post.link, warm: reader.prepare },
      ]}
      invalid={Boolean(error) && mode === "paste"}
      value={mode}
      onValueChange={(value) => onModeChange(value === "link" ? "link" : "paste")}
    >
      <TabPanel value="paste" tabIndex={-1} className="flex flex-1 flex-col">
        <PasteText
          ref={textRef}
          label={t.post.label}
          hint={t.post.hint}
          error={error}
          value={text}
          max={TEXT_LIMITS.jobPostChars}
          format={format}
          spellCheck={false}
          placeholder={t.post.placeholder}
          onFocus={onFocus}
          onText={onTextChange}
          onTake={(pasted) => {
            if (!isJobLink(pasted)) return false;
            onPasteLink(pasted);
            return true;
          }}
        />
      </TabPanel>
      <TabPanel value="link" tabIndex={-1} className={cn("p-4", BOX_BODY)}>
        <LinkPanel
          reader={reader}
          linkRef={linkRef}
          error={error}
          onShowText={onShowText}
          t={t.link}
        />
      </TabPanel>
    </InputCard>
  );
}
