import type { Metadata } from "next";
import { CompaniesPage } from "@/features/board/components/companies/companies-page";
import { PageCrumbs } from "@/components/marketing/page-crumbs";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getMessages, MessagesFor } from "@/i18n/server";
import { firstCompanies } from "@/features/board/lib/first-jobs";
import { DIGITS, LETTERS } from "@/features/jobs/lib/companies/company-directory";
import { BOARD_PATHS, companyLetterPath } from "@/content/paths";

const PATH = BOARD_PATHS.companies;

export async function generateMetadata(): Promise<Metadata> {
  const { companies } = await getMessages("boardMeta");
  return localizedMetadata({ ...companies, path: PATH });
}

export default async function Companies() {
  await requirePublished(PATH);
  const [{ directory }, { companies }, href, initial] = await Promise.all([
    getMessages("jobPages"),
    getMessages("boardMeta"),
    getLocalize(),
    firstCompanies(),
  ]);
  // Plain links to every company's own page, letter by letter: the list above is drawn from a search.
  const letters = LETTERS.map((letter) => ({
    href: href(companyLetterPath(letter)),
    label: letter === DIGITS ? directory.digits : letter.toUpperCase(),
  }));
  return (
    <MessagesFor namespaces={["board", "boardCompanies"]}>
      <PageCrumbs name={companies.title} path={PATH} />
      <CompaniesPage initial={initial} letters={{ label: directory.letters, links: letters }} />
    </MessagesFor>
  );
}
