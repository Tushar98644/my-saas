import type { Metadata } from "next";
import { ConnectPage } from "@/features/extension/components/connect-page";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { extension } = await getMessages("account");
  return { title: extension.connect.meta, robots: { index: false, follow: false } };
}

// Only this page's words reach the browser, as a prop: no messages provider here.
export default async function ExtensionConnectPage() {
  const { extension } = await getMessages("account");
  return (
    <div className="container-page flex justify-center py-16 sm:py-24">
      <div className="w-full max-w-3xl">
        <ConnectPage words={extension.connect} />
      </div>
    </div>
  );
}
