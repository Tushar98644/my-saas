import { eq } from "drizzle-orm";
import { getDb, type Tx } from "@/db/client";
import { lockUser } from "@/db/locks";
import { userSettings } from "@/db/schema";
import { part, selecting, together, type FieldRow } from "@/db/together";
import { saveSettings, SETTINGS_VERSION, settingsUnchanged } from "@/features/account/lib/settings";
import type { AccountId } from "@/features/auth/lib/session";
import { isUserId } from "@/features/auth/lib/users";
import { emptyAnswers, mergeAnswers, type ApplyAnswers, type ApplyAnswersPatch } from "./answers";
import { ApplyAnswersSchema } from "./validation";

function readRow(value: unknown): ApplyAnswers {
  const parsed = ApplyAnswersSchema.safeParse(value);
  return parsed.success ? parsed.data : emptyAnswers();
}

const ANSWER_COLUMNS = { answers: userSettings.applyAnswers, version: SETTINGS_VERSION };

export type AnswersRow = FieldRow<typeof ANSWER_COLUMNS>;

// The saved answers, for the statement that reads the account.
export const answersPart = (id: AccountId) =>
  part(ANSWER_COLUMNS, (row) =>
    selecting.select(row).from(userSettings).where(eq(userSettings.userId, id)).limit(1),
  );

export const answersOf = (row: AnswersRow | null | undefined): ApplyAnswers =>
  row?.answers ? readRow(row.answers) : emptyAnswers();

// Merged into the row this request read (`known`), or, when another tab answered meanwhile, into the newest one under
// the account's row lock, so both land; null once the account is gone.
export async function saveApplyAnswers(
  userId: string,
  patch: ApplyAnswersPatch,
  now = Date.now(),
  known?: AnswersRow | null,
): Promise<ApplyAnswers | null> {
  if (!isUserId(userId)) return null;
  const saved = known === undefined ? null : await mergeInto(known, userId, patch, now);
  if (saved) return saved;
  const db = await getDb();
  return db.transaction(async (tx) => {
    if (!(await lockUser(tx, userId))) return null;
    const { row } = await together(tx, { row: answersPart(userId) });
    return mergeInto(row[0] ?? null, userId, patch, now, tx);
  });
}

async function mergeInto(
  row: AnswersRow | null,
  userId: string,
  patch: ApplyAnswersPatch,
  now: number,
  tx?: Tx,
): Promise<ApplyAnswers | null> {
  const next = ApplyAnswersSchema.parse(mergeAnswers(answersOf(row), patch, now));
  const saved = await saveSettings(
    userId,
    { applyAnswers: next, applyAnswersAt: now, updatedAt: now },
    { userId: userSettings.userId },
    { onlyIf: settingsUnchanged(row?.version ?? null), db: tx },
  );
  return saved && next;
}
