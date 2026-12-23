import { and, desc, eq, getTableColumns, lt, or, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { roomPart } from "@/db/locks";
import { writings } from "@/db/schema";
import { insertFrom, together } from "@/db/together";
import { applicationForWriting } from "@/features/applications/lib/links";
import {
  WRITING_LIMITS,
  type CreateWritingInput,
  type UpdateWritingInput,
  type Writing,
} from "./schema";

// Every query is filtered by user_id, so a guessed id never reaches another account's rows.

type Row = typeof writings.$inferSelect;

export type CreateWritingResult =
  { status: "created"; writing: Writing } | { status: "limit_reached" } | { status: "no_user" };

export type UpdateWritingResult = { status: "updated"; writing: Writing } | { status: "not_found" };

export function toWriting(row: Row): Writing {
  return {
    id: row.id,
    kind: row.kind,
    resumeId: row.resumeId,
    resumeTitle: row.resumeTitle,
    company: row.company,
    role: row.role,
    jobUrl: row.jobUrl,
    text: row.body,
    warnings: Array.isArray(row.warnings)
      ? row.warnings.filter((item): item is string => typeof item === "string")
      : [],
    demo: row.demo,
    applicationId: row.applicationId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export const WRITINGS_ORDER = [desc(writings.createdAt), desc(writings.id)];

export async function listWritings(
  userId: string,
  before: Pick<Writing, "createdAt" | "id"> | null = null,
): Promise<{ writings: Writing[]; total: number }> {
  const db = await getDb();
  const rows = await db
    .select({ ...getTableColumns(writings), total: sql<number>`count(*) over ()`.mapWith(Number) })
    .from(writings)
    .where(
      and(
        eq(writings.userId, userId),
        before
          ? or(
              lt(writings.createdAt, before.createdAt),
              and(eq(writings.createdAt, before.createdAt), lt(writings.id, before.id)),
            )
          : undefined,
      ),
    )
    .orderBy(...WRITINGS_ORDER)
    .limit(WRITING_LIMITS.listed);
  return { writings: rows.map(toWriting), total: rows[0]?.total ?? 0 };
}

// Counted under the account's row lock, so parallel saves can't pass WRITING_LIMITS.perUser.
export async function createWriting(
  userId: string,
  input: CreateWritingInput,
  now = Date.now(),
): Promise<CreateWritingResult> {
  const { room, saved } = await together(await getDb(), {
    room: roomPart(userId, "writings"),
    saved: insertFrom(writings, {
      values: {
        id: crypto.randomUUID(),
        userId,
        kind: input.kind,
        resumeId: input.resumeId,
        resumeTitle: input.resumeTitle,
        company: input.company,
        role: input.role,
        jobUrl: input.jobUrl,
        body: input.text,
        warnings: input.warnings,
        demo: input.demo,
        applicationId: applicationForWriting(userId, input.applicationId, input),
        createdAt: now,
        updatedAt: now,
      },
      from: sql`from "room" where "held" < ${WRITING_LIMITS.perUser}`,
      returning: getTableColumns(writings),
    }),
  });
  const [row] = saved;
  if (row) return { status: "created", writing: toWriting(row) };
  return { status: room.length > 0 ? "limit_reached" : "no_user" };
}

export async function updateWriting(
  userId: string,
  id: string,
  change: UpdateWritingInput,
  now = Date.now(),
): Promise<UpdateWritingResult> {
  const db = await getDb();
  const [row] = await db
    .update(writings)
    .set({ body: change.text, updatedAt: now })
    .where(and(eq(writings.userId, userId), eq(writings.id, id)))
    .returning();
  return row ? { status: "updated", writing: toWriting(row) } : { status: "not_found" };
}

export async function deleteWriting(userId: string, id: string): Promise<void> {
  const db = await getDb();
  await db.delete(writings).where(and(eq(writings.userId, userId), eq(writings.id, id)));
}
