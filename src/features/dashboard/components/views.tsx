"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Activity, startTransition, useEffect, useState, type ReactNode } from "react";
import { useMe } from "@/features/account/components/use-me";
import type { ExampleLinks } from "@/features/dashboard/components/library/start-more";
import { ROUTES } from "@/components/site/routes";
import { lazyModule, useLazy } from "@/components/ui/lazy";
import type { StepLoader } from "@/features/studio/components/step-loader";
import { useMessages } from "@/i18n/client";
import { useSettled } from "./hover-intent";
import {
  hubIdOf,
  isKeptView,
  KEPT_VIEWS,
  useAddress,
  viewsMounted,
  type KeptView,
} from "./open-view";

// `search` is null while the page is out of sight.
type ViewProps = { search: string | null; examples: ExampleLinks };

type ViewModule = { default: (props: ViewProps) => ReactNode };

const load = {
  [ROUTES.dashboard]: () => import("./views/home-view"),
  [ROUTES.dashboardApplications]: () => import("./views/applications-view"),
  [ROUTES.dashboardJobs]: () => import("./views/jobs-view"),
  [ROUTES.dashboardResumes]: () => import("./views/resumes-view"),
} satisfies Record<KeptView, () => Promise<ViewModule>>;

// The page asked for is in the printed HTML; the others are drawn from code the browser already has.
const Printed = {
  [ROUTES.dashboard]: dynamic(load[ROUTES.dashboard]),
  [ROUTES.dashboardApplications]: dynamic(load[ROUTES.dashboardApplications]),
  [ROUTES.dashboardJobs]: dynamic(load[ROUTES.dashboardJobs]),
  [ROUTES.dashboardResumes]: dynamic(load[ROUTES.dashboardResumes]),
};
const code: Record<KeptView, StepLoader<ViewModule>> = {
  [ROUTES.dashboard]: lazyModule(load[ROUTES.dashboard]),
  [ROUTES.dashboardApplications]: lazyModule(load[ROUTES.dashboardApplications]),
  [ROUTES.dashboardJobs]: lazyModule(load[ROUTES.dashboardJobs]),
  [ROUTES.dashboardResumes]: lazyModule(load[ROUTES.dashboardResumes]),
};
const hub = lazyModule(() => import("@/features/applications/components/hub/application-hub"));

export function preloadViews(): void {
  for (const one of [...Object.values(code), hub]) void one.load().catch(() => {});
}

function Loaded({ path, ...props }: ViewProps & { path: KeptView }) {
  const View = useLazy(code[path], true)?.default;
  return View ? <View {...props} /> : <p aria-busy className="min-h-96" />;
}

function Hub({ id }: { id: string }) {
  const Page = useLazy(hub, true)?.ApplicationHub;
  return Page ? <Page applicationId={id} /> : <p aria-busy className="min-h-96" />;
}

const TITLES = {
  [ROUTES.dashboard]: null,
  [ROUTES.dashboardApplications]: "applications",
  [ROUTES.dashboardJobs]: "jobs",
  [ROUTES.dashboardResumes]: "resumes",
} as const;

export function Views({ examples, children }: { examples: ExampleLinks; children: ReactNode }) {
  const { meta } = useMessages("dashboard");
  const { path, search } = useAddress(usePathname());
  const { user } = useMe();
  const [first] = useState(path);
  const [opened, setOpened] = useState<readonly KeptView[]>(() => (isKeptView(path) ? [path] : []));
  const id = hubIdOf(path);
  const kept = isKeptView(path);
  // Drawn in the render that asks for it, so the click's own frame has it.
  if (kept && !opened.includes(path)) setOpened([...opened, path]);

  useEffect(viewsMounted, []);

  // The other pages are drawn out of sight once this one has settled, in small steps that give way to the person.
  const settled = useSettled();
  const ready = settled && user !== null;
  useEffect(() => {
    if (!ready) return;
    preloadViews();
    const timer = setTimeout(() => startTransition(() => setOpened(KEPT_VIEWS)), 300);
    return () => clearTimeout(timer);
  }, [ready]);

  const key = kept ? TITLES[path] : id ? "application" : undefined;
  const title =
    key === undefined ? null : key ? meta.titleTemplate.replace("%s", meta[key]) : meta.title;
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  return (
    <>
      {KEPT_VIEWS.filter((one) => opened.includes(one)).map((one) => {
        const Page = one === first ? Printed[one] : null;
        const props = { search: one === path ? search : null, examples };
        return (
          <Activity key={one} mode={one === path ? "visible" : "hidden"}>
            {Page ? <Page {...props} /> : <Loaded path={one} {...props} />}
          </Activity>
        );
      })}
      {id ? <Hub key={id} id={id} /> : null}
      {kept || id ? null : children}
      <p role="status" className="sr-only">
        {path === first ? "" : title}
      </p>
    </>
  );
}
