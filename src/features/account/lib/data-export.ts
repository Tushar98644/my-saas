import { and, asc, eq, getTableColumns } from "drizzle-orm";
import JSZip from "jszip";
import { BRAND } from "@/config/brand";
import { getDb } from "@/db/client";
import { applications, feedback, resumes, savedPosts, userSettings, writings } from "@/db/schema";
import { creditExport } from "@/features/billing/lib/credit";
import { STATUS_NAMES } from "@/features/applications/lib/status";
import { EXTENSION_LIMITS } from "@/features/extension/lib/types";
import { savedCandidates } from "@/features/jobs/lib/feed/records";
import { MAX_APPLICATIONS_PER_USER, MAX_RESUMES_PER_USER } from "@/config/plans";
import { WRITING_LIMITS } from "@/features/letters/lib/schema";

const day = (at: number) => new Date(at).toISOString().slice(0, 10);

// Far more than anyone makes; the caps only bound the download.
const FEEDBACK_EXPORT_LIMIT = 1_000;

// Every setting, as stored. The answers have their own file.
const NOT_SETTINGS = ["userId", "applyAnswers", "applyAnswersAt", "deletedResumes"] as const;
const SETTINGS_COLUMNS = Object.fromEntries(
  Object.entries(getTableColumns(userSettings)).filter(
    ([key]) => !(NOT_SETTINGS as readonly string[]).includes(key),
  ),
) as Omit<(typeof userSettings)["_"]["columns"], (typeof NOT_SETTINGS)[number]>;

function slug(text: string, fallback: string): string {
  const cleaned = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return cleaned || fallback;
}

// A name used twice gets a number, so no file in the ZIP replaces another.
function uniqueNamer() {
  const used = new Map<string, number>();
  return (name: string, extension: string) => {
    const count = (used.get(name) ?? 0) + 1;
    used.set(name, count);
    return `${count === 1 ? name : `${name}-${count}`}.${extension}`;
  };
}

function csvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  // A leading = + - @ would run as a formula when the file opens in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export async function buildDataExport(userId: string, now = Date.now()): Promise<JSZip> {
  const db = await getDb();
  const creditFile = creditExport(userId);
  const [resumeRows, writingRows, applicationRows, postRows, settingsRows] = await Promise.all([
    db
      .select({ id: resumes.id, data: resumes.data, updatedAt: resumes.updatedAt })
      .from(resumes)
      .where(eq(resumes.userId, userId))
      .orderBy(asc(resumes.createdAt))
      .limit(MAX_RESUMES_PER_USER),
    db
      .select({
        company: writings.company,
        role: writings.role,
        jobUrl: writings.jobUrl,
        body: writings.body,
        createdAt: writings.createdAt,
      })
      .from(writings)
      .where(and(eq(writings.userId, userId), eq(writings.demo, false)))
      .orderBy(asc(writings.createdAt))
      .limit(WRITING_LIMITS.perUser),
    db
      .select({
        company: applications.company,
        role: applications.role,
        jobUrl: applications.jobUrl,
        status: applications.status,
        appliedAt: applications.appliedAt,
        interviewAt: applications.interviewAt,
        interviewTime: applications.interviewTime,
        interviewZone: applications.interviewZone,
        followUpAt: applications.followUpAt,
        resumeTitle: applications.resumeTitle,
        notes: applications.notes,
        statusHistory: applications.statusHistory,
        prep: applications.prep,
      })
      .from(applications)
      .where(eq(applications.userId, userId))
      .orderBy(asc(applications.appliedAt))
      .limit(MAX_APPLICATIONS_PER_USER),
    db
      .select({
        title: savedPosts.title,
        company: savedPosts.company,
        location: savedPosts.location,
        url: savedPosts.url,
        savedAt: savedPosts.savedAt,
        post: savedPosts.post,
      })
      .from(savedPosts)
      .where(eq(savedPosts.userId, userId))
      .orderBy(asc(savedPosts.savedAt))
      .limit(EXTENSION_LIMITS.savedPosts),
    db
      .select({
        answers: userSettings.applyAnswers,
        updatedAt: userSettings.applyAnswersAt,
        settings: SETTINGS_COLUMNS,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1),
  ]);
  const [savedJobRows, feedbackRows] = await Promise.all([
    // An open job as it is now, a closed one as it was when saved.
    savedCandidates(db, userId).then((rows) =>
      rows
        .map(({ title, company, location, url, savedAt }) => ({
          title,
          company,
          location,
          url,
          savedAt,
        }))
        .reverse(),
    ),
    db
      .select({
        kind: feedback.kind,
        message: feedback.message,
        pagePath: feedback.pagePath,
        createdAt: feedback.createdAt,
      })
      .from(feedback)
      .where(eq(feedback.userId, userId))
      .orderBy(asc(feedback.createdAt))
      .limit(FEEDBACK_EXPORT_LIMIT),
  ]);
  const settingsRow = settingsRows[0] ?? null;
  const answers =
    settingsRow?.answers == null
      ? null
      : { answers: settingsRow.answers, updatedAt: settingsRow.updatedAt };
  const settings = settingsRow?.settings ?? null;
  const credit = await creditFile;

  const zip = new JSZip();
  zip.file(
    "README.txt",
    [
      `Your ${BRAND.name} data, downloaded on ${day(now)}.`,
      "",
      `resumes/: ${resumeRows.length} resumes saved to your account, as JSON.`,
      `cover-letters/: ${writingRows.length} cover letters, as text.`,
      `applications.csv and applications.json: ${applicationRows.length} tracked applications.`,
      ...(postRows.length > 0
        ? [
            `saved-posts.json: ${postRows.length} jobs saved from Otto for Chrome, with their posts.`,
          ]
        : []),
      ...(answers
        ? ["apply-answers.json: the answers Otto for Chrome puts into application forms."]
        : []),
      ...(settings
        ? [
            "settings.json: your settings (where you can work, Looking for, email choices), as Otto stores them.",
          ]
        : []),
      ...(savedJobRows.length > 0
        ? [`saved-jobs.json: ${savedJobRows.length} jobs saved from the Jobs tab.`]
        : []),
      ...(feedbackRows.length > 0
        ? [`feedback.json: ${feedbackRows.length} feedback notes you sent.`]
        : []),
      ...(credit
        ? [
            "credit.json: your credit balance in cents, and each top-up (with its payment id), refund taken back and spend (with the feature), in cents.",
          ]
        : []),
      "",
      "Resumes kept only in this browser and not backed up yet aren't included.",
      "",
    ].join("\n"),
  );

  const resumeName = uniqueNamer();
  for (const row of resumeRows) {
    const title = typeof row.data.title === "string" ? row.data.title : "";
    zip.file(
      `resumes/${resumeName(slug(title, "resume"), "json")}`,
      JSON.stringify(row.data, null, 2),
    );
  }

  const writingName = uniqueNamer();
  for (const row of writingRows) {
    const about = [row.role, row.company].filter(Boolean).join(" at ");
    const lines = [
      about ? `For: ${about}` : null,
      row.jobUrl ? `Job post: ${row.jobUrl}` : null,
      `Written: ${day(row.createdAt)}`,
      "",
      row.body,
      "",
    ].filter((line): line is string => line !== null);
    const name = `${day(row.createdAt)}-${slug(row.company || row.role, "letter")}`;
    zip.file(`cover-letters/${writingName(name, "txt")}`, lines.join("\n"));
  }

  const header = [
    "Company",
    "Role",
    "Status",
    "Applied",
    "Interview",
    "Follow up",
    "Resume",
    "Job post",
    "Notes",
  ];
  const csv = [
    header.join(","),
    ...applicationRows.map((row) =>
      [
        row.company,
        row.role,
        STATUS_NAMES[row.status],
        day(row.appliedAt),
        row.interviewAt === null ? null : day(row.interviewAt),
        row.followUpAt === null ? null : day(row.followUpAt),
        row.resumeTitle,
        row.jobUrl,
        row.notes,
      ]
        .map(csvCell)
        .join(","),
    ),
  ];
  zip.file("applications.csv", `${csv.join("\r\n")}\r\n`);
  zip.file("applications.json", JSON.stringify(applicationRows, null, 2));
  if (postRows.length > 0) zip.file("saved-posts.json", JSON.stringify(postRows, null, 2));
  if (answers) zip.file("apply-answers.json", JSON.stringify(answers, null, 2));
  if (settings) zip.file("settings.json", JSON.stringify(settings, null, 2));
  if (savedJobRows.length > 0) zip.file("saved-jobs.json", JSON.stringify(savedJobRows, null, 2));
  if (feedbackRows.length > 0) zip.file("feedback.json", JSON.stringify(feedbackRows, null, 2));
  if (credit) zip.file("credit.json", JSON.stringify(credit, null, 2));

  return zip;
}

export type ZipStreamEnd = { bytes: number } | { error: unknown };

// Streamed, since Vercel's 4.5 MB limit is only on whole responses and a full account's ZIP can pass it.
export function zipStream(
  zip: JSZip,
  onEnd?: (end: ZipStreamEnd) => void,
): ReadableStream<Uint8Array> {
  const output = zip.generateInternalStream({
    type: "uint8array",
    compression: "DEFLATE",
    streamFiles: true,
  });
  let bytes = 0;
  return new ReadableStream<Uint8Array>({
    start(controller) {
      output
        .on("data", (chunk) => {
          bytes += chunk.length;
          controller.enqueue(chunk);
          if ((controller.desiredSize ?? 1) <= 0) output.pause();
        })
        .on("error", (error) => {
          controller.error(error);
          onEnd?.({ error });
        })
        .on("end", () => {
          controller.close();
          onEnd?.({ bytes });
        });
    },
    pull() {
      output.resume();
    },
    cancel() {
      output.pause();
    },
  });
}
