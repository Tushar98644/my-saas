// bun extension/scripts/store-shots.ts <out dir>: the four store screenshots (4K masters in <out>/4k, 1280x800 files in <out>) from the fixtures, a scratch dev server and Brave.
import { spawn, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type BrowserContext, type Page } from "@playwright/test";
import sharp from "sharp";
import { jordanV2Resume } from "@/features/resume/lib/jordan-fixture";
import type { Resume } from "@/features/resume/lib/schema";
import { E2E_DIST_DIR, serverEnv } from "../../e2e/env";

const EXT = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const REPO = path.join(EXT, "..");
const OUT = path.resolve(process.argv[2] ?? path.join(tmpdir(), "otto-store-shots"));
const PORT = Number(process.env.SHOTS_PORT) || 3315;
const BASE = `http://localhost:${PORT}`;
const BROWSER =
  process.env.SHOTS_BROWSER ?? "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";
const EMAIL = "jordan.ellis@example.com";
const LONG = { timeout: 180_000 };

// Plain fixtures carry no site CSS; a quiet sheet keeps the page readable and leaves the right side to the badge.
const PAGE_STYLE = `<style>
body{font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#1f2328;background:#fff;max-width:720px;margin:40px 0 40px 72px;padding:0}
h1,h2,h3{line-height:1.25;color:#111}h1{font-size:28px}h2{font-size:21px;margin-top:28px}
a{color:#2557d6}img,svg{max-width:120px;max-height:48px}
input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea{font:inherit;padding:8px 10px;border:1px solid #c9ced6;border-radius:6px;width:100%;box-sizing:border-box;background:#fff}
label{display:block;margin:14px 0 4px;font-weight:500}
button{font:inherit;font-size:14px;border:1px solid #d0d7de;background:#f6f8fa;border-radius:999px;padding:3px 12px;color:#1f2328}
</style>`;

type Shot = { name: string; url: string; file: string; rename?: [string, string][]; css?: string };

const JOB_POST: Shot = {
  name: "1-badge",
  url: "https://www.linkedin.com/jobs/view/4000000001/",
  file: "linkedin-view.html",
};
const FORM: Shot = {
  name: "2-fill",
  url: "https://jobs.lever.co/northwind/8befaec7-bb9f-4cf3-a48c-46b5e3886bf3/apply",
  file: "forms/lever.html",
  // The fixture is a real company's form; the picture names a made-up one.
  rename: [
    ["Zoox", "Northwind"],
    ["zoox", "northwind"],
    ["Administrative Business Partner, Product", "Senior Full-Stack Engineer"],
    ["Foster City, CA", "Austin, TX"],
    ["Product, Features &amp; Homologation – Product and Experience", "Engineering"],
  ],
  // Lever's script hides its upload states and lays the pronouns in a row; without it they stack.
  css: ".resume-upload-label,.resume-upload-working,.error-message,.dropdown-no-results{display:none}ul{list-style:none;padding:0}#candidatePronounsCheckboxes .column-wrapper,#candidatePronounsCheckboxes .table-row{display:inline}#candidatePronounsCheckboxes li{display:inline-block;margin-right:14px}#candidatePronounsCheckboxes label{display:inline;font-weight:400}",
};
// Lever's form page reads its post from the job's own page: a made-up post for a role like the sample person's.
const FORM_POST_HTML = `<!doctype html><html><head><title>Northwind - Senior Full-Stack Engineer</title></head><body>
<div class="section-wrapper page-full-width"><div class="section page-centered posting-header"><div class="posting-headline">
<h2>Senior Full-Stack Engineer</h2><div class="posting-categories"><div class="location">Austin, TX</div><div>Engineering</div><div>Full-time</div></div></div></div>
<div class="section page-centered"><p>Northwind builds the billing platform behind thousands of online stores. You'll own features end to end, from the Postgres schema to the React screens.</p>
<h3>What you'll do</h3><ul><li>Build product features in TypeScript, React and Node.js</li><li>Design APIs in GraphQL and data models in PostgreSQL</li><li>Run services on AWS with Docker and Kubernetes</li></ul>
<h3>Requirements</h3><ul><li>5+ years building web products</li><li>Strong TypeScript, React and PostgreSQL</li><li>Experience with AWS and Kubernetes</li></ul>
<p>You must be authorized to work in the United States.</p></div></div></body></html>`;
const FORM_POST_URLS = ["", "/"].map((end) => `${FORM.url.replace(/\/apply$/, "")}${end}`);
const SECOND_SITE: Shot = {
  name: "3-rights",
  url: "https://in.indeed.com/viewjob?jk=9848b2dc5272bd9c",
  file: "indeed.html",
  css: "[data-testid=vj-job-title]{font-size:28px;margin:0}",
};

