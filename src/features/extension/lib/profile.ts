import { createHash } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { resumes } from "@/db/schema";
import { part, selecting, together, type RowsOf } from "@/db/together";
import { settingsPart } from "@/features/account/lib/settings";
import { TEXT_LIMITS } from "@/config/plans";
import type { AccountId } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import { workProfileOf } from "@/features/eligibility/lib/records";
import { placeFromProfile } from "@/features/jobs/lib/match/looking-for";
import { resumeTitle, resumeToText } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { ResumeSchema } from "@/features/resume/lib/validation";
import { extensionAccess } from "./plan";
import { savedPostRefsPart, savedPostsVersion, savedPostsVersionPart } from "./posts";
import type { ExtensionProfile, ExtensionResume } from "./types";

// The badge's resume switcher; tailored copies belong to one job, so they're left out.
const PROFILE_RESUMES = 10;

// Only what the match reads: contacts and links never leave the account.
function matchText(resume: Resume): string {
  const basics = { ...resume.basics, name: "", email: "", phone: "", location: "", links: [] };
  return resumeToText({ ...resume, basics }).slice(0, TEXT_LIMITS.resumeChars);
}

// What the version is made of, for the statement that reads the account.
export const profileReads = (id: AccountId) => ({
  settings: settingsPart(id),
  posts: savedPostsVersionPart(id),
  metas: part({ id: resumes.id, updatedAt: resumes.updatedAt }, (row) =>
    selecting
      .select(row)
      .from(resumes)
      .where(
        and(
          eq(resumes.userId, id),
          sql`coalesce(${resumes.data}->'tailor', 'null'::jsonb) = 'null'::jsonb`,
        ),
      )
      .orderBy(desc(resumes.updatedAt), desc(resumes.id))
      .limit(PROFILE_RESUMES),
  ),
});

const dataPart = (userId: string, ids: string[]) =>
  part({ data: resumes.data }, (row) =>
    selecting
      .select(row)
      .from(resumes)
      .where(and(eq(resumes.userId, userId), inArray(resumes.id, ids))),
  );

function inOrder(rows: readonly { data: unknown }[], ids: string[]): ExtensionResume[] {
  const out: ExtensionResume[] = [];
  for (const row of rows) {
    const parsed = ResumeSchema.safeParse(row.data);
    if (!parsed.success) continue;
    const resume = parsed.data;
    out.push({
      id: resume.id,
      title: resumeTitle(resume),
      updatedAt: resume.updatedAt,
      text: matchText(resume),
    });
  }
  const order = new Map(ids.map((id, index) => [id, index]));
  return out.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

export type ProfileRead =
  { unchanged: true; version: string } | { unchanged: false; profile: ExtensionProfile };

// The version covers everything the badge shows, so an unchanged answer reads no resume text.
export async function readExtensionProfile(
  user: SessionUser,
  known: string | null,
  { metas, settings, posts }: RowsOf<ReturnType<typeof profileReads>>,
): Promise<ProfileRead> {
  const work = workProfileOf(settings[0] ?? null);
  const version = createHash("sha256")
    .update(
      JSON.stringify([
        user.plan,
        user.trialEndsAt ?? null,
        metas.map((meta) => [meta.id, meta.updatedAt]),
        work.updatedAt,
        work.lookingFor.place,
        work.lookingFor.remote,
        savedPostsVersion(posts),
      ]),
    )
    .digest("base64url")
    .slice(0, 22);
  if (known === version) return { unchanged: true, version };
  const profile = work.updatedAt === null ? null : work.profile;
  const ids = metas.map((meta) => meta.id);
  const { data, saved } = await together(await getDb(), {
    data: dataPart(user.id, ids),
    saved: savedPostRefsPart(user.id),
  });
  return {
    unchanged: false,
    profile: {
      version,
      email: user.email,
      plan: user.plan,
      access: extensionAccess(user.plan),
      resumes: inOrder(data, ids),
      workProfile: profile,
      lookingFor: {
        place: work.lookingFor.place ?? placeFromProfile(profile),
        remote: work.lookingFor.remote,
      },
      saved,
    },
  };
}
