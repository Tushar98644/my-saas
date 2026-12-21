"use client";

// The job alert: a role, a place and a level, saved as the person's "Looking for", with the weekly jobs email turned on.
import { IntentLink } from "@/components/site/intent-link";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  saveLookingForChoice,
  useWorkProfile,
} from "@/features/eligibility/components/use-work-profile";
import {
  saveEmailUpdates,
  useEmailUpdates,
} from "@/features/notifications/components/use-email-updates";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import {
  LOOKING_FOR_LIMITS,
  NO_CHOICE,
  PLACE_GROUPS,
  SENIORITIES,
  type LookingForChoice,
  type PlaceChoice,
  type Seniority,
} from "@/features/jobs/lib/feed/types";
import { useAppQueryClient } from "@/lib/queries/client";
import { alertRole, keepAlert } from "./alert-choice";
import { BellIcon } from "../icons";
import { SuggestBox } from "../search-bar";
import { CloseIcon } from "../sheet";
import { useViewer } from "../use-viewer";
import { useBoardWords } from "../words";

const ROLES = ["role"] as const;

// Mounted only while it is open, so a visit that never opens it reads no profile and loads none of this.
export function JobAlert({
  onClose,
  before,
  prefill,
  countries,
  signInHref,
  hasResume,
  emailsOn,
  fixture,
}: {
  onClose: () => void;
  // Just back from signing in: the choices made before it, saved at once.
  before: LookingForChoice | null;
  // The board's search words start the role box, over what was saved before.
  prefill: string;
  countries: string[];
  // Where a signed-out person signs in, the last step; they come back to the board with `before`.
  signInHref: () => string;
  // The weekly email goes only to people with a resume, and to nobody while the emails are off.
  hasResume: boolean | null;
  emailsOn: boolean;
  fixture: boolean;
}) {
  const words = useBoardWords();
  const t = words.t.alert;
  const { addResume } = useMessages("boardFrame").nav;
  const dialog = useRef<HTMLDialogElement>(null);
  const client = useAppQueryClient();
  const { user, loading } = useViewer();
  const userId = user?.id ?? null;
  const work = useWorkProfile();
  const kept = work.status === "ready" ? work.lookingFor : NO_CHOICE;
  const optedIn = useEmailUpdates(userId).data?.optedIn ?? false;

  // What the person changed here; until then the form follows what is saved, also when that arrives late.
  const [edited, setEdited] = useState<LookingForChoice | null>(before);
  const [typedNow, setTyped] = useState(before?.role?.title);
  const [noRole, setNoRole] = useState(false);
  const asked = prefill.trim();
  const sameRole = !asked || asked.toLowerCase() === kept.role?.title.toLowerCase();
  const choice = edited ?? { ...kept, role: sameRole ? kept.role : null };
  const typed = typedNow ?? (asked || (kept.role?.title ?? ""));

  const save = useMutation(
    {
      mutationFn: async ({ id, next }: { id: string; next: LookingForChoice }) => {
        await saveLookingForChoice(id, next);
        await saveEmailUpdates(id, { optIn: true, source: "account" });
      },
    },
    client,
  );
  const stop = useMutation(
    { mutationFn: (id: string) => saveEmailUpdates(id, { optIn: false }), onSuccess: onClose },
    client,
  );
  const done = save.isSuccess;
  const busy = save.isPending || stop.isPending || (before !== null && save.isIdle);
  const failed = save.isError || stop.isError;

  useLayoutEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  // Back from signing in: once the account's own choices are read, the ones made before are saved over them.
  const read = work.status === "ready" || work.status === "error";
  const sent = useRef(false);
  const { mutate } = save;
  useEffect(() => {
    if (!before || !userId || !read || sent.current) return;
    sent.current = true;
    mutate({ id: userId, next: before });
  }, [before, userId, read, mutate]);

  const place = choice.remote ? "remote" : (choice.place ?? "anywhere");
  const setPlace = (value: string) =>
    setEdited({
      ...choice,
      remote: value === "remote",
      place: value === "remote" ? "anywhere" : (value as PlaceChoice),
    });

  const start = () => {
    const role = alertRole(typed, choice.role ?? kept.role);
    if (!role) {
      setNoRole(true);
      document.getElementById("alert-role")?.focus();
      return;
    }
    // What the form shows is what is saved: no place picked reads "Anywhere".
    const next = { ...choice, role, place: choice.place ?? ("anywhere" as const) };
    setEdited(next);
    if (userId) return save.mutate({ id: userId, next });
    keepAlert(next);
    window.location.assign(signInHref());
  };

  const needsResume = hasResume !== true;

  return (
    <dialog
      ref={dialog}
      className="fixed inset-0 m-auto h-fit max-h-[calc(100vh_-_32px)] w-[min(560px,calc(100vw_-_32px))] overflow-visible rounded-[22px] bg-white px-7.5 pt-7 pb-6 text-neutral-950 shadow-[0_24px_60px_rgba(10,10,10,0.18)] [&::backdrop]:bg-[rgba(20,22,28,0.4)]"
      aria-labelledby="alert-title"
      onClose={() => {
        if (!dialog.current?.open) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="flex items-center gap-3.5">
        <span className="grid size-11 flex-none place-items-center rounded-xl bg-pen-50 text-pen-600 [&_svg]:size-5">
          <BellIcon />
        </span>
        <h2
          className="flex-1 font-title text-[30px] leading-[1.1] font-normal tracking-[-0.01em] max-[561px]:text-[25px]"
          id="alert-title"
        >
          {done ? t.savedTitle : t.title}
        </h2>
        <button
          type="button"
          className="grid size-10 cursor-pointer place-items-center rounded-full bg-[#f3f4f6] text-neutral-950 hover:bg-[#e9eaee]"
          aria-label={words.t.close}
          onClick={onClose}
        >
          <CloseIcon />
        </button>
      </div>
      {done ? (
        <div role="status">
          <p className="mt-2.5 mb-5.5 text-[15px] text-neutral-600">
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
          <div className="mt-6.5 flex items-center gap-2.5">
            {needsResume ? (
              <IntentLink
                className="grid h-13 flex-1 cursor-pointer place-items-center rounded-full bg-neutral-950 font-board text-[16px] leading-[normal] font-semibold text-white hover:bg-neutral-800 disabled:cursor-default disabled:opacity-40"
                href="/dashboard"
              >
                {addResume}
              </IntentLink>
            ) : null}
            <button
              type="button"
              className={
                needsResume
                  ? "h-13 cursor-pointer border-0 bg-transparent px-4.5 py-0 font-board text-[15.5px] leading-[normal] font-medium text-neutral-950"
                  : "h-13 flex-1 cursor-pointer rounded-full border-0 bg-neutral-950 font-board text-[16px] leading-[normal] font-semibold text-white hover:bg-neutral-800 disabled:cursor-default disabled:opacity-40"
              }
              onClick={onClose}
            >
              {t.done}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-2.5 mb-5.5 text-[15px] text-neutral-600">
            {emailsOn ? t.intro : t.introOff}
            {emailsOn && needsResume ? ` ${t.introResume}` : ""}
          </p>

          <span className="mb-2 block text-[14px] font-semibold" aria-hidden>
            {t.role}
          </span>
          <SuggestBox
            field="what"
            id="alert-role"
            label={t.role}
            placeholder={t.roleHint}
            value={typed}
            className="rounded-[9px] border border-neutral-200 bg-white [&_ul]:top-[calc(100%_+_6px)] [&_ul]:max-h-58 [&_ul]:overflow-y-auto"
            fixture={fixture}
            kinds={ROLES}
            quiet
            maxLength={LOOKING_FOR_LIMITS.titleChars}
            onType={(next) => {
              setTyped(next);
              setNoRole(false);
            }}
            onPick={setTyped}
          />

          <div className="mt-4.5 grid grid-cols-[1fr_1fr] gap-3 max-[561px]:grid-cols-[1fr]">
            <label>
              <span className="mb-2 block text-[14px] font-semibold">{t.location}</span>
              <select
                className="h-11.5 w-full rounded-[14px] border border-neutral-200 bg-white px-3.5 font-board text-[15px] leading-[normal] font-normal text-neutral-950"
                value={place}
                onChange={(event) => setPlace(event.target.value)}
              >
                <option value="anywhere">{t.anywhere}</option>
                <option value="remote">{t.remote}</option>
                <optgroup label={t.regions}>
                  {PLACE_GROUPS.map((g) => (
                    <option key={g} value={`g:${g}`}>
                      {t.group[g]}
                    </option>
                  ))}
                </optgroup>
                {countries.length ? (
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
              <span className="mb-2 block text-[14px] font-semibold">{t.level}</span>
              <select
                className="h-11.5 w-full rounded-[14px] border border-neutral-200 bg-white px-3.5 font-board text-[15px] leading-[normal] font-normal text-neutral-950"
                value={choice.level ?? ""}
                onChange={(event) =>
                  setEdited({
                    ...choice,
                    level: (event.target.value || null) as Seniority | null,
                  })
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

          {noRole || failed ? (
            <p className="mt-3.5 text-[14px] text-[#b42318]" role="alert">
              {noRole ? t.needRole : t.failed}
            </p>
          ) : null}

          <div className="mt-6.5 flex items-center gap-2.5">
            <button
              type="button"
              className="h-13 flex-1 cursor-pointer rounded-full bg-neutral-950 font-board text-[16px] leading-[normal] font-semibold text-white hover:bg-neutral-800 disabled:cursor-default disabled:opacity-40"
              disabled={busy || loading}
              onClick={start}
            >
              {busy ? t.saving : !user ? t.signIn : optedIn ? t.save : t.start}
            </button>
            {user && optedIn ? (
              <button
                type="button"
                className="h-13 cursor-pointer px-4.5 font-board text-[15.5px] leading-[normal] font-medium text-neutral-950"
                disabled={busy}
                onClick={() => stop.mutate(user.id)}
              >
                {t.stop}
              </button>
            ) : (
              <button
                type="button"
                className="h-13 cursor-pointer px-4.5 font-board text-[15.5px] leading-[normal] font-medium text-neutral-950"
                onClick={onClose}
              >
                {t.later}
              </button>
            )}
          </div>
          {user && !emailsOn ? null : (
            <p className="mt-3.5 text-center text-[13.5px] text-soft">
              {user ? fmt(t.goesTo, { email: user.email }) : t.lastStep}
            </p>
          )}
        </>
      )}
    </dialog>
  );
}
