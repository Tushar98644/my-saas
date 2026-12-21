"use client";

import { picture } from "@/lib/pictures";
import { useEffect, useMemo, useState } from "react";
import { preload, useLazy } from "@/components/ui/lazy";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { ownResumes } from "@/lib/setup/checklist";
import { useResumeList } from "@/lib/store/resume-store";
import { useFirstLoadPending } from "@/lib/sync/use-cloud-sync";
import { cardId, filterCounts, libraryView, type LibraryFilter, type LibrarySort } from "./library";
import s from "./library/resumes.module.css";
import { StartHere } from "./library/start-here";
import { StartMore, type ExampleLinks } from "./library/start-more";
import { LibraryToolbar } from "./library-toolbar";
import { NewResumeMenu } from "./new-resume-menu";
import { resumeSections } from "./page-code";
import { PageHeader } from "./page-header";
import { ownPage } from "./resume-thumbnail";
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
    <div className={s.page}>
      <div className={s.head}>
        <PageHeader
          title={library.title}
          lead={loaded && !first ? format.plural(library.savedCount, counts.all) : library.lead}
        >
          {loaded && !first ? (
            <div className={s.new}>
              <NewResumeMenu actions={actions} />
            </div>
          ) : null}
        </PageHeader>
        {/* eslint-disable-next-line @next/next/no-img-element -- scripts/drawings/resumes.mjs, already the right size */}
        <img
          className={s.drawing}
          src={picture("/board/resumes.webp")}
          width={920}
          height={699}
          alt=""
          decoding="async"
        />
      </div>

      {first ? <StartHere actions={actions} hasSample={counts.sample > 0} /> : null}

      {!ready ? (
        first ? null : (
          <p aria-busy role="status" className={s.wait}>
            <span className="sr-only">{library.loading}</span>
          </p>
        )
      ) : listed ? (
        <section aria-labelledby="your-resumes" className={s.yours}>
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
              ? format.plural(library.shownOf, shown.length, {
                  total: format.number(resumes.length),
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
          ) : (
            <div className={s.none}>
              <p>
                {query.trim() ? fmt(library.noMatch, { query: query.trim() }) : library.nothingYet}
              </p>
              <button type="button" className={s.go} onClick={clear}>
                {library.showAll}
              </button>
            </div>
          )}
        </section>
      ) : null}

      {first ? <StartMore examples={examples} /> : null}
      {ready && latest && own.length <= LOOKS_UP_TO ? <parts.OtherLooks resume={latest} /> : null}

      <RecentlyDeletedLink />
    </div>
  );
}
