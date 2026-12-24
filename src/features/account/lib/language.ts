import { eq } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { userSettings } from "@/db/schema";
import type { Locale } from "@/i18n/config";
import { emailLocale } from "@/features/notifications/lib/locale";

export async function savedLocale(db: Db | Tx, userId: string): Promise<Locale> {
  const [row] = await db
    .select({ locale: userSettings.locale })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);
  return emailLocale(row?.locale);
}
