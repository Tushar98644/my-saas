"use client";

// The job alert: a role, a place and a level, saved as the person's "Looking for", with the weekly jobs email turned on.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveLookingForChoice, useWorkProfile } from "@/components/eligibility/use-work-profile";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { api } from "@/lib/api/client";
import {
  LOOKING_FOR_LIMITS,
  NO_CHOICE,
  PLACE_GROUPS,
  SENIORITIES,
  type LookingForChoice,
  type PlaceChoice,
  type Seniority,
} from "@/lib/job-feed/types";
import { cn } from "@/lib/utils";
import { alertRole, keepAlert, takeAlert } from "./alert-choice";
import s from "./board.module.css";
import f from "./fixes.module.css";
import { SuggestBox } from "./search-bar";
import { useViewer } from "./use-viewer";
import { useBoardWords } from "./words";

const ROLES = ["role"] as const;

export function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" strokeLinejoin="round" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" strokeLinecap="round" />
    </svg>
  );
}

export function JobAlert({
  open,
  onClose,
  countries,
  prefill = "",
  search = {},
  signInHref,
  arrived = false,
  hasResume = null,
  emailsOn = true,
  fixture = false,
}: {
  open: boolean;
  onClose: () => void;
  countries: string[];
  // The board's search words start the role box, and its place and level the rest, over what was saved before.
  prefill?: string;
  search?: Partial<Pick<LookingForChoice, "place" | "remote" | "level">>;
  // Where a signed-out person signs in, the last step; they come back to the board with `arrived`.
  signInHref: () => string;
  // Just back from signing in: the choices made before it are saved at once.
  arrived?: boolean;
  // The weekly email goes only to people with a resume, and to nobody while the emails are off.
  hasResume?: boolean | null;
  emailsOn?: boolean;
  fixture?: boolean;
}) {
  const words = useBoardWords();
  const t = words.t.alert;
  const { addResume } = useMessages("boardFrame").nav;
  const dialog = useRef<HTMLDialogElement>(null);
  const { user, loading } = useViewer();
  const work = useWorkProfile();
  const kept = work.status === "ready" ? work.lookingFor : NO_CHOICE;

  const [choice, setChoice] = useState<LookingForChoice>(kept);
  const [typed, setTyped] = useState("");
  const [optedIn, setOptedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"save" | "role" | null>(null);
  const [done, setDone] = useState(false);
  const waiting = useRef<LookingForChoice | null>(null);
  const userId = user?.id;

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      const before = arrived ? takeAlert() : null;
      waiting.current = before;
      const words = prefill.trim();
      const sameRole = !words || words.toLowerCase() === kept.role?.title.toLowerCase();
      setChoice(before ?? { ...kept, ...search, role: sameRole ? kept.role : null });
      setTyped(before?.role?.title ?? (words || (kept.role?.title ?? "")));
      setError(null);
      setDone(false);
      setBusy(!!before);
      el.showModal();
      if (userId)
        api
          .emailUpdates()
          .then((r) => setOptedIn(r.optedIn))
          .catch(() => null);
    } else if (!open && el.open) el.close();
    // Read the saved choice each time it opens, not while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = async (id: string, next: LookingForChoice) => {
    setBusy(true);
    setError(null);
    try {
      await saveLookingForChoice(id, next);
      await api.saveEmailUpdates({ optIn: true, source: "account" });
      setDone(true);
    } catch {
      setError("save");
    } finally {
      setBusy(false);
    }
  };

  // Back from signing in: once the account's own choices are read, the ones made before are saved over them.
  const read = work.status === "ready" || work.status === "error";
  useEffect(() => {
    const before = waiting.current;
    if (!open || !userId || !read || !before) return;
    waiting.current = null;
    void save(userId, before);
  }, [open, userId, read]);

  const place = choice.remote ? "remote" : (choice.place ?? "anywhere");
  const setPlace = (value: string) =>
    setChoice((c) =>
      value === "remote"
        ? { ...c, remote: true, place: "anywhere" as PlaceChoice }
        : { ...c, remote: false, place: value as PlaceChoice },
    );

  const start = () => {
    const role = alertRole(typed, choice.role);
    if (!role) {
      setError("role");
      document.getElementById("alert-role")?.focus();
      return;
    }
    // What the form shows is what is saved: no place picked reads "Anywhere".
    const next = { ...choice, role, place: choice.place ?? ("anywhere" as const) };
    setChoice(next);
    if (userId) return void save(userId, next);
    keepAlert(next);
    window.location.assign(signInHref());
  };

  const stop = async () => {
    setBusy(true);
    try {
      await api.saveEmailUpdates({ optIn: false });
      onClose();
    } catch {
      setError("save");
    } finally {
      setBusy(false);
    }
  };

  const needsResume = hasResume !== true;

  return (
    <dialog
      ref={dialog}
      className={s.alertBox}
      aria-labelledby="alert-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className={s.alertHead}>
        <span className={s.alertBell}>
          <BellIcon />
        </span>
        <h2 id="alert-title">{done ? t.savedTitle : t.title}</h2>
        <button type="button" className={s.alertX} aria-label={words.t.close} onClick={onClose}>
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {done ? (
        <div role="status">
          <p className={s.alertNote}>
            {choice.role?.title
              ? `${choice.role.title.charAt(0).toUpperCase()}${choice.role.title.slice(1)}. `
              : ""}
            {!emailsOn
              ? t.off
              : needsResume
                ? t.needsResume
                : user
                  ? fmt(t.weeklyTo, { email: user.email })
                  : t.weekly}
          </p>
          <div className={s.alertActions}>
            {needsResume ? (
              <Link className={cn(s.alertGo, f.alertLink)} href="/dashboard">
                {addResume}
              </Link>
            ) : null}
            <button
              type="button"
              className={needsResume ? s.alertLater : s.alertGo}
              onClick={onClose}
            >
              {t.done}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className={s.alertNote}>
            {emailsOn ? t.intro : t.introOff}
            {emailsOn && needsResume ? ` ${t.introResume}` : ""}
          </p>

          <span className={s.alertLabel} aria-hidden>
            {t.role}
          </span>
          <SuggestBox
            field="what"
            id="alert-role"
            label={t.role}
            placeholder={t.roleHint}
            value={typed}
            className={f.alertRole}
            fixture={fixture}
            kinds={ROLES}
            quiet
            maxLength={LOOKING_FOR_LIMITS.titleChars}
            onType={(next) => {
              setTyped(next);
              setError(null);
            }}
            onPick={setTyped}
          />

          <div className={s.alertPair}>
            <label>
              <span className={s.alertLabel}>{t.location}</span>
              <select value={place} onChange={(event) => setPlace(event.target.value)}>
                <option value="anywhere">{t.anywhere}</option>
                <option value="remote">{t.remote}</option>
                <optgroup label={t.regions}>
                  {PLACE_GROUPS.map((g) => (
                    <option key={g} value={`g:${g}`}>
                      {t.group[g]}
                    </option>
                  ))}
                </optgroup>
                {open && countries.length ? (
                  <optgroup label={t.countries}>
                    {countries.map((code) => (
                      <option key={code} value={`c:${code}`}>
                        {words.country(code)}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
              </select>
            </label>
            <label>
              <span className={s.alertLabel}>{t.level}</span>
              <select
                value={choice.level ?? ""}
                onChange={(event) =>
                  setChoice((c) => ({
                    ...c,
                    level: (event.target.value || null) as Seniority | null,
                  }))
                }
              >
                <option value="">{t.anyLevel}</option>
                {SENIORITIES.map((level) => (
                  <option key={level} value={level}>
                    {words.level(level)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error ? (
            <p className={s.alertError} role="alert">
              {error === "role" ? t.needRole : t.failed}
            </p>
          ) : null}

          <div className={s.alertActions}>
            <button type="button" className={s.alertGo} disabled={busy || loading} onClick={start}>
              {busy ? t.saving : !user ? t.signIn : optedIn ? t.save : t.start}
            </button>
            {user && optedIn ? (
              <button type="button" className={s.alertLater} disabled={busy} onClick={stop}>
                {t.stop}
              </button>
            ) : (
              <button type="button" className={s.alertLater} onClick={onClose}>
                {t.later}
              </button>
            )}
          </div>
          {user && !emailsOn ? null : (
            <p className={s.alertTo}>{user ? fmt(t.goesTo, { email: user.email }) : t.lastStep}</p>
          )}
        </>
      )}
    </dialog>
  );
}
