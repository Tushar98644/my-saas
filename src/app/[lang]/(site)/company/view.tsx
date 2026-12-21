import type { Metadata } from "next";
import { CompanyFromAddress } from "@/features/board/components/companies/company-page";
import { getMessages, MessagesFor } from "@/i18n/server";

// /company/<slug>: one static page for every company (next.config.ts sends them all here); the browser reads which one
// from the address. Search engines get the finished page at /companies/<slug> instead, so this one is left out.
export async function generateMetadata(): Promise<Metadata> {
  const { company } = await getMessages("boardMeta");
  return { title: company.title, robots: { index: false, follow: true } };
}

export default function Company() {
  return (
    <MessagesFor namespaces={["board", "boardCompany"]}>
      <CompanyFromAddress />
    </MessagesFor>
  );
}
