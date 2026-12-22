import type { Parts } from "@/db/together";
import {
  readSharedSettings,
  saveSettings,
  SHARED_COLUMNS,
  type SharedSettingsRow,
} from "@/features/account/lib/settings";
import { chosenTitlePart, titleVectorKey } from "@/features/jobs/lib/match/title-vectors";
import { NO_CHOICE, type LookingForChoice, type PlaceChoice } from "@/features/jobs/lib/types";
import { emptyWorkProfile, type WorkProfile } from "./profile";

export type StoredWorkProfile = {
  profile: WorkProfile;
  updatedAt: number | null;
  lookingFor: LookingForChoice;
};

export type SaveWorkProfileResult =
  { status: "saved"; stored: StoredWorkProfile } | { status: "no_user" };

export async function readWorkProfile(userId: string): Promise<StoredWorkProfile> {
  return workProfileOf((await readSharedSettings(userId)).settings);
}

export function workProfileOf(row: SharedSettingsRow | null): StoredWorkProfile {
  if (!row) return { profile: emptyWorkProfile(), updatedAt: null, lookingFor: NO_CHOICE };
  return {
    profile: {
      country: row.country,
      timeZone: row.timeZone,
      rights: { us: row.workUs, uk: row.workUk, eu: row.workEu, ca: row.workCa },
      fullTime: row.fullTime,
      contract: row.contract,
      remoteOnly: row.remoteOnly,
    },
    updatedAt: row.workUpdatedAt,
    lookingFor: {
      role:
        row.targetTitle === null
          ? null
          : {
              title: row.targetTitle,
              family: row.targetFamily,
              occupation: row.targetOccupation,
            },
      level: row.targetLevel,
      place: row.targetPlace as PlaceChoice | null,
      remote: row.remoteOnly,
      ...(row.jobLangs ? { langs: row.jobLangs } : {}),
    },
  };
}

export async function saveLookingFor(
  userId: string,
  choice: LookingForChoice,
  now = Date.now(),
): Promise<SaveWorkProfileResult> {
  // A role typed in is embedded once by the next title vectors run, then matched by its own vector.
  const title = choice.role?.title ? titleVectorKey(choice.role.title) : "";
  const values = {
    targetTitle: choice.role?.title ?? null,
    targetFamily: choice.role?.family ?? null,
    targetOccupation: choice.role?.occupation ?? null,
    targetLevel: choice.level,
    targetPlace: choice.place,
    remoteOnly: choice.remote,
    ...(choice.langs === undefined ? {} : { jobLangs: choice.langs }),
    workUpdatedAt: now,
    updatedAt: now,
  };
  return saveWork(userId, values, title ? { title: chosenTitlePart(title, now) } : {});
}

export async function saveWorkProfile(
  userId: string,
  profile: WorkProfile,
  now = Date.now(),
): Promise<SaveWorkProfileResult> {
  return saveWork(userId, {
    country: profile.country,
    timeZone: profile.timeZone,
    workUs: profile.rights.us,
    workUk: profile.rights.uk,
    workEu: profile.rights.eu,
    workCa: profile.rights.ca,
    fullTime: profile.fullTime,
    contract: profile.contract,
    ...(profile.remoteOnly === undefined ? {} : { remoteOnly: profile.remoteOnly }),
    workUpdatedAt: now,
    updatedAt: now,
  });
}

async function saveWork(
  userId: string,
  values: Parameters<typeof saveSettings>[1],
  also: Parts = {},
): Promise<SaveWorkProfileResult> {
  const row = await saveSettings(userId, values, SHARED_COLUMNS, { also });
  return row ? { status: "saved", stored: workProfileOf(row) } : { status: "no_user" };
}
