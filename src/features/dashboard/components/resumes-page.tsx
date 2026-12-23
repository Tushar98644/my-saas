"use client";

import { picture } from "@/lib/assets/pictures";
import { useEffect, useMemo, useState } from "react";
import { preload, useLazy } from "@/components/ui/lazy";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { ownResumes } from "@/features/onboarding/lib/checklist";
import { useResumeList } from "@/features/resume/lib/store/resume-store";
import { useOlderCopies } from "@/features/resume/lib/sync/older-copies";
import { useFirstLoadPending } from "@/features/resume/lib/sync/use-cloud-sync";
import {
  cardId,
  filterCounts,
  libraryView,
  olderView,
  type LibraryFilter,
  type LibrarySort,
} from "./library";
import { StartHere } from "./library/start-here";
import { StartMore, type ExampleLinks } from "./library/start-more";
import { LibraryToolbar } from "./library-toolbar";
import { NewResumeMenu } from "./new-resume-menu";
import { resumeSections } from "./page-code";
import { PageHeader } from "./page-header";
import { ownPage } from "./resume-thumbnail";
import { TEXT_BUTTON } from "./text-link";
import { RecentlyDeletedLink } from "./trash/recently-deleted-link";
import { useStudioActions } from "./use-studio-actions";

preload(resumeSections);

function reveal(resumeId: string) {
  const card = document.getElementById(cardId(resumeId));
  if (!card) return;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  card.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
  card.querySelector<HTMLElement>("[data-card-open]")?.focus({ preventScroll: true });
}

// With one or two resumes there's room to show the newest in the other looks; a longer list speaks for itself.
const LOOKS_UP_TO = 2;

export function ResumesPage({ examples }: { examples?: ExampleLinks }) {
  const { library } = useMessages("dashboard");
  const format = useFormat();
  // The account's resumes too, so someone on a new device is never told to add their first one.
  const loaded = !useFirstLoadPending();
  const resumes = useResumeList();
  const actions = useStudioActions();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LibraryFilter>("all");
  const [sort, setSort] = useState<LibrarySort>("edited");
  const counts = useMemo(() => filterCounts(resumes), [resumes]);
  const own = useMemo(() => ownResumes(resumes), [resumes]);
  const shown = useMemo(
    () => libraryView(resumes, { query, filter, sort }),
    [resumes, query, filter, sort],
  );
  const olderCopies = useOlderCopies();
  const older = useMemo(
    () => olderView(olderCopies, { query, filter, sort }),
    [olderCopies, query, filter, sort],
  );
  const narrowed = query.trim() !== "" || filter !== "all";
  const parts = useLazy(resumeSections, true);
  const ready = loaded && parts !== null;
  // A sample alone is still an empty library: the page is about adding a resume until there's one of their own.
  const first = loaded && own.length === 0;
  const listed = !first || counts.all > counts.sample;

  useEffect(() => {
    if (!ready) return;
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash.startsWith("resume-")) reveal(hash.slice("resume-".length));
  }, [ready]);

  function clear() {
    setQuery("");
    setFilter("all");
  }

  function showBase(id: string) {
    clear();
    // After React has put the card back on the page.
    requestAnimationFrame(() => reveal(id));
  }

  const latest = own.find((resume) => resume.tailor === null && !ownPage(resume).blank);

  return (
    <div className="grid gap-14 pb-10 max-[760px]:gap-11">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-10 max-[860px]:grid-cols-1">
        <PageHeader
          title={library.title}
          lead={loaded && !first ? format.plural(library.savedCount, counts.all) : library.lead}
        >
          {loaded && !first ? (
            <div className="mt-[18px]">
              <NewResumeMenu actions={actions} />
            </div>
          ) : null}
        </PageHeader>
        {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
        <img
          className="-mt-2 mr-3 w-[215px] max-[860px]:hidden"
          src={picture("/board/resumes.avif")}
          width={430}
          height={327}
          alt=""
          loading="lazy"
          decoding="async"
        />
      </div>

      {first ? <StartHere actions={actions} hasSample={counts.sample > 0} /> : null}

      {!ready ? (
        first ? null : (
          <p aria-busy role="status" className="h-[262px] rounded-[20px]! bg-white shadow-line">
            <span className="sr-only">{library.loading}</span>
          </p>
        )
      ) : listed ? (
        <section aria-labelledby="your-resumes" className="grid gap-[18px]">
          <h2 id="your-resumes" className="sr-only">
            {library.yours}
          </h2>
          <LibraryToolbar
            query={query}
            onQueryChange={setQuery}
            filter={filter}
            onFilterChange={setFilter}
            sort={sort}
            onSortChange={setSort}
            counts={counts}
          />
          <p aria-live="polite" className="sr-only">
            {narrowed
              ? format.plural(library.shownOf, shown.length + older.length, {
                  total: format.number(resumes.length + olderCopies.length),
                })
              : ""}
          </p>
          {shown.length > 0 ? (
            <parts.ResumeGrid
              resumes={shown}
              all={resumes}
              actions={actions}
              onShowBase={showBase}
            />
          ) : older.length > 0 ? null : (
            <div className="grid justify-items-start gap-4 rounded-[20px]! bg-white px-7 py-[30px] text-[16px] text-(--ink) shadow-line">
              <p>
                {query.trim() ? fmt(library.noMatch, { query: query.trim() }) : library.nothingYet}
              </p>
              <button type="button" className={TEXT_BUTTON} onClick={clear}>
                {library.showAll}
              </button>
            </div>
          )}
          {older.length > 0 ? <parts.OlderList copies={older} actions={actions} /> : null}
        </section>
      ) : null}

      {first ? <StartMore examples={examples} /> : null}
      {ready && latest && own.length <= LOOKS_UP_TO ? <parts.OtherLooks resume={latest} /> : null}

      <RecentlyDeletedLink />
    </div>
  );
}
