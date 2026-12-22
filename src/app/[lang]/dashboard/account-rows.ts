import "server-only";
import { and, asc, count, desc, eq, getTableColumns, gt, max, min, sql } from "drizzle-orm";
import { APPLICATION_COLUMNS, APPLICATIONS_ORDER } from "@/app/api/applications/records";
import { threadReads } from "@/app/api/applications/thread";
import { MAX_RESUMES_PER_USER } from "@/config/plans";
import {
  applications,
  extensionTokens,
  resumes,
  savedPosts,
  users,
  userSettings,
  writings,
} from "@/db/schema";
import { part, selecting, type RowsOf } from "@/db/together";
import { SHARED_COLUMNS } from "@/features/account/lib/settings";
import { APPLICATION_LIMITS } from "@/features/applications/lib/schema";
import type { AccountId } from "@/features/auth/lib/session";
import { meterReads } from "@/features/billing/lib/usage/meter-rows";
import { LIST_COLUMNS } from "@/features/extension/lib/posts";
import { EXTENSION_LIMITS } from "@/features/extension/lib/types";
import { savedJobsPart } from "@/features/jobs/lib/read/records";
import { WRITINGS_ORDER } from "@/features/letters/lib/records";
import { WRITING_LIMITS } from "@/features/letters/lib/schema";
import type { KnownResumes } from "@/features/resume/lib/sync/api-types";

// Opening the app reads the database once (POST /api/start): who is asking, what the frame shows and every list are
// parts of one statement. Adding a read here means adding a part, not a query of its own.

const CHOICE_ROW = {
  createdAt: users.createdAt,
  optInAt: userSettings.marketingOptInAt,
  closedAt: userSettings.marketingPromptClosedAt,
};

// Bodies past this many bytes stay out, so the answer keeps well under Vercel's 4.5 MB; POST /api/resumes brings them.
const MAX_BODY_BYTES = 2_500_000;

// `synced`: the version this browser holds of each resume, by id. The others come whole.
function resumesPart(id: AccountId, synced: KnownResumes) {
  const held = sql`coalesce((${JSON.stringify(synced)}::jsonb ->> ${resumes.id})::float8, -1)`;
  const changed = sql`${held} <> ${resumes.updatedAt}::float8`;
  const upToHere = sql`sum(case when ${changed} then octet_length(${resumes.data}::text) else 0 end)
    over (order by ${resumes.updatedAt} desc, ${resumes.id})`;
  return part(
    {
      id: resumes.id,
      updatedAt: resumes.updatedAt,
      data: sql<unknown>`case when ${changed} and ${upToHere} <= ${MAX_BODY_BYTES} then ${resumes.data} end`,
    },
    (row) =>
      selecting
        .select(row)
        .from(resumes)
        .where(eq(resumes.userId, id))
        .orderBy(desc(resumes.updatedAt), asc(resumes.id))
        .limit(MAX_RESUMES_PER_USER),
  );
}

// What the frame around every page shows (allowances, credit, settings, the extension, the email choice), which resumes
// the account keeps, and the lists of every page. Applications come two pages at once, so a long list is whole when the
// page hydrates. `application`: the one whose own page is opened.
export type StartAsk = { synced?: KnownResumes; application?: string | null };
export const startReads = (
  id: AccountId,
  now: number,
  { synced = {}, application = null }: StartAsk = {},
) => ({
  ...meterReads(id, now),
  // Before the lists: to the parts after them, "applications" is the list and not the table.
  ...threadReads(id, application),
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
  savedPosts: part(LIST_COLUMNS, (row) =>
    selecting
      .select(row)
      .from(savedPosts)
      .where(eq(savedPosts.userId, id))
      .orderBy(desc(savedPosts.savedAt), desc(savedPosts.id))
      .limit(EXTENSION_LIMITS.savedPosts),
  ),
});

export type StartRows = RowsOf<ReturnType<typeof startReads>>;
