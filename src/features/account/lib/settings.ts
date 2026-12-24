import { eq, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { getDb, type Tx } from "@/db/client";
import type { RowOf } from "@/db/columns";
import { fromAccount } from "@/db/locks";
import { users, userSettings } from "@/db/schema";
import {
  insertFrom,
  part,
  selecting,
  together,
  type FieldRow,
  type Fields,
  type Parts,
} from "@/db/together";
import type { AccountId } from "@/features/auth/lib/session";

export const SHARED_COLUMNS = {
  country: userSettings.country,
  timeZone: userSettings.timeZone,
  workUs: userSettings.workUs,
  workUk: userSettings.workUk,
  workEu: userSettings.workEu,
  workCa: userSettings.workCa,
  fullTime: userSettings.fullTime,
  contract: userSettings.contract,
  remoteOnly: userSettings.remoteOnly,
  targetTitle: userSettings.targetTitle,
  targetFamily: userSettings.targetFamily,
  targetOccupation: userSettings.targetOccupation,
  targetLevel: userSettings.targetLevel,
  targetPlace: userSettings.targetPlace,
  jobLangs: userSettings.jobLangs,
  workUpdatedAt: userSettings.workUpdatedAt,
  setupStepAt: userSettings.setupStepAt,
  setupStepOutcome: userSettings.setupStepOutcome,
  checklistHiddenAt: userSettings.checklistHiddenAt,
  setupDefaultsAt: userSettings.setupDefaultsAt,
  setupLookingForAt: userSettings.setupLookingForAt,
  countryGuess: userSettings.countryGuess,
  countryGuessFrom: userSettings.countryGuessFrom,
  regionGuess: userSettings.regionGuess,
};

export type SharedSettingsRow = RowOf<typeof SHARED_COLUMNS>;

export type SharedSettings = { account: boolean; settings: SharedSettingsRow | null };

export const readSharedSettings = cache(async (userId: string): Promise<SharedSettings> => {
  const db = await getDb();
  const [row] = await db
    .select({ stored: userSettings.userId, ...SHARED_COLUMNS })
    .from(users)
    .leftJoin(userSettings, eq(userSettings.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) return { account: false, settings: null };
  const { stored, ...settings } = row;
  return { account: true, settings: stored === null ? null : (settings as SharedSettingsRow) };
});

export const settingsPart = (id: AccountId) =>
  part(SHARED_COLUMNS, (row) =>
    selecting.select(row).from(userSettings).where(eq(userSettings.userId, id)),
  );

type SettingsValues = Partial<Omit<typeof userSettings.$inferInsert, "userId">>;
type SettingsChange = { [K in keyof SettingsValues]: SettingsValues[K] | SQL };

export const SETTINGS_VERSION = sql<string>`${userSettings}.xmin::text`;
export const settingsUnchanged = (version: string | null): SQL =>
  version === null ? sql`false` : sql`${SETTINGS_VERSION} = ${version}`;

type SaveOptions = {
  change?: SettingsChange;
  onlyIf?: SQL;
  db?: Tx;
  also?: Parts;
};

export async function saveSettings<F extends Fields>(
  userId: string,
  values: SettingsValues,
  returning: F,
  { change = values, onlyIf, db, also }: SaveOptions = {},
): Promise<FieldRow<F> | null> {
  const { saved } = await together(db ?? (await getDb()), {
    saved: insertFrom(userSettings, {
      values: { userId, ...values },
      from: fromAccount(userId),
      conflict: { on: [userSettings.userId], set: change, where: onlyIf },
      returning,
    }),
    ...also,
  });
  return saved[0] ?? null;
}
