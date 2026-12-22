import { eq } from "drizzle-orm";
import type { z } from "zod";
import { getDb, type Tx } from "@/db/client";
import { lockUser } from "@/db/locks";
import { userSettings } from "@/db/schema";
import { part, selecting, together, type FieldRow } from "@/db/together";
import {
  readSharedSettings,
  saveSettings,
  SETTINGS_VERSION,
  settingsUnchanged,
  SHARED_COLUMNS,
  type SharedSettingsRow,
} from "@/features/account/lib/settings";
import type { AccountId } from "@/features/auth/lib/session";
import { workProfileOf, type StoredWorkProfile } from "@/features/eligibility/lib/records";
import type { WorkRegion } from "@/features/eligibility/lib/profile";
import type { Locale } from "@/i18n/config";
import { fillDefaults } from "./defaults";
import { NO_SETUP, type AccountSetup, type AccountSetupChange } from "./types";
import type { SetupDefaultsSchema } from "./validation";

export async function readAccountSetup(userId: string): Promise<AccountSetup> {
  return setupOf((await readSharedSettings(userId)).settings);
}

export function setupOf(row: SharedSettingsRow | null): AccountSetup {
  if (!row) return NO_SETUP;
  return {
    stepAt: row.setupStepAt,
    stepOutcome: row.setupStepOutcome,
    checklistHiddenAt: row.checklistHiddenAt,
    defaultsAt: row.setupDefaultsAt,
    lookingForAt: row.setupLookingForAt,
    guess:
      row.countryGuess && row.countryGuessFrom
        ? { country: row.countryGuess, from: row.countryGuessFrom, region: row.regionGuess }
        : null,
  };
}

export type SaveAccountSetupResult =
  { status: "saved"; setup: AccountSetup } | { status: "no_user" };

const NO_GUESS = { countryGuess: null, countryGuessFrom: null, regionGuess: null };

export async function saveAccountSetup(
  userId: string,
  change: AccountSetupChange,
  now = Date.now(),
): Promise<SaveAccountSetupResult> {
  const set = {
    ...(change.step === undefined ? {} : { setupStepAt: now, setupStepOutcome: change.step }),
    ...(change.checklist === undefined
      ? {}
      : { checklistHiddenAt: change.checklist === "hidden" ? now : null }),
    ...(change.guess === undefined ? {} : NO_GUESS),
    updatedAt: now,
  };
  const row = await saveSettings(userId, set, SHARED_COLUMNS);
  return row ? { status: "saved", setup: setupOf(row) } : { status: "no_user" };
}

type RightColumns = Pick<
  typeof userSettings.$inferInsert,
  "workUs" | "workUk" | "workEu" | "workCa"
>;

const HOME_RIGHT: Record<WorkRegion, Partial<RightColumns>> = {
  us: { workUs: "authorized" },
  uk: { workUk: "authorized" },
  eu: { workEu: "authorized" },
  ca: { workCa: "authorized" },
};

export type SaveSetupDefaultsResult =
  { status: "saved"; setup: AccountSetup; work: StoredWorkProfile } | { status: "no_user" };

const DEFAULTS_COLUMNS = {
  ...SHARED_COLUMNS,
  locale: userSettings.locale,
  version: SETTINGS_VERSION,
};

type DefaultsRow = FieldRow<typeof DEFAULTS_COLUMNS>;

// The row saveSetupDefaults works from, for the statement that reads the account.
export const defaultsPart = (id: AccountId) =>
  part(DEFAULTS_COLUMNS, (row) =>
    selecting.select(row).from(userSettings).where(eq(userSettings.userId, id)).limit(1),
  );

// locale: the language the app is shown in, when it was chosen. An account with none saved keeps it, for its emails.
// `known` is the row as this request read it; if another request changed it since, the account's lock decides.
export async function saveSetupDefaults(
  userId: string,
  body: z.output<typeof SetupDefaultsSchema>,
  locale: Locale | null = null,
  now = Date.now(),
  known?: DefaultsRow | null,
): Promise<SaveSetupDefaultsResult> {
  const saved = known === undefined ? null : await fillFrom(known, { userId, body, locale, now });
  if (saved) return saved;
  const db = await getDb();
  return db.transaction(async (tx): Promise<SaveSetupDefaultsResult> => {
    if (!(await lockUser(tx, userId))) return { status: "no_user" };
    const { row } = await together(tx, { row: defaultsPart(userId) });
    const written = await fillFrom(row[0] ?? null, { userId, body, locale, now, tx });
    if (!written) throw new Error("setup defaults upsert returned no row");
    return written;
  });
}

type Fill = {
  userId: string;
  body: z.output<typeof SetupDefaultsSchema>;
  locale: Locale | null;
  now: number;
  tx?: Tx;
};

// Null when the row isn't the one read any more, or the account is gone.
async function fillFrom(
  row: DefaultsRow | null,
  { userId, body, locale, now, tx }: Fill,
): Promise<Extract<SaveSetupDefaultsResult, { status: "saved" }> | null> {
  const work = workProfileOf(row);
  const setup = setupOf(row);
  const fill = fillDefaults(
    { ...work, defaultsAt: setup.defaultsAt, lookingForAt: setup.lookingForAt },
    body,
  );
  const found = {
    ...(fill.country === null ? {} : { country: fill.country }),
    ...(fill.timeZone === null ? {} : { timeZone: fill.timeZone }),
    ...(fill.region === null ? {} : HOME_RIGHT[fill.region]),
    ...(fill.lookingFor === null
      ? {}
      : {
          targetTitle: fill.lookingFor.role?.title ?? null,
          targetFamily: fill.lookingFor.role?.family ?? null,
          targetOccupation: fill.lookingFor.role?.occupation ?? null,
          targetLevel: fill.lookingFor.level,
        }),
  };
  const ran = fill.placeRan || fill.lookingForRan;
  if (Object.keys(found).length === 0 && !ran) return { status: "saved", setup, work };
  const saved = await saveSettings(
    userId,
    {
      ...(Object.keys(found).length === 0 ? {} : { ...found, workUpdatedAt: now }),
      ...(fill.placeRan ? { setupDefaultsAt: now } : {}),
      ...(fill.lookingForRan ? { setupLookingForAt: now } : {}),
      ...(ran && fill.guess
        ? {
            countryGuess: fill.guess.country,
            countryGuessFrom: fill.guess.from,
            regionGuess: fill.guess.region,
          }
        : {}),
      ...(ran && locale && !row?.locale ? { locale } : {}),
      updatedAt: now,
    },
    SHARED_COLUMNS,
    { onlyIf: settingsUnchanged(row?.version ?? null), db: tx },
  );
  return saved && { status: "saved", setup: setupOf(saved), work: workProfileOf(saved) };
}
