import { accountSectionHref } from "@/features/onboarding/components/setup/links";
import { ROUTES } from "@/components/site/routes";
import { CONNECT_PATH } from "@/features/extension/lib/links";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { openLineOnArrival } from "@/features/tailor/components/jump";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { applicationHref } from "@/features/applications/lib/thread";
import { formatDay, type DashboardMessages } from "../i18n";
import type { StudioActions } from "../use-studio-actions";
import { interviewDay, type NextStep, type SetupStepId } from "./next-steps";
import type { UpNext } from "./use-up-next";

// Its picture in public/board/tools, from the Tools page.
export type StepArt =
  | "application-tracker"
  | "interview-emails"
  | "line-checker"
  | "job-match"
  | "who-is-hiring"
  | "extension";

export type StepView = {
  key: string;
  art: StepArt;
  title: string;
  detail: string;
  cta: string;
  badge?: string;
  // Off the site, so it opens in a new tab.
  external?: true;
} & ({ href: string; onSelect?: never } | { onSelect: () => void; href?: never });

type Steps = DashboardMessages["steps"];

function setupStep(
  id: SetupStepId,
  t: DashboardMessages,
): {
  title: string;
  detail: string;
  art: StepArt;
  cta: string;
  href: string;
  external?: true;
} {
  const { steps } = t;
  switch (id) {
    case "looking_for":
      return {
        title: steps.lookingTitle,
        detail: steps.lookingDetail,
        art: "who-is-hiring",
        cta: steps.setUp,
        href: accountSectionHref("lookingFor"),
      };
    // The store first; once added, the extension opens the connect page by itself.
    case "extension":
      return {
        title: steps.extensionTitle,
        detail: steps.extensionDetail,
        art: "extension",
        cta: CHROME_STORE_URL ? t.extension.add : t.extension.connect,
        ...(CHROME_STORE_URL
          ? { href: CHROME_STORE_URL, external: true as const }
          : { href: CONNECT_PATH }),
      };
    case "matches":
      return {
        title: steps.matchesTitle,
        detail: steps.matchesDetail,
        art: "job-match",
        cta: steps.seeMatchesCta,
        href: ROUTES.dashboardJobs,
      };
  }
}

function joinNames(names: readonly string[], steps: Steps, format: Format): string {
  const [first = "", second = ""] = names;
  if (names.length <= 1) return first;
  if (names.length === 2) return fmt(steps.twoNames, { first, second });
  return fmt(steps.moreNames, {
    names: names.slice(0, 2).join(", "),
    count: format.number(names.length - 2),
  });
}

export function stepView(
  step: Exclude<NextStep, { kind: "upload" }>,
  state: UpNext,
  actions: StudioActions,
  now: number,
  t: DashboardMessages,
  format: Format,
): StepView {
  const { steps } = t;
  switch (step.kind) {
    case "interview": {
      const { application } = step;
      const at = application.interviewAt ?? undefined;
      return {
        key: `interview-${application.id}`,
        art: "application-tracker",
        title: fmt(steps.interviewWith, { company: application.company }),
        detail: application.role,
        badge: at === undefined ? undefined : interviewDay(at, now, t, format),
        cta: steps.openApplication,
        href: applicationHref(application.id),
      };
    }
    case "follow_up": {
      const [first] = step.due;
      const base = {
        key: "follow-up",
        art: "interview-emails",
        badge: steps.due,
      } as const;
      if (step.due.length === 1 && first) {
        return {
          ...base,
          title: fmt(steps.followUpWith, { company: first.company }),
          detail: [
            first.role,
            first.status === "interview" && first.interviewAt !== null
              ? fmt(steps.interviewed, { day: formatDay(format, first.interviewAt, now) })
              : fmt(steps.applied, { day: formatDay(format, first.appliedAt, now) }),
          ]
            .filter(Boolean)
            .join(", "),
          cta: steps.openApplication,
          href: applicationHref(first.id),
        };
      }
      return {
        ...base,
        title: format.plural(steps.followUpOn, step.due.length),
        detail: joinNames(
          [...new Set(step.due.map((application) => application.company))],
          steps,
          format,
        ),
        cta: steps.openApplications,
        href: ROUTES.dashboardApplications,
      };
    }
    case "fix":
      return {
        key: "fix",
        art: "line-checker",
        title: format.plural(steps.fixLines, step.lines, { title: step.title }),
        detail: steps.fixDetail,
        cta: steps.fixFirst,
        onSelect: () => {
          if (step.remember) state.remember({ resumeId: step.resumeId, bulletId: step.bulletId });
          openLineOnArrival(step.bulletId);
          actions.open(step.resumeId, "fix");
        },
      };
    case "tailor":
      return {
        key: "tailor",
        art: "job-match",
        title: step.company
          ? fmt(steps.continueFor, { company: step.company })
          : steps.continueTailoring,
        detail: step.ran ? steps.suggestionsWaiting : steps.postStillThere,
        badge: step.ran ? steps.ready : undefined,
        cta: steps.continue,
        onSelect: () => actions.open(step.resumeId, "tailor"),
      };
    case "setup": {
      const { title, detail, art, cta, href, external } = setupStep(step.id, t);
      return {
        key: `setup-${step.id}`,
        art,
        title,
        detail,
        cta,
        href,
        ...(external ? { external } : {}),
      };
    }
  }
}
