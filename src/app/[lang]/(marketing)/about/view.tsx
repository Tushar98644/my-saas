import type { Metadata } from "next";
import Image from "next/image";
import { ROUTES } from "@/components/site/routes";
import { k } from "@/components/site/kit";
import { BRAND } from "@/config/brand";
import { PLANS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { rich } from "@/i18n/rich";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";
import { ABOUT_PAGE, fitTitle } from "@/content/pages";
import { cn } from "@/lib/utils";
import { displayItalic } from "@/components/marketing/display-italic";
import { ClosingCta, FrameGap, FramedSection, Frames } from "@/components/marketing/section";
import {
  Breadcrumbs,
  H2_CLASSES,
  LINK_CLASSES,
  PageIntro,
} from "@/components/marketing/guide-parts";

const PATH = ABOUT_PAGE.path;

// The founder's photo (a file under public/) and a short story of up to 3 lines, in his own words. Empty for now:
// the page shows nothing for them until they're filled in. Never invent them.
const FOUNDER: { photo: string | null; story: readonly string[] } = {
  photo: null,
  story: [],
};

const PLAN_NAMES = { pro: PLANS.pro.name };

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("about");
  const description = fmt(meta.description, PLAN_NAMES);
  return localizedMetadata({ ...fitTitle(meta.title), description, path: PATH });
}

function Founder({ alt }: { alt: string }) {
  if (!FOUNDER.photo && FOUNDER.story.length === 0) return null;
  return (
    <figure className="mt-10 flex max-w-prose items-start gap-5">
      {FOUNDER.photo ? (
        <Image
          src={FOUNDER.photo}
          alt={alt}
          width={96}
          height={96}
          className="size-24 shrink-0 rounded-full object-cover"
        />
      ) : null}
      {FOUNDER.story.length ? (
        <figcaption className="space-y-2 text-[15px]/7 text-pretty text-ink">
          {FOUNDER.story.slice(0, 3).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </figcaption>
      ) : null}
    </figure>
  );
}

function List({ items }: { items: readonly string[] }) {
  return (
    <ul role="list" className={cn(k.rows, "mt-6 max-w-2xl")}>
      {items.map((item) => (
        <li key={item} className="py-4 text-[15px]/6 text-pretty text-ink">
          {item}
        </li>
      ))}
    </ul>
  );
}

export default async function AboutPage() {
  await requirePublished(PATH);
  const [t, product, locale, href] = await Promise.all([
    getMessages("about"),
    getMessages("product"),
    getLocale(),
    getLocalize(),
  ]);
  const link = (to: string, chunk: string) => (
    <a href={to} className={LINK_CLASSES}>
      {chunk}
    </a>
  );
  const paidLinks = [href(ROUTES.pricing), href(ROUTES.privacy)];
  return (
    <>
      <div className="container-page pt-0.5 pb-6">
        <Breadcrumbs
          language={locale}
          label={product.common.breadcrumb}
          crumbs={[
            { name: product.common.home, path: href(ROUTES.home) },
            { name: t.crumb, path: href(PATH) },
          ]}
        />
        <PageIntro
          eyebrow={t.eyebrow}
          title={
            <>
              {t.title}{" "}
              <em className={displayItalic.className}>{fmt(t.titleEm, { brand: BRAND.name })}</em>
            </>
          }
        >
          <p>{t.intro}</p>
        </PageIntro>
        <Founder alt={t.founderAlt} />
      </div>

      <Frames>
        <FrameGap />
        <FramedSection id="does" labelledBy="about-does-title">
          <h2 id="about-does-title" className={H2_CLASSES}>
            {t.does.title}
          </h2>
          <List items={Object.values(t.does.items).map((item) => fmt(item, PLAN_NAMES))} />
        </FramedSection>
        <FrameGap />
        <FramedSection id="never" labelledBy="about-never-title">
          <h2 id="about-never-title" className={H2_CLASSES}>
            {t.doesnt.title}
          </h2>
          <List items={Object.values(t.doesnt.items)} />
        </FramedSection>
        <FrameGap />
        <FramedSection id="money" labelledBy="about-money-title">
          <h2 id="about-free-title" className={H2_CLASSES}>
            {t.free.title}
          </h2>
          <p className={cn(k.lead, "mt-2 max-w-prose")}>{t.free.text}</p>
          <h2 id="about-money-title" className={cn(H2_CLASSES, "mt-12")}>
            {t.paid.title}
          </h2>
          <p className={cn(k.lead, "mt-2 max-w-prose")}>
            {rich(
              t.paid.text,
              { link: (chunk, index) => link(paidLinks[index] ?? paidLinks[0]!, chunk) },
              PLAN_NAMES,
            )}
          </p>
        </FramedSection>
        <FrameGap />
        <FramedSection id="contact" labelledBy="about-contact-title">
          <h2 id="about-contact-title" className={H2_CLASSES}>
            {t.contact.title}
          </h2>
          <p className={cn(k.lead, "mt-2 max-w-prose")}>
            {rich(
              t.contact.text,
              { link: (chunk) => link(`mailto:${BRAND.supportEmail}`, chunk) },
              { email: BRAND.supportEmail },
            )}
          </p>
        </FramedSection>
        <FrameGap />
      </Frames>
      <ClosingCta
        titleId="about-end-title"
        title={t.closing.title}
        pose="read"
        art={t.closing.otto}
        href={ROUTES.studio}
        action={t.action}
        note={t.closing.note}
      />
    </>
  );
}
