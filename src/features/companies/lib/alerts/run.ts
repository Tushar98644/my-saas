import { createHash } from "node:crypto";
import { and, asc, inArray, isNotNull, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { companyAlerts } from "@/db/schema";
import type { CronContext, CronOutcome } from "@/lib/cron/run";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { deployedCompanyPage } from "@/features/jobs/lib/companies/company-page-files";
import type { CompanyPageData } from "@/features/jobs/lib/companies/company-pages";
import { listingRows } from "@/features/jobs/lib/read/records";
import { log } from "@/lib/log";
import {
  emailSender,
  mailPostalAddress,
  type EmailMessage,
  type EmailSender,
} from "@/features/notifications/lib/email";
import { digestEmail, type CompanyJobs } from "./emails";
import { alertLocale, COMPANY_ALERTS, prunePending } from "./records";

// Once a day (.github/workflows/daily.yml, after the company pages are rebuilt): each confirmed address gets one email
// listing the jobs its companies' pages show that Otto first read since that company was last emailed (or since it
// was confirmed), at most COMPANY_ALERTS.jobsPerEmail of them. Nothing new, no email. An address emailed in the last
// 20 hours waits for tomorrow. Unconfirmed sign-ups older than a week are deleted first.

type Row = typeof companyAlerts.$inferSelect;

const httpUrl = (url: string) => /^https?:\/\//.test(url);

// The jobs among these pages' lists that were first read after each one's time, by public job id.
async function firstSeen(db: Db, ids: readonly string[]): Promise<Map<string, number>> {
  const listingIds = [...new Set(ids)].flatMap((id) => listingIdOf(id) ?? []);
  if (listingIds.length === 0) return new Map();
  const rows = await listingRows(db, listingIds);
  return new Map(rows.map((row) => [row.id, row.firstSeenAt]));
}

type AddressDigest = { email: string; rows: Row[]; companies: CompanyJobs[] };

// One address's new jobs, company by company in the order it signed up, capped across companies.
function newJobsFor(
  rows: readonly Row[],
  pages: ReadonlyMap<string, CompanyPageData | null>,
  seen: ReadonlyMap<string, number>,
): CompanyJobs[] {
  let room: number = COMPANY_ALERTS.jobsPerEmail;
  const companies: CompanyJobs[] = [];
  for (const row of [...rows].sort((a, b) => a.createdAt - b.createdAt)) {
    const page = pages.get(row.company);
    if (!page || room <= 0) continue;
    const since = row.sentAt ?? row.confirmedAt ?? row.createdAt;
    const jobs = page.detail.jobs
      .filter(
        (job) =>
          httpUrl(job.url) &&
          (seen.get(job.id) ?? 0) > since &&
          job.postedAt > since - COMPANY_ALERTS.newestMs,
      )
      .slice(0, room)
      .map(({ id, title, location, remote, url, source }) => ({
        id,
        title,
        location,
        remote,
        url,
        source,
      }));
    if (jobs.length === 0) continue;
    room -= jobs.length;
    companies.push({ slug: row.company, name: page.name, jobs });
  }
  return companies;
}

const due = (rows: readonly Row[], now: number) =>
  rows.every((row) => row.sentAt === null || row.sentAt <= now - COMPANY_ALERTS.everyMs);

// What the run reads and sends through; tests pass their own.
export type CompanyAlertDeps = {
  sender: EmailSender | null;
  postalAddress: string | null;
  readPage: (db: Db, slug: string) => Promise<CompanyPageData | null>;
  firstSeen: (db: Db, ids: readonly string[]) => Promise<Map<string, number>>;
};

export async function runCompanyAlerts(
  { now, deadline }: CronContext,
  deps: Partial<CompanyAlertDeps> = {},
): Promise<CronOutcome> {
  const stats = { pruned: 0, addresses: 0, emailed: 0, jobs: 0 };
  const failed = new Set<string>();
  const db = await getDb();
  stats.pruned = await prunePending(db, now);
  const sender = "sender" in deps ? (deps.sender ?? null) : emailSender();
  const postalAddress =
    "postalAddress" in deps ? (deps.postalAddress ?? null) : mailPostalAddress();
  // The deployment's own company page files: no database read per company.
  const readPage = deps.readPage ?? ((_db: Db, slug: string) => deployedCompanyPage(slug));
  const seenOf = deps.firstSeen ?? firstSeen;
  // No email service or no postal address for the footer: digests stay off, as optional emails do.
  if (!sender || !postalAddress) return { stats, complete: true, failed: [] };

  const pages = new Map<string, CompanyPageData | null>();
  const day = new Date(now).toISOString().slice(0, 10);
  const lastSent = sql`coalesce(max(${companyAlerts.sentAt}), 0)`;
  const waiting = await db
    .select({ email: companyAlerts.email })
    .from(companyAlerts)
    .where(isNotNull(companyAlerts.confirmedAt))
    .groupBy(companyAlerts.email)
    // Due only (due() below says the same of one address): those emailed today never use up the run's room. Whoever
    // waited longest comes first, so the day's few emails go round.
    .having(sql`${lastSent} <= ${now - COMPANY_ALERTS.everyMs}`)
    .orderBy(lastSent, asc(companyAlerts.email))
    .limit(COMPANY_ALERTS.maxAddressesPerRun);
  const room = () => COMPANY_ALERTS.digestsPerDay - stats.emailed;
  while (stats.addresses < waiting.length && room() > 0) {
    if (Date.now() >= deadline) return { stats, complete: false, failed: [...failed] };
    const emails = waiting
      .slice(stats.addresses, stats.addresses + COMPANY_ALERTS.addressesPerBatch)
      .map((row) => row.email);
    stats.addresses += emails.length;
    try {
      const rows = await db
        .select()
        .from(companyAlerts)
        .where(and(isNotNull(companyAlerts.confirmedAt), inArray(companyAlerts.email, emails)));
      const byEmail = new Map<string, Row[]>();
      for (const row of rows) byEmail.set(row.email, [...(byEmail.get(row.email) ?? []), row]);
      const dueRows = [...byEmail.values()].filter((group) => due(group, now)).flat();
      for (const slug of new Set(dueRows.map((row) => row.company))) {
        if (!pages.has(slug)) pages.set(slug, await readPage(db, slug));
      }
      const seen = await seenOf(
        db,
        dueRows.flatMap((row) => pages.get(row.company)?.detail.jobs.map((job) => job.id) ?? []),
      );
      const digests: AddressDigest[] = [];
      for (const email of emails) {
        const group = byEmail.get(email) ?? [];
        if (digests.length >= room() || !due(group, now)) continue;
        const companies = newJobsFor(group, pages, seen);
        if (companies.length > 0) digests.push({ email, rows: group, companies });
      }
      const messages: EmailMessage[] = [];
      for (const digest of digests) {
        const [first] = digest.rows;
        if (!first) continue;
        const message = digestEmail({
          to: digest.email,
          locale: alertLocale(first.locale),
          companies: digest.companies,
          token: first.token,
          postalAddress,
        });
        if (message) messages.push(message);
      }
      if (messages.length === 0) continue;
      // The same batch on the same day keeps its key, so a rerun after a lost answer never sends twice.
      const key = createHash("sha256")
        .update(`${day}:${messages.map((message) => message.to).join(",")}`)
        .digest("base64url");
      const result = await sender.sendBatch(messages, `company-alerts-${key}`);
      if (result.sent === 0 && result.failed > 0) {
        failed.add("send");
        continue;
      }
      stats.emailed += result.sent;
      stats.jobs += digests.reduce(
        (sum, digest) => sum + digest.companies.reduce((n, company) => n + company.jobs.length, 0),
        0,
      );
      // Every row of an emailed address moves on, which keeps it to one email a day. Jobs past the cap of 10 are
      // not carried to tomorrow: the button links the company's page with all of them.
      await db
        .update(companyAlerts)
        .set({ sentAt: now })
        .where(
          inArray(
            companyAlerts.id,
            digests.flatMap((digest) => digest.rows.map((row) => row.id)),
          ),
        );
    } catch (error) {
      log.error("cron.company_alerts.batch_failed", error);
      failed.add("batch");
    }
  }
  return { stats, complete: true, failed: [...failed] };
}
