import type { Metadata } from "next";
import { ROUTES } from "@/components/site/routes";
import { toolFrame } from "@/components/site/tool-frame";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { TRACKER_PAGE } from "@/content/pages";
import { displayItalic } from "@/components/marketing/display-italic";
import { FeaturePage } from "@/components/marketing/feature-page";
import { priceCopy } from "@/components/marketing/price-copy";
import { productMeta, publishedRelated, relatedLinks } from "@/components/marketing/product-copy";
import { trackerContent, trackerLimits } from "./content";
import { SampleBoard } from "./sample-board";

const PATH = TRACKER_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const meta = productMeta(await getMessages("product"), await getFormat(), "tracker");
  return localizedMetadata({ ...meta, path: PATH });
}

export default async function JobApplicationTrackerPage() {
  await requirePublished(PATH);
  const t = await getMessages("product");
  const format = await getFormat();
  const href = await getLocalize();
  const prices = priceCopy(await getMessages("pricing"), format);
  const page = t.tracker;
  const related = await publishedRelated(["examples", "templates", "ats"]);
  const locale = await getLocale();
  return (
    <FeaturePage
      frame={await toolFrame(locale, "applicationTracker")}
      language={locale}
      t={t.common}
      href={href}
      path={PATH}
      crumb={page.crumb}
      eyebrow={page.eyebrow}
      title={
        <>
          {page.title} <em className={displayItalic.className}>{page.titleEm}</em>
        </>
      }
      stage={<SampleBoard t={page.board} app={await getMessages("applications")} format={format} />}
      content={trackerContent(page, format, prices)}
      action={{ href: ROUTES.dashboardApplications, label: page.action }}
      planNote={fmt(page.planNote, trackerLimits(page, format))}
      check={page.check}
      closing={{ ...page.closing, pose: "read" }}
      related={relatedLinks(t.related, format, href, related)}
    />
  );
}
