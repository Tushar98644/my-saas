import type { Metadata } from "next";
import { CompanyFromAddress } from "@/features/board/components/companies/company-page";
import { getMessages, MessagesFor } from "@/i18n/server";

// One static page for every company: the browser reads which one from the address.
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
