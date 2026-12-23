"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { errorMessage } from "@/features/account/components/errors";
import { loginHref } from "@/features/account/components/sign-in/next-path";
import { useMe } from "@/features/account/components/use-me";
import { Otto } from "@/components/mascot/otto";
import { SiteButton, siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { IntentLink } from "@/components/site/intent-link";
import { k } from "@/components/site/kit";
import { ROUTES } from "@/components/site/routes";
import { Alert } from "@/components/ui/alert";
import { LivePill } from "@/components/ui/live-pill";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { api } from "@/lib/api/client";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { cn } from "@/lib/utils";
import {
  PAGE_SOURCE,
  readAllSitesMessage,
  readExtensionMessage,
  type ExtensionMessage,
  type PageMessage,
} from "@/features/extension/lib/bridge";
import { CONNECT_PATH } from "@/features/extension/lib/links";
import { forgetExtensionStatus } from "./use-extension-connection";

type Step =
  | { kind: "looking" }
  | { kind: "missing" }
  | { kind: "connecting" }
  | { kind: "connected"; email: string }
  | { kind: "failed"; message: string };

export type ConnectWords = Messages["account"]["extension"]["connect"];

// The bridge script loads with the page, but may answer a moment after it.
const LOOK_MS = 2_500;
const STEP_KEYS = ["open", "fill", "send"] as const;

function post(message: PageMessage) {
  window.postMessage(message, window.location.origin);
}

// The page has no messages provider: its server page hands these words over.
export function ConnectPage({ words }: { words: ConnectWords }) {
  const router = useRouter();
  const { user, loading } = useMe();
  const [step, setStep] = useState<Step>({ kind: "looking" });
  const [attempt, setAttempt] = useState(0);
  const [allSites, setAllSites] = useState<boolean | null>(null);
  const started = useRef(-1);

  async function connect(ready: Extract<ExtensionMessage, { type: "ready" }>) {
    if (!user || started.current === attempt) return;
    started.current = attempt;
    // Already connected to this account: nothing new to hand over.
    if (ready.email === user.email) {
      setStep({ kind: "connected", email: user.email });
      return;
    }
    setStep({ kind: "connecting" });
    try {
      const { token, expiresAt } = await api.connectExtension();
      post({ source: PAGE_SOURCE, type: "token", token, expiresAt });
    } catch (error) {
      setStep({ kind: "failed", message: errorMessage(error) });
    }
  }

  const answer = useEffectEvent((message: ExtensionMessage) => {
    if (message.type === "ready") {
      setAllSites(message.allSites);
      void connect(message);
    } else if (message.type === "connected") {
      forgetExtensionStatus();
      setStep({ kind: "connected", email: message.email });
    } else setStep({ kind: "failed", message: message.message });
  });

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(loginHref(CONNECT_PATH));
      return;
    }
    function onMessage(event: MessageEvent) {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const sites = readAllSitesMessage(event.data);
      if (sites) return setAllSites(sites.granted);
      const message = readExtensionMessage(event.data);
      if (message) answer(message);
    }
    window.addEventListener("message", onMessage);
    post({ source: PAGE_SOURCE, type: "hello" });
    const timer = window.setTimeout(() => {
      setStep((current) => (current.kind === "looking" ? { kind: "missing" } : current));
    }, LOOK_MS);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };
  }, [loading, user, router, attempt]);

  function retry() {
    setStep({ kind: "looking" });
    setAttempt((count) => count + 1);
  }

  const done = step.kind === "connected";
  return (
    <div className="flex flex-col items-center gap-8 text-center">
      <Otto pose={done ? "cheer" : "wave"} size={132} settle lively={!done} />
      <div className="flex flex-col items-center gap-4">
        <h1>{done ? words.doneTitle : words.title}</h1>
        <p className={cn(k.lead, "max-w-md")}>{done ? words.doneIntro : words.intro}</p>
      </div>

      <div aria-live="polite" className="flex w-full flex-col items-center gap-4">
        {loading || step.kind === "looking" ? (
          <LivePill busy>{loading ? words.checkingAccount : words.looking}</LivePill>
        ) : step.kind === "connecting" ? (
          <LivePill busy>{words.connecting}</LivePill>
        ) : step.kind === "connected" ? (
          <ConnectedCard words={words} email={step.email} allSites={allSites} />
        ) : step.kind === "missing" ? (
          <Alert
            variant="info"
            title={words.missing}
            className="w-full max-w-md text-left"
            action={
              <SiteButton variant="ghost" size="sm" onClick={retry}>
                {words.added}
              </SiteButton>
            }
          >
            {CHROME_STORE_URL ? words.missingStore : words.missingSoon}
          </Alert>
        ) : (
          <Alert
            variant="error"
            title={words.failed}
            className="w-full max-w-md text-left"
            action={
              <SiteButton variant="ghost" size="sm" onClick={retry}>
                {words.tryAgain}
              </SiteButton>
            }
          >
            {step.message}
          </Alert>
        )}
      </div>
    </div>
  );
}

function ConnectedCard({
  words,
  email,
  allSites,
}: {
  words: ConnectWords;
  email: string;
  allSites: boolean | null;
}) {
  return (
    <div className={cn(k.card, "w-full max-w-3xl items-center gap-6 p-5 shadow-(--sh-2) sm:p-8")}>
      <LivePill>{fmt(words.connectedAs, { email })}</LivePill>
      <ol className="grid w-full gap-3 text-left sm:grid-cols-3">
        {STEP_KEYS.map((key, index) => (
          <li key={key} className="flex flex-col gap-2 rounded-2xl bg-(--surface-2) p-4 sm:p-5">
            <span className="flex size-7 items-center justify-center rounded-full bg-(--brand) text-[13px] font-semibold text-white tabular-nums">
              {index + 1}
            </span>
            <span className="text-[15px] font-semibold text-(--ink)">{words.steps[key].title}</span>
            <span className="text-sm/relaxed text-pretty text-(--ink-2)">
              {words.steps[key].text}
            </span>
          </li>
        ))}
      </ol>
      {allSites === false ? (
        <div className="flex w-full flex-col items-center gap-3 rounded-2xl border border-(--line) p-4 text-center sm:flex-row sm:p-5 sm:text-left">
          <div className="flex flex-1 flex-col gap-1">
            <span className="text-[15px] font-semibold text-(--ink)">{words.allSites.title}</span>
            <span className="text-sm/relaxed text-pretty text-(--ink-2)">
              {words.allSites.text}
            </span>
          </div>
          <SiteButton
            variant="ghost"
            size="sm"
            onClick={() => post({ source: PAGE_SOURCE, type: "all-sites" })}
          >
            {words.allSites.button}
          </SiteButton>
        </div>
      ) : allSites ? (
        <p className="flex items-center gap-2 text-sm text-(--ink-2)">
          <Icon name="check" />
          {words.allSites.on}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-center gap-3">
        <IntentLink href={ROUTES.dashboardJobs} className={siteButton()}>
          {words.matches}
          <Icon name="arrow" />
        </IntentLink>
        <SiteButton variant="quiet" onClick={() => window.close()}>
          {words.close}
        </SiteButton>
      </div>
    </div>
  );
}
