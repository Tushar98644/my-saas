import type { Metadata } from "next";
import { homeJsonLdLocale } from "@/components/marketing/website-json-ld";
import { JobBoard } from "@/features/board/components/home/board";
import { JsonLd } from "@/components/site/json-ld";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages, MessagesFor } from "@/i18n/server";
import { TrackView } from "@/lib/analytics/track-view";
import { billingOffer } from "@/features/billing/lib/intervals";
import { firstJobs } from "@/features/board/lib/first-jobs";
import { startupLinks } from "@/features/board/lib/startup-links";
import { appUrl } from "@/lib/env";
import { emailConfigured, mailPostalAddress } from "@/features/notifications/lib/email";
import { softwareJsonLd, websiteJsonLd } from "@/lib/seo/json-ld";
import { BOARD_PATHS } from "@/content/paths";

const PATH = BOARD_PATHS.jobs;

export async function generateMetadata(): Promise<Metadata> {
  const { jobs } = await getMessages("boardMeta");
  return localizedMetadata({ ...jobs, path: PATH });
}

// Kept a day, and renewed by the daily job run (firstJobs). The newest jobs are in the page itself, so people and
// search engines see them before any script runs.
export default async function Home() {
  await requirePublished(PATH);
  const [common, locale, href, jobs, startups] = await Promise.all([
    getMessages("common"),
    getLocale(),
    getLocalize(),
    firstJobs(),
    startupLinks(),
  ]);
  const page = homeJsonLdLocale(locale, common.brand.description, href);
  return (
    <>
      <JsonLd data={websiteJsonLd(appUrl(), page)} />
      <JsonLd data={softwareJsonLd(billingOffer(), appUrl(), page)} />
      <TrackView event="landing_viewed" />
      <MessagesFor namespaces={["board", "boardHome"]}>
        <JobBoard
          initial={jobs}
          startups={startups}
          emailsOn={emailConfigured() && mailPostalAddress() !== null}
        />
      </MessagesFor>
    </>
  );
}