function fixtureHtml(shot: Shot): string {
  let html = readFileSync(path.join(EXT, "fixtures", shot.file), "utf8");
  for (const [from, to] of shot.rename ?? []) html = html.replaceAll(from, to);
  const style = /<style/i.test(html) ? "" : PAGE_STYLE;
  const extra = shot.css ? `<style>${shot.css}</style>` : "";
  return html.replace(/<\/head>/i, `${style}${extra}</head>`);
}

function sampleResume(): Resume {
  const resume = jordanV2Resume();
  // No real-looking handles or domains in a public picture.
  return {
    ...resume,
    basics: {
      ...resume.basics,
      email: EMAIL,
      phone: "+1 555 014 2398",
      location: "Austin, TX",
      links: [{ id: "l1", label: "Website", url: "https://jordanellis.example.com" }],
    },
  };
}

function run(cmd: string, args: string[], env: Record<string, string | undefined> = process.env) {
  const result = spawnSync(cmd, args, {
    cwd: REPO,
    env: env as NodeJS.ProcessEnv,
    stdio: "inherit",
  });
  if (result.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed`);
}

async function waitForServer(): Promise<void> {
  const until = Date.now() + 300_000;
  while (Date.now() < until) {
    try {
      if ((await fetch(`${BASE}/robots.txt`)).ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 3_000));
  }
  throw new Error(`The dev server on ${BASE} did not start`);
}

async function call(context: BrowserContext, method: "post" | "put", url: string, data: unknown) {
  const response = await context.request[method](`${BASE}${url}`, {
    data,
    headers: { Origin: BASE },
    ...LONG,
  });
  if (!response.ok()) throw new Error(`${url}: ${response.status()} ${await response.text()}`);
  return (await response.json()) as Record<string, unknown>;
}

async function seedAccount(context: BrowserContext): Promise<void> {
  const sent = await call(context, "post", "/api/auth/request-code", { email: EMAIL });
  await call(context, "post", "/api/auth/verify", { email: EMAIL, code: sent.devCode });
  await call(context, "post", "/api/billing/checkout", { plan: "pro", interval: "month" });
  const resume = sampleResume();
  await call(context, "put", `/api/resumes/${resume.id}`, resume);
  await call(context, "put", "/api/profile", {
    country: "US",
    timeZone: "America/Chicago",
    rights: { us: "authorized", uk: null, eu: null, ca: null },
    fullTime: true,
    contract: true,
    remoteOnly: false,
  });
}

async function save(page: Page, name: string): Promise<void> {
  const master = path.join(OUT, "4k", `${name}.png`);
  await page.screenshot({ path: master });
  await sharp(master)
    .resize(1280, 800, { kernel: "lanczos3" })
    .png({ compressionLevel: 9, palette: false })
    .toFile(path.join(OUT, `${name}.png`));
  console.log(`shot: ${name}`);
}

async function openJob(context: BrowserContext, shot: Shot, ready: string): Promise<Page> {
  const page = await context.newPage();
  await page.goto(shot.url);
  try {
    await page.locator(`otto-for-chrome ${ready}`).waitFor(LONG);
  } catch (error) {
    await page.screenshot({ path: path.join(OUT, `debug-${shot.name}.png`), scale: "css" });
    throw error;
  }
  await page.waitForTimeout(800);
  return page;
}

async function shoot(context: BrowserContext): Promise<void> {
  const html = new Map([JOB_POST, FORM, SECOND_SITE].map((shot) => [shot.url, fixtureHtml(shot)]));
  for (const url of FORM_POST_URLS)
    html.set(url, FORM_POST_HTML.replace("</head>", `${PAGE_STYLE}</head>`));
  // Job sites come from the fixtures; nothing leaves this machine.
  await context.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(BASE) || url.startsWith("chrome-extension:")) return route.continue();
    const body = html.get(url);
    if (body) return route.fulfill({ status: 200, contentType: "text/html", body });
    return route.abort();
  });

  await seedAccount(context);
  const connect = await context.newPage();
  for (const other of context.pages()) if (other !== connect) await other.close();
  await connect.goto(`${BASE}/extension/connect`, LONG);
  await connect.getByText("Otto is on your job hunt").waitFor(LONG);
  await connect.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await connect.waitForTimeout(1_000);

  const job = await openJob(context, JOB_POST, ".card .score");
  await save(job, JOB_POST.name);
  await job.close();

  const form = await openJob(context, FORM, 'button[data-action="fill"]');
  await form.locator('otto-for-chrome button[data-action="fill"]').click();
  await form.locator("otto-for-chrome .fill .links").waitFor(LONG);
  // The form's one question Otto can't answer from the resume: answer it as a person would.
  const asks = form.locator("otto-for-chrome .asks input[data-field]");
  if ((await asks.count()) > 0) {
    await asks.first().fill("United States, citizen since birth");
    await form.locator('otto-for-chrome button[data-action="save-asks"]').click();
    await form.locator("otto-for-chrome .asks").waitFor({ state: "detached", ...LONG });
  }
  await form.evaluate(() => {
    const top = document
      .querySelector('input[name="resume"]')
      ?.closest("li")
      ?.getBoundingClientRect().top;
    window.scrollTo(0, Math.max(0, (top ?? 0) + window.scrollY - 64));
  });
  await form.waitForTimeout(800);
  await save(form, FORM.name);
  await form.close();

  const second = await openJob(context, SECOND_SITE, ".card .score");
  await save(second, SECOND_SITE.name);
  await second.close();

  await connect.bringToFront();
  await save(connect, "4-connect");
}

async function main(): Promise<void> {
  mkdirSync(path.join(OUT, "4k"), { recursive: true });
  const scratch = mkdtempSync(path.join(tmpdir(), "otto-shots-"));
  const nextEnvFile = path.join(REPO, "next-env.d.ts");
  const nextEnv = existsSync(nextEnvFile) ? readFileSync(nextEnvFile, "utf8") : null;

  const env = serverEnv(REPO, path.join(scratch, "db"));
  env.NEXT_PUBLIC_APP_URL = BASE;
  const offline = pathToFileURL(path.join(REPO, "e2e/offline.ts")).href;
  env.NODE_OPTIONS = [env.NODE_OPTIONS, `--import=${offline}`].filter(Boolean).join(" ");
  const server = spawn(path.join(REPO, "node_modules/.bin/next"), ["dev", "--port", String(PORT)], {
    cwd: REPO,
    env: env as NodeJS.ProcessEnv,
    stdio: ["ignore", "ignore", "inherit"],
    detached: true,
  });
  // As in e2e/server.ts: next dev points next-env.d.ts at its own folder, whose regenerated types loop Fast Refresh.
  const keepNextEnv = setInterval(() => {
    if (!existsSync(nextEnvFile)) return;
    const content = readFileSync(nextEnvFile, "utf8");
    if (content.includes(`./${E2E_DIST_DIR}/`)) {
      writeFileSync(nextEnvFile, content.replaceAll(`./${E2E_DIST_DIR}/`, "./.next/"));
    }
  }, 300);

  let context: BrowserContext | null = null;
  try {
    // A dev build pointed at this server, copied aside; extension/dist/dev goes back to its usual port after.
    run("bun", [path.join(EXT, "build.ts"), "dev"], { ...process.env, OTTO_DEV_ORIGIN: BASE });
    const extension = path.join(scratch, "extension");
    cpSync(path.join(EXT, "dist", "dev"), extension, { recursive: true });
    run("bun", [path.join(EXT, "build.ts"), "dev"], { ...process.env, OTTO_DEV_ORIGIN: "" });

    await waitForServer();
    context = await chromium.launchPersistentContext(path.join(scratch, "profile"), {
      executablePath: BROWSER,
      headless: process.env.SHOTS_HEADED !== "1",
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 3,
      locale: "en-US",
      ignoreDefaultArgs: [
        "--disable-extensions",
        "--disable-component-extensions-with-background-pages",
      ],
      args: [
        `--disable-extensions-except=${extension}`,
        `--load-extension=${extension}`,
        "--disable-features=DisableLoadExtensionCommandLineSwitch",
        "--lang=en-US",
        "--no-first-run",
        "--no-default-browser-check",
      ],
    });
    if (context.serviceWorkers().length === 0) {
      await context.waitForEvent("serviceworker", { timeout: 30_000 });
    }
    await shoot(context);
  } finally {
    clearInterval(keepNextEnv);
    await context?.close();
    if (server.pid) {
      try {
        process.kill(-server.pid, "SIGTERM");
      } catch {
        // Already gone.
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    rmSync(scratch, { recursive: true, force: true });
    if (nextEnv !== null) writeFileSync(nextEnvFile, nextEnv);
  }
}

await main();
