import {
  BellRing,
  BriefcaseBusiness,
  CalendarClock,
  Compass,
  PenLine,
  Puzzle,
  Search,
  type LucideIcon,
} from "lucide-react";
import { accountSectionHref } from "@/components/setup/links";
import { ROUTES } from "@/components/site/routes";
import { CONNECT_PATH } from "@/lib/extension/links";
import { CHROME_STORE_URL } from "@/lib/extension/store";
import { openLineOnArrival } from "@/components/studio/tailor/jump";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { applicationHref } from "@/lib/applications/thread";
import { formatDay, type DashboardMessages } from "../../i18n";
import type { StudioActions } from "../../use-studio-actions";
import { interviewDay, type NextStep, type SetupStepId } from "../next-steps";
import type { UpNext } from "../use-up-next";

export type StepTone = "forest" | "amber" | "sepia" | "green" | "mist";
export type StepScene = "interview" | "follow_up" | "fix" | "tailor" | "setup" | "matches";

export type StepView = {
  key: string;
  scene: StepScene;
  icon: LucideIcon;
  tone: StepTone;
  title: string;
  detail: string;
  cta: string;
  badge?: string;
  // A setup step's own picture, drawn when the tiles stand side by side.
  setup?: SetupStepId;
  at?: number;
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
  icon: LucideIcon;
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
        icon: Compass,
        cta: steps.setUp,
        href: accountSectionHref("lookingFor"),
      };
    // The store first; once added, the extension opens the connect page by itself.
    case "extension":
      return {
        title: steps.extensionTitle,
        detail: steps.extensionDetail,
        icon: Puzzle,
        cta: CHROME_STORE_URL ? t.extension.add : t.extension.connect,
        ...(CHROME_STORE_URL
          ? { href: CHROME_STORE_URL, external: true as const }
          : { href: CONNECT_PATH }),
      };
    case "matches":
      return {
        title: steps.matchesTitle,
        detail: steps.matchesDetail,
        icon: Search,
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
        scene: "interview",
        icon: CalendarClock,
        tone: "forest",
        title: fmt(steps.interviewWith, { company: application.company }),
        detail: application.role,
        badge: at === undefined ? undefined : interviewDay(at, now, t, format),
        at,
        cta: steps.openApplication,
        href: applicationHref(application.id),
      };
    }
    case "follow_up": {
      const [first] = step.due;
      const base = {
        key: "follow-up",
        scene: "follow_up",
        icon: BellRing,
        tone: "amber",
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
            .join(" · "),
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
        scene: "fix",
        icon: PenLine,
        tone: "sepia",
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
        scene: "tailor",
        icon: BriefcaseBusiness,
        tone: "forest",
        title: step.company
          ? fmt(steps.continueFor, { company: step.company })
          : steps.continueTailoring,
        detail: step.ran ? steps.suggestionsWaiting : steps.postStillThere,
        badge: step.ran ? steps.ready : undefined,
        cta: steps.continue,
        onSelect: () => actions.open(step.resumeId, "tailor"),
      };
    case "setup": {
      const { title, detail, icon, cta, href, external } = setupStep(step.id, t);
      return {
        key: `setup-${step.id}`,
        scene: step.id === "matches" ? "matches" : "setup",
        icon,
        tone: step.id === "matches" ? "green" : "mist",
        title,
        detail,
        setup: step.id,
        cta,
        href,
        ...(external ? { external } : {}),
      };
    }
  }
}
