"use client";

import { memo, useState, type ChangeEvent } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useMessages } from "@/i18n/client";
import type { Basics } from "@/features/resume/lib/schema";
import { CHAR_LIMITS } from "../limits";
import { LinksEditor } from "./links-editor";
import { ResumeLanguage, SHOW_RESUME_LANGUAGE } from "../resume-language";
import { editResume, useResumeValue } from "../use-editor";

const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type BasicsKey = Exclude<keyof Basics, "links">;

export const BasicsForm = memo(function BasicsForm({ resumeId }: { resumeId: string }) {
  const basics = useResumeValue(resumeId, (resume) => resume.basics, undefined);
  const [checkEmail, setCheckEmail] = useState(false);
  const t = useMessages("studioSections").basics;
  if (!basics) return null;

  // An email field drops a trailing space, so typing one can change nothing.
  const control = (key: BasicsKey) => ({
    value: basics[key],
    maxLength: CHAR_LIMITS[key],
    "data-basics": key,
    onChange: ({ target: { value } }: ChangeEvent<HTMLInputElement>) =>
      editResume(resumeId, (resume) =>
        resume.basics[key] === value
          ? resume
          : { ...resume, basics: { ...resume.basics, [key]: value } },
      ),
  });

  const email = basics.email.trim();
  const emailError =
    checkEmail && email !== "" && !LOOKS_LIKE_EMAIL.test(email) ? t.emailIncomplete : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.name}>
          <Input {...control("name")} autoComplete="name" placeholder="Alex Morgan" />
        </Field>
        <Field label={t.headline} optional>
          <Input {...control("headline")} placeholder={t.headlinePlaceholder} />
        </Field>
        <Field label={t.email} error={emailError}>
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            {...control("email")}
            onBlur={() => setCheckEmail(true)}
            placeholder="alex@example.com"
          />
        </Field>
        <Field label={t.phone} optional>
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            {...control("phone")}
            placeholder="+1 555 0100"
          />
        </Field>
        <Field label={t.location} optional hint={t.locationHint} className="sm:col-span-2">
          <Input {...control("location")} placeholder={t.locationPlaceholder} />
        </Field>
      </div>
      <LinksEditor resumeId={resumeId} links={basics.links} />
      {SHOW_RESUME_LANGUAGE ? <ResumeLanguage resumeId={resumeId} /> : null}
    </div>
  );
});
