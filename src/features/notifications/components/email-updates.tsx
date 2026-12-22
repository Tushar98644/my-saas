"use client";

import { Mail } from "lucide-react";
import { ViewLink } from "@/features/dashboard/components/view-link";
import { useEffect, useId, useRef, useState } from "react";
import { errorMessage } from "@/features/account/components/errors";
import { useMe } from "@/features/account/components/use-me";
import { accountSectionHref } from "@/features/onboarding/components/setup/links";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useMessages } from "@/i18n/client";
import { saveEmailUpdates, useEmailUpdates, type EmailUpdatesData } from "./use-email-updates";

type Answer = "yes" | "not_now";

const SETTINGS = accountSectionHref("reminders");

// Asked once: email works, not opted in, never closed, and either the account is a few days old or its first matches are on screen (never on day 0 before any match).
export function emailCardShows(data: EmailUpdatesData | undefined, matchesShown: boolean): boolean {
  return Boolean(
    data?.emailAvailable && !data.optedIn && data.promptOpen && (!data.newAccount || matchesShown),
  );
}

// Once up it stays until answered, even while its data refetches.
function useAskedOnce(shows: boolean): boolean {
  const [asked, setAsked] = useState(false);
  if (shows && !asked) setAsked(true);
  return asked || shows;
}

// The dashboard's one-tap card: Yes turns the optional emails on, Not now closes the card for good.
export function EmailUpdatesCard({ matchesShown }: { matchesShown: boolean }) {
  const words = useMessages("dashboard").home.emailUpdates;
  const { user } = useMe();
  const userId = user?.id ?? null;
  const { data } = useEmailUpdates(userId);
  const shown = useAskedOnce(emailCardShows(data, matchesShown));
  const titleId = useId();
  const [answered, setAnswered] = useState<Answer | null>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);

  // The pressed key goes away, so focus moves to the line that replaces it.
  useEffect(() => {
    if (answered) doneRef.current?.focus();
  }, [answered]);

  if (!userId || !shown) return null;

  async function answer(choice: Answer) {
    if (!userId) return;
    setAnswered(choice);
    try {
      await saveEmailUpdates(
        userId,
        choice === "yes" ? { optIn: true, source: "card" } : { closePrompt: true },
      );
    } catch (error) {
      setAnswered(null);
      toast({ title: words.failed, description: errorMessage(error), variant: "error" });
    }
  }

  if (answered) {
    return (
      <p
        ref={doneRef}
        tabIndex={-1}
        role="status"
        className="rounded-2xl bg-surface px-4 py-4 text-sm/6 text-muted outline-none sm:px-6"
      >
        {answered === "yes" ? words.on : words.off}{" "}
        <ViewLink href={SETTINGS} className="font-medium text-ink underline">
          {words.change}
        </ViewLink>
      </p>
    );
  }

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col items-start gap-4 rounded-2xl bg-surface px-4 py-5 motion-safe:animate-fade-in sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div className="flex min-w-0 gap-3.5">
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-muted"
        >
          <Mail className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 id={titleId} className="font-sans text-base/6 font-medium text-pretty text-ink">
            {words.title}
          </h2>
          <p className="mt-1 text-sm/6 text-pretty text-muted">{words.body}</p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2 max-sm:w-full max-sm:pl-12.5">
        <Button variant="ghost" size="sm" onClick={() => void answer("not_now")}>
          {words.notNow}
        </Button>
        <Button size="sm" onClick={() => void answer("yes")}>
          {words.yes}
        </Button>
      </div>
    </section>
  );
}

// The account's switch, in the Reminders group: on, off, and back on.
export function EmailUpdatesSwitch() {
  const words = useMessages("account").emailUpdates;
  const failed = useMessages("account").saveFailed;
  const { user } = useMe();
  const userId = user?.id ?? null;
  const { data } = useEmailUpdates(userId);
  const id = useId();
  const hintId = useId();

  if (!userId || !data?.emailAvailable) return null;

  async function toggle(on: boolean) {
    if (!userId) return;
    try {
      await saveEmailUpdates(userId, on ? { optIn: true, source: "account" } : { optIn: false });
      toast({ title: on ? words.on : words.off, variant: "success" });
    } catch (error) {
      toast({ title: failed, description: errorMessage(error), variant: "error" });
    }
  }

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {words.label}
        </label>
        <span id={hintId} className="text-sm text-muted">
          {words.hint}
        </span>
      </div>
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-describedby={hintId}
        checked={data.optedIn}
        onChange={(event) => void toggle(event.target.checked)}
        className="mt-1 size-4 shrink-0 accent-ink"
      />
    </div>
  );
}
