"use client";

import { MapPin } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useLocale } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { countryOptions } from "@/features/eligibility/lib/options";
import type { WorkProfile } from "@/features/eligibility/lib/profile";
import type { JobsSharedWords } from "@/features/jobs/lib/feed/looking-for";
import type { LookingForChoice, PlaceChoice } from "@/features/jobs/lib/feed/types";
import type { SetupGuess } from "@/features/onboarding/lib/types";
import { cn } from "@/lib/utils";
import type { JobsMessages } from "@/features/dashboard/components/i18n";

export type FirstPlace = { country: string; remote: boolean };

// The saved country first, then the settings', Otto's guess and the device's time zone; "" is anywhere.
export function firstPlaceGuess({
  choice,
  savedPlace,
  profile,
  guess,
  timeZoneCountry,
}: {
  choice: LookingForChoice;
  savedPlace: PlaceChoice;
  profile: WorkProfile | null;
  guess: SetupGuess | null;
  timeZoneCountry: string | null;
}): FirstPlace {
  const country = savedPlace.startsWith("c:")
    ? savedPlace.slice(2)
    : choice.place === "anywhere"
      ? ""
      : profile?.country || guess?.country || timeZoneCountry || "";
  return { country, remote: choice.remote };
}

// Null when the saved search already is this place and work type.
export function firstPlaceChoice(
  choice: LookingForChoice,
  savedPlace: PlaceChoice,
  next: FirstPlace,
): LookingForChoice | null {
  const place: PlaceChoice = next.country ? `c:${next.country}` : "anywhere";
  if (place === savedPlace && next.remote === choice.remote) return null;
  return { ...choice, place, remote: next.remote };
}

export type FirstMatchesPlaceProps = {
  // Otto's guess (saved place, settings, resume or time zone); "" when there is none.
  initial: FirstPlace;
  saving: boolean;
  words: JobsMessages["firstRun"];
  card: JobsSharedWords["card"];
  onSave: (place: FirstPlace) => void;
  onLater: () => void;
};

// The only question matching needs on the first visit, asked beside the matches it changes.
export function FirstMatchesPlace({
  initial,
  saving,
  words,
  card,
  onSave,
  onLater,
}: FirstMatchesPlaceProps) {
  const locale = useLocale();
  const countries = useMemo(() => countryOptions(locale), [locale]);
  const [country, setCountry] = useState(initial.country);
  const [remote, setRemote] = useState(initial.remote);
  const countryId = useId();
  const workId = useId();
  // On a phone the place takes one line, so the first card stays high; a tap opens the form.
  const [open, setOpen] = useState(false);
  const short = !open;
  const place =
    countries.find((option) => option.value === initial.country)?.label ?? card.anywhere;
  const work = initial.remote ? card.remoteOnly : card.remoteOrOnsite;
  const line = `${place}, ${work}`;
  return (
    <>
      {short ? (
        <button
          type="button"
          aria-expanded={false}
          aria-label={fmt(card.placeTrigger, { place: line })}
          onClick={() => setOpen(true)}
          className="-my-2 flex min-h-11 w-full items-center gap-2 text-left text-sm/6 text-muted sm:hidden"
        >
          <MapPin aria-hidden className="size-4 shrink-0 text-subtle" />
          <span className="min-w-0 truncate">{line}</span>
          <span className="ml-auto shrink-0 font-medium text-ink underline underline-offset-4">
            {words.change}
          </span>
        </button>
      ) : null}
      <section
        aria-label={words.lead}
        className={cn(
          "flex flex-wrap items-center gap-2.5 rounded-2xl bg-(--paint-blue-soft) px-4 py-2.5 sm:pl-5 sm:[&_select]:h-9",
          short && "max-sm:hidden",
        )}
      >
        <p className="flex flex-[2_1_26rem] items-center gap-2.5 text-sm/6 font-medium text-ink">
          <MapPin aria-hidden className="size-[18px] shrink-0 text-(--paint-blue)" />
          <span>{words.lead}</span>
        </p>
        <div className="flex min-w-0 flex-[1_1_9rem] flex-col">
          <label htmlFor={countryId} className="sr-only">
            {words.country}
          </label>
          <Select
            id={countryId}
            value={country}
            onChange={(event) => setCountry(event.target.value)}
          >
            <option value="">{words.anyCountry}</option>
            {countries.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex min-w-0 flex-[1_1_9rem] flex-col">
          <label htmlFor={workId} className="sr-only">
            {words.work}
          </label>
          <Select
            id={workId}
            value={remote ? "remote" : "any"}
            onChange={(event) => setRemote(event.target.value === "remote")}
          >
            <option value="any">{card.remoteOrOnsite}</option>
            <option value="remote">{card.remoteOnly}</option>
          </Select>
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            disabled={saving}
            aria-busy={saving || undefined}
            onClick={() => onSave({ country, remote })}
          >
            {words.save}
          </Button>
          <Button variant="ghost" size="sm" disabled={saving} onClick={onLater}>
            {words.later}
          </Button>
        </div>
      </section>
    </>
  );
}
