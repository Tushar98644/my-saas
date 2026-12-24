import type { Metadata } from "next";
import type { Messages } from "@/i18n/messages";
import { getMessages } from "@/i18n/server";

type PageKey = Exclude<keyof Messages["dashboard"]["meta"], "title" | "titleTemplate">;

export async function pageTitle(key: PageKey): Promise<Metadata> {
  return { title: (await getMessages("dashboard")).meta[key] };
}
