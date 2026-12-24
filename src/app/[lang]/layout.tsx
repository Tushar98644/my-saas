import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { RootDocument, ROOT_VIEWPORT, rootMetadata } from "@/components/site/root-document";
import { ENABLED_LOCALES, isEnabledLocale, localeFromSegment, localeSegment } from "@/i18n/config";
import { getLocale, getMessages } from "@/i18n/server";
import "../globals.css";

export const viewport = ROOT_VIEWPORT;

export function generateStaticParams(): { lang: string }[] {
  return ENABLED_LOCALES.map((locale) => ({ lang: localeSegment(locale) }));
}

// This layout's openGraph would replace src/app/opengraph-image.tsx, so the image is passed on.
export async function generateMetadata(_: unknown, parent: ResolvingMetadata): Promise<Metadata> {
  const { openGraph } = await parent;
  const { brand } = await getMessages("common");
  return rootMetadata(await getLocale(), openGraph?.images, brand);
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const locale = localeFromSegment((await params).lang);
  if (!isEnabledLocale(locale)) notFound();
  const common = await getMessages("common");
  return (
    <RootDocument lang={locale} skipLabel={common.skipToContent} toast={common.toast}>
      {children}
    </RootDocument>
  );
}
