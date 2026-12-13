import { BRAND } from "@/config/brand";
import {
  inLanguage,
  type JsonLdData,
  publisherJsonLd,
  shareImageUrl,
  softwareId,
  websiteId,
} from "@/lib/seo/json-ld";
import { absoluteUrl } from "@/lib/seo/urls";
import { type AtsGuide, guideHeadline, guideSources } from "./ats";
import { type BlogArticle, wordCount } from "./blog";
import { type Competitor, compareTitle } from "./compare";

export type Crumb = { name: string; path: string };

export function breadcrumbJsonLd(
  crumbs: readonly Crumb[],
  base: string,
  language?: string,
): JsonLdData {
  return inLanguage(
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: absoluteUrl(crumb.path, base),
      })),
    },
    language,
  );
}

type ArticleInfo = {
  type: "TechArticle" | "Article";
  path: string;
  headline: string;
  description: string;
  dateModified: string;
  about: readonly JsonLdData[];
  citations: readonly { label: string; url: string }[];
};

// A page's path, words and date; headline is given when the page isn't in English.
type ArticlePage = { path: string; description: string; lastModified: string; headline?: string };

function articleJsonLd(article: ArticleInfo, base: string, language = "en"): JsonLdData {
  const url = absoluteUrl(article.path, base);
  const publisher = publisherJsonLd(base);
  return {
    "@context": "https://schema.org",
    "@type": article.type,
    "@id": `${url}#article`,
    headline: article.headline,
    description: article.description,
    url,
    mainEntityOfPage: url,
    dateModified: article.dateModified,
    inLanguage: language,
    image: shareImageUrl(base),
    author: publisher,
    publisher,
    isPartOf: { "@id": websiteId(base) },
    about: article.about,
    citation: article.citations.map((source) => ({
      "@type": "CreativeWork",
      name: source.label,
      url: source.url,
    })),
  };
}

export function atsGuideJsonLd(
  guide: AtsGuide,
  page: ArticlePage,
  base: string,
  language?: string,
  citations: readonly { label: string; url: string }[] = guideSources(guide),
): JsonLdData {
  return articleJsonLd(
    {
      type: "TechArticle",
      path: page.path,
      headline: page.headline ?? guideHeadline(guide),
      description: page.description,
      dateModified: page.lastModified,
      about: [{ "@type": "SoftwareApplication", name: guide.name }],
      citations,
    },
    base,
    language,
  );
}

export function compareJsonLd(
  competitor: Competitor,
  page: ArticlePage,
  base: string,
  language?: string,
): JsonLdData {
  return articleJsonLd(
    {
      type: "Article",
      path: page.path,
      headline: page.headline ?? compareTitle(competitor),
      description: page.description,
      dateModified: page.lastModified,
      about: [
        { "@type": "WebApplication", "@id": softwareId(base), name: BRAND.name },
        { "@type": "SoftwareApplication", name: competitor.name, url: competitor.site },
      ],
      citations: competitor.sources,
    },
    base,
    language,
  );
}

// A blog article as the page shows it: its title, dates, byline and topic; English only.
// path is the page's own address in its language (/es/blog/<slug>), and language that page's.
export function blogArticleJsonLd(
  article: BlogArticle,
  path: string,
  base: string,
  language = "en",
): JsonLdData {
  const url = absoluteUrl(path, base);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: url,
    datePublished: article.published,
    dateModified: article.updated,
    inLanguage: language,
    image: shareImageUrl(base),
    author: { "@type": "Organization", name: article.author, url: absoluteUrl("/", base) },
    publisher: publisherJsonLd(base),
    isPartOf: { "@id": websiteId(base) },
    articleSection: article.topic,
    wordCount: wordCount(article),
  };
}

export type CompanyFacts = {
  name: string;
  path: string;
  description: string;
  careers: string | null;
  city: { name: string; country: string } | null;
};

// A company page's subject: the employer, with its careers page and main city when known.
export function companyJsonLd(company: CompanyFacts, base: string, language?: string): JsonLdData {
  const page = absoluteUrl(company.path, base);
  return inLanguage(
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${page}#organization`,
      name: company.name,
      description: company.description,
      mainEntityOfPage: page,
      ...(company.careers ? { sameAs: [company.careers] } : {}),
      ...(company.city
        ? {
            location: {
              "@type": "Place",
              address: {
                "@type": "PostalAddress",
                addressLocality: company.city.name,
                addressCountry: company.city.country,
              },
            },
          }
        : {}),
    },
    language,
  );
}

export type DatasetFacts = {
  name: string;
  description: string;
  path: string;
  csvPath: string;
  // YYYY-MM-DD: the day the data was read, and the first day of its window.
  dateModified: string;
  from: string;
  variables: readonly string[];
  keywords: readonly string[];
};

// A data page: what it measures, over which days, by whom, and its CSV download.
export function datasetJsonLd(dataset: DatasetFacts, base: string): JsonLdData {
  const url = absoluteUrl(dataset.path, base);
  const publisher = publisherJsonLd(base);
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${url}#dataset`,
    name: dataset.name,
    description: dataset.description,
    url,
    mainEntityOfPage: url,
    dateModified: dataset.dateModified,
    temporalCoverage: `${dataset.from}/${dataset.dateModified}`,
    inLanguage: "en",
    isAccessibleForFree: true,
    keywords: dataset.keywords,
    variableMeasured: dataset.variables,
    creator: publisher,
    publisher,
    isPartOf: { "@id": websiteId(base) },
    distribution: [
      {
        "@type": "DataDownload",
        encodingFormat: "text/csv",
        contentUrl: absoluteUrl(dataset.csvPath, base),
      },
    ],
  };
}
