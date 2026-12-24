import "server-only";
import { and, count, eq, getTableColumns, gt, max, min, sql } from "drizzle-orm";
import { APPLICATION_COLUMNS, APPLICATIONS_ORDER } from "@/app/api/applications/records";
import { threadReads } from "@/app/api/applications/thread";
import { listedResumes, type ListedKind } from "@/app/api/resumes/backups";
import { applications, extensionTokens, resumes, users, userSettings, writings } from "@/db/schema";
import { part, selecting, type RowsOf } from "@/db/together";
import { SHARED_COLUMNS } from "@/features/account/lib/settings";
import { APPLICATION_LIMITS } from "@/features/applications/lib/schema";
import type { AccountId } from "@/features/auth/lib/session";
import { meterReads } from "@/features/billing/lib/usage/meter-rows";
import { savedPostReads } from "@/features/extension/lib/posts";
import { savedJobsPart } from "@/features/jobs/lib/read/records";
import { WRITINGS_ORDER } from "@/features/letters/lib/records";
import { WRITING_LIMITS } from "@/features/letters/lib/schema";
import type { KnownResumes } from "@/features/resume/lib/sync/api-types";

// Opening the app is one statement: add a read as a part of it, not as a query of its own.

const CHOICE_ROW = {
  createdAt: users.createdAt,
  optInAt: userSettings.marketingOptInAt,
  closedAt: userSettings.marketingPromptClosedAt,
};

// Keeps the answer well under Vercel's 4.5 MB; POST /api/resumes brings the rest.
const MAX_BODY_BYTES = 2_500_000;

const resumesPart = (id: AccountId, synced: KnownResumes) =>
  part(
    {
      kind: sql<ListedKind>`kind`,
      id: resumes.id,
      updatedAt: resumes.updatedAt,
      data: sql<unknown>`data`,
    },
    () => listedResumes(id, synced, MAX_BODY_BYTES),
  );

export type StartAsk = { synced?: KnownResumes; application?: string | null };
export const startReads = (
  id: AccountId,
  now: number,
  { synced = {}, application = null }: StartAsk = {},
) => ({
  ...meterReads(id, now),
  // Before the lists: to the parts after them, "applications" is the list and not the table.
  ...threadReads(id, application),
  ...savedPostReads(id),
  extension: part(
    {
      connectedAt: min(extensionTokens.createdAt),
      lastUsedAt: max(extensionTokens.lastUsedAt),
      browsers: count(),
    },
    (row) =>
      selecting
        .select(row)
        .from(extensionTokens)
        .where(and(eq(extensionTokens.userId, id), gt(extensionTokens.expiresAt, now))),
  ),
  emailChoice: part(CHOICE_ROW, (row) =>
    selecting
      .select(row)
      .from(users)
      .leftJoin(userSettings, eq(userSettings.userId, users.id))
      .where(eq(users.id, id)),
  ),
  settings: part({ ...SHARED_COLUMNS, deletedResumes: userSettings.deletedResumes }, (row) =>
    selecting.select(row).from(userSettings).where(eq(userSettings.userId, id)),
  ),
  resumes: resumesPart(id, synced),
  applications: part(APPLICATION_COLUMNS, (row) =>
    selecting
      .select(row)
      .from(applications)
      .where(eq(applications.userId, id))
      .orderBy(...APPLICATIONS_ORDER)
      .limit(2 * APPLICATION_LIMITS.pageSize + 1),
  ),
  savedJobs: savedJobsPart(id),
  writings: part({ ...getTableColumns(writings), total: sql<number>`count(*) over ()` }, (row) =>
    selecting
      .select(row)
      .from(writings)
      .where(eq(writings.userId, id))
      .orderBy(...WRITINGS_ORDER)
      .limit(WRITING_LIMITS.listed),
  ),
});

export type StartRows = RowsOf<ReturnType<typeof startReads>>;
