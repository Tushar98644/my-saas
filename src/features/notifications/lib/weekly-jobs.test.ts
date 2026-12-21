import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { applications, resumes, savedJobs } from "@/db/schema";
import { createUser, resetDb, setPlan } from "@/features/auth/lib/test-helpers";
import { resetEnvForTests } from "@/lib/env";
import type { RawJob } from "@/features/jobs/lib/feed/parsers";
import { saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import { changeJobs, storedJobIds } from "@/features/jobs/lib/feed/test-fixtures";
import { emptyResume, newBullet, newId, type Resume } from "@/features/resume/lib/schema";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { rankNewMatches } from "./weekly-jobs";

const jobUrl = (id: string) => `https://job-boards.greenhouse.io/acme/jobs/${id}`;

async function jobIdOf(id: string): Promise<string> {
  const rows = await storedJobIds(await getDb());
  return rows.find((row) => row.externalId === id)!.id;
}

async function firstSeen(id: string, at: number) {
  await changeJobs(
    await getDb(),
    (job) => job.ext === id,
    (job) => {
      job.seen = Math.floor(at / 60_000);
    },
  );
}

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: `Company ${id}`,
    title: "Backend Engineer",
    location: "Remote - Germany",
    remote: true,
    employmentType: "full_time",
    postedAt: Date.now() - DAY_MS,
    validThrough: null,
    url: jobUrl(id),
    text: "Build services in TypeScript, Node.js and PostgreSQL on Kubernetes.",
    ...overrides,
  };
}

async function seedJobs(list: RawJob[]) {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
  await saveJobs(db, { source: "greenhouse", board: "acme" }, list, Date.now(), { snapshot: true });
}

function engineerResume(): Resume {
  return {
    ...emptyResume(Date.now()),
    experience: [
      {
        id: newId(),
        company: "Northwind",
        title: "Software Engineer",
        location: "",
        startDate: "Jan 2021",
        endDate: "Present",
        bullets: [newBullet("Built services in TypeScript and Node.js on PostgreSQL.")],
      },
    ],
    skills: [
      {
        id: newId(),
        label: "Skills",
        items: ["TypeScript", "Node.js", "PostgreSQL", "React", "Go"],
      },
    ],
  };
}

async function withResume(email: string) {
  const user = await createUser(email);
  const data = engineerResume();
  await (await getDb()).insert(resumes).values({
    userId: user.id,
    id: data.id,
    data,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  return user;
}

async function newMatches(userId: string, plan: "free" | "pro", since = 0) {
  const found = await rankNewMatches(await getDb(), { userId, plan }, since, Date.now(), null);
  return found && { ...found, names: found.jobs.map((job) => `${job.title} at ${job.company}`) };
}

describe("rankNewMatches", () => {
  beforeEach(async () => {
    await resetDb();
    resetEnvForTests();
  });

  afterEach(() => {
    resetEnvForTests();
  });

  it("ranks the account's matches posted this week, and nothing without a resume", async () => {
    await seedJobs([
      raw("1"),
      raw("2", { title: "Senior Frontend Engineer", text: "React and TypeScript." }),
      raw("3", { title: "Platform Engineer", postedAt: Date.now() - 10 * DAY_MS }),
      raw("4", { title: "Account Executive", text: "Sell with Salesforce." }),
    ]);
    const pro = await setPlan(await withResume("pro@example.com"), "pro");
    const never = await createUser("never@example.com");

    const found = await newMatches(pro.id, "pro");
    expect(found?.names).toHaveLength(2);
    expect(found?.names).toContain("Backend Engineer at Company 1");
    expect(found?.names).toContain("Senior Frontend Engineer at Company 2");
    expect(found).toMatchObject({ free: false, more: 0 });
    expect(await newMatches(never.id, "free")).toBeNull();
  });

  it("counts only jobs Otto first read since the last note", async () => {
    const lastSent = Date.now() - 6.8 * DAY_MS;
    await seedJobs([
      raw("1", { postedAt: Date.now() - 6.9 * DAY_MS }),
      raw("2", {
        title: "Senior Frontend Engineer",
        text: "React and TypeScript.",
        postedAt: Date.now() - 2 * HOUR_MS,
      }),
      raw("3", { title: "Platform Engineer", postedAt: lastSent - HOUR_MS }),
    ]);
    await firstSeen("1", lastSent - HOUR_MS);
    await firstSeen("3", lastSent + 20 * HOUR_MS);
    const user = await setPlan(await withResume("pro@example.com"), "pro");

    const names = (await newMatches(user.id, "pro", lastSent))?.names.join(" ");
    expect(names).toContain("Company 2");
    expect(names).toContain("Company 3");
    expect(names).not.toContain("Company 1");
    expect((await newMatches(user.id, "pro", Date.now()))?.jobs).toEqual([]);
  });

  it("counts Free's closest few, as the Jobs tab shows them", async () => {
    await seedJobs(
      Array.from({ length: 8 }, (_, index) =>
        raw(String(index + 1), { postedAt: Date.now() - (index + 1) * HOUR_MS }),
      ),
    );
    const user = await withResume("free@example.com");
    const found = await newMatches(user.id, "free");
    expect(found?.jobs).toHaveLength(5);
    expect(found).toMatchObject({ free: true, more: 3 });
  });

  it("leaves out jobs the account already saved or applied to", async () => {
    await seedJobs([
      raw("1"),
      raw("2", { title: "Backend Developer" }),
      raw("3", { title: "Software Engineer" }),
    ]);
    const user = await setPlan(await withResume("pro@example.com"), "pro");
    const db = await getDb();
    await db.insert(savedJobs).values({ userId: user.id, jobId: await jobIdOf("1"), savedAt: 1 });
    const applied = {
      userId: user.id,
      company: "Company",
      appliedAt: 1,
      statusChangedAt: 1,
      createdAt: 1,
      updatedAt: 1,
    };
    await db
      .insert(applications)
      .values({ ...applied, id: crypto.randomUUID(), jobId: await jobIdOf("2") });
    expect((await newMatches(user.id, "pro"))?.names).toEqual(["Software Engineer at Company 3"]);

    await db.delete(applications);
    await db.delete(savedJobs);
    await db
      .insert(applications)
      .values({ ...applied, id: crypto.randomUUID(), jobUrl: jobUrl("3") });
    await db
      .insert(applications)
      .values({ ...applied, id: crypto.randomUUID(), jobUrl: jobUrl("1") });
    expect((await newMatches(user.id, "pro"))?.names).toEqual(["Backend Developer at Company 2"]);
  });
});
