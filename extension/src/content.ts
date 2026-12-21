import {
  DEFAULT_HEARD_FROM,
  type ApplyAnswers,
  type ApplyAnswersPatch,
} from "@/features/extension/lib/answers";
import {
  CONNECT_PATH,
  FILL_UPGRADE_PATH,
  savedPostBoardPath,
} from "@/features/extension/lib/links";
import type { ExtensionProfile, ExtensionResume } from "@/features/extension/lib/types";
import { jobSiteOf, SITE_NAMES } from "@/features/extension/lib/urls";
import { chrome } from "./chrome";
import { formPlatformOf, type FormPlatform } from "./forms/platforms";
import { createFormSession, payFrom, type FormSession } from "./forms/session";
import { t } from "./i18n";
import { badgeMatch, type BadgeMatch } from "./match";
import {
  isTabMessage,
  type RecallReply,
  type Request,
  type SaveReply,
  type State,
  type TopPageReply,
} from "./messages";
import { isBoardList, isSplitBoard } from "./page/boards";
import { detectJobPage } from "./page/detect";
import { oneLine, shadowRoots, type Page } from "./page/dom";
import { jobPageUrl, sameJob } from "./page/job-key";
import {
  postFromSelection,
  readDeclaredPost,
  readFormPost,
  readPagePost,
  readPost,
  type JobPost,
} from "./page/post";
import { asksForRating } from "./rate";
import { chosenResume, countSave, readStored, writeStored } from "./storage";
import { mountUi, type UiAction } from "./ui/mount";
import type { Busy, Mode, View } from "./ui/view";

const RUNNING = "__ottoForChrome";
const SCAN_DEBOUNCE_MS = 400;
const SCAN_GAP_MS = 1_500;
const URL_POLL_MS = 800;
const SETTLE_MS = 500;
const JOB_PAGE_TRIES = 3;
// Sites whose own apply flow Otto never fills: their pages are read by their own readers only.
const OWN_APPLY: ReadonlySet<string> = new Set(["linkedin", "naukri", "indeed"]);
// Keys only the badge's own look reads: a change to them needs no fresh state.
const UI_KEYS: ReadonlySet<string> = new Set(["collapsed", "saveCount"]);

function send<T>(request: Request): Promise<T> {
  return chrome.runtime.sendMessage(request) as Promise<T>;
}

function base64url(bytes: ArrayBuffer): string {
  let text = "";
  for (const byte of new Uint8Array(bytes)) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// The same key the server files a saved post under, so "Saved" shows with no round trip.
async function postKey(url: string): Promise<string | null> {
  if (!crypto.subtle) return null;
  return base64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(url)));
}

function currentPage(): Page {
  return { root: document.documentElement, url: location.href, title: document.title };
}

function deviceTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

const yesNo = (value: string | undefined): boolean | null =>
  value === "yes" ? true : value === "no" ? false : null;

// The saved-answers editor's fields, as one update; an emptied question is forgotten.
function answersPatch(fields: Record<string, string>, saved: ApplyAnswers): ApplyAnswersPatch {
  const workRights: ApplyAnswersPatch["workRights"] = {};
  for (const [name, value] of Object.entries(fields)) {
    const match = /^rights\.([A-Z]{2}|EU)\.(authorized|sponsorship)$/.exec(name);
    if (!match) continue;
    const key = match[1]!;
    workRights[key] = {
      authorized: null,
      sponsorship: null,
      ...workRights[key],
      [match[2]!]: yesNo(value),
    };
  }
  return {
    noticePeriod: fields.noticePeriod?.trim() ?? saved.noticePeriod,
    startDate: fields.startDate?.trim() ?? saved.startDate,
    heardFrom: fields.heardFrom?.trim() || DEFAULT_HEARD_FROM,
    relocate: yesNo(fields.relocate),
    currentPay: payFrom(fields, "currentPay"),
    expectedPay: payFrom(fields, "expectedPay"),
    workRights,
    custom: saved.custom.map((item, index) => ({
      question: item.question,
      answer: fields[`custom.${index}`] ?? item.answer,
    })),
  };
}

// Lever's and Ashby's forms, Workday's steps and most "/apply" pages sit beside the post: read it from the job's own page.
async function postFromJobPage(): Promise<JobPost | null> {
  const address = jobPageUrl(location.href);
  if (!address) return null;
  const target = new URL(address);
  if (target.origin !== location.origin || target.href === location.href) return null;
  try {
    // The site's own cookies, as the page itself would send: some sites challenge a request without them.
    const res = await fetch(target.href, { credentials: "same-origin" });
    if (!res.ok) return null;
    const doc = new DOMParser().parseFromString(await res.text(), "text/html");
    const page = { root: doc.documentElement, url: target.href, title: doc.title };
    const own = readPost(page);
    if (own) return own;
    const found = detectJobPage(page);
    return found?.kind === "post" ? readPagePost(page) : null;
  } catch {
    return null;
  }
}

function pageSettled(): Promise<void> {
  const loaded =
    document.readyState === "complete"
      ? Promise.resolve()
      : new Promise<void>((resolve) =>
          window.addEventListener("load", () => resolve(), { once: true }),
        );
  return loaded.then(() => new Promise((resolve) => window.setTimeout(resolve, SETTLE_MS)));
}

// A form page on another site that names the job the person came from belongs to it.
function mentions(title: string): boolean {
  const wanted = oneLine(title).toLowerCase();
  return wanted.length > 2 && oneLine(document.body?.textContent).toLowerCase().includes(wanted);
}

const sameSite = (a: string, b: string) => {
  try {
    return new URL(a).origin === new URL(b).origin;
  } catch {
    return false;
  }
};

function start() {
  const framed = window !== window.top;
  const site = jobSiteOf(location.href);
  const onJobSite = site !== "other";
  // Pages a job site's own reader doesn't know (a form, another kind of job page) are looked at like any site's.
  const detects = !OWN_APPLY.has(site);
  const siteName = onJobSite ? SITE_NAMES[site] : location.hostname.replace(/^www\./, "");
  // A board whose search page shows the picked job beside the list (foundit): watched for picks like a job site.
  const board = isSplitBoard(location.href);
  // LinkedIn's messaging bar sits in the bottom corner.
  const ui = mountUi(act, { framed, bottom: site === "linkedin" ? 64 : 20 });

  let mode: Mode = "card";
  let state: State | null = null;
  let post: JobPost | null = null;
  // The post a form belongs to when the form's page doesn't show it.
  let formPost: JobPost | null = null;
  let formPostFor = "";
  let formTries = 0;
  // A framed form's job, read from the page around the frame.
  let topPost: JobPost | null = null;
  let topAsked = false;
  let formShown = false;
  // The job this tab showed before a reload (an apply step, a sign-in page), from the worker.
  let recalled: JobPost | null = null;
  let remembered = "";
  // On other sites: whether the page is a job post or an application form (detect.ts).
  let detected = false;
  let genericForm = false;
  const platform = formPlatformOf(location.href);
  let session: FormSession | null = null;

  function ensureSession(kind: FormPlatform) {
    session ??= createFormSession({
      platform: kind,
      send,
      post: () => post,
      resumeId: () =>
        state?.profile ? (chosenResume(state.profile, state.resumeId)?.id ?? null) : null,
      changed: () => draw(),
      reveal: () => {
        if (mode === "mini" || mode === "answers") mode = "card";
      },
    });
  }
  if (platform) ensureSession(platform);
  let key: string | null = null;
  let summoned = false;
  let busy: Busy = null;
  let error: string | null = null;
  let selectError: string | null = null;
  // The rating line, on the post whose save asked for it, until the person answers or moves on.
  let askRating = false;
  let cached: { id: string; match: BadgeMatch } | null = null;
  let settled = false;
  let lastUrl = location.href;
  let lastScan = 0;
  let timer = 0;
  const observer = new MutationObserver(() => schedule());

  function matchFor(
    current: JobPost,
    profile: ExtensionProfile,
    resume: ExtensionResume,
  ): BadgeMatch {
    const id = `${current.url}|${current.title}|${current.text.length}|${resume.id}|${profile.version}`;
    if (cached?.id !== id) {
      const options = { now: Date.now(), deviceTimeZone: deviceTimeZone() };
      cached = { id, match: badgeMatch(current, resume.text, profile, options) };
    }
    return cached.match;
  }

  function view(): View {
    const allSites = state?.allSites ?? true;
    if (!post)
      return summoned
        ? { kind: "select", siteName, error: selectError, allSites }
        : { kind: "hidden" };
    if (!state) return { kind: "hidden" };
    if (!state.connected) return { kind: "connect", siteName };
    const profile = state.profile;
    if (!profile) return { kind: "loading", siteName };
    const resume = chosenResume(profile, state.resumeId);
    if (!resume) return { kind: "no-resume", siteName };
    return {
      kind: "match",
      post,
      match: matchFor(post, profile, resume),
      siteName,
      resumes: profile.resumes.map(({ id, title }) => ({ id, title })),
      resumeId: resume.id,
      access: profile.access,
      saved: savedRef() !== null,
      askRating,
      busy,
      error,
      allSites,
      form:
        session && (session.present() || session.state.phase !== "idle")
          ? { allowed: profile.access.fill, state: session.state }
          : null,
    };
  }

  function draw() {
    if (settled) ui.show(view(), mode, session?.state.toast ?? null);
  }

  function loadFormPost() {
    const canonical = jobPageUrl(location.href) ?? "";
    if (!session || (post && post.source !== "form") || formPostFor === canonical) return;
    if (!session.present()) return;
    if (formTries >= JOB_PAGE_TRIES) return;
    formPostFor = canonical;
    formTries += 1;
    void postFromJobPage().then((found) => {
      if (formPostFor !== canonical) return;
      // A failed read is tried again on a later look, a few times at most.
      if (!found) formPostFor = "";
      else formPost = found;
      if (found) scan();
    });
  }

  function loadTopPost() {
    if (!framed || topAsked || !session?.present()) return;
    topAsked = true;
    void send<TopPageReply>({ type: "top-page" }).then((reply) => {
      const top = reply?.page;
      if (!top) return;
      const doc = new DOMParser().parseFromString(top.html, "text/html");
      const page = { root: doc.documentElement, url: top.url, title: top.title };
      const found = detectJobPage(page) ? (readPost(page) ?? readPagePost(page)) : null;
      if (!found) return;
      topPost = found;
      scan();
    });
  }

  // The job already found stays through its own apply steps and sign-in pages, even when they don't show it.
  function kept(): JobPost | null {
    const here = location.href;
    if (formPost && sameJob(formPost.url, here)) return formPost;
    if (post && post.source !== "selection" && post.source !== "form" && sameJob(post.url, here))
      return post;
    // A board's panel loading the next pick keeps showing the last one until it's there.
    if (post && post.source === "page" && isBoardList(here) && sameSite(post.url, here))
      return post;
    if (!recalled) return null;
    if (sameJob(recalled.url, here)) return recalled;
    return genericForm && sameSite(recalled.url, here) && mentions(recalled.title)
      ? recalled
      : null;
  }

  function remember(found: JobPost) {
    if (found.source === "selection" || remembered === found.url) return;
    remembered = found.url;
    void send({ type: "remember-job", post: found });
  }

  function savedRef() {
    if (!key || !state?.profile) return null;
    return state.profile.saved.find((ref) => ref.key === key) ?? null;
  }

  function samePost(a: JobPost | null, b: JobPost | null): boolean {
    return a?.url === b?.url && a?.title === b?.title && a?.text.length === b?.text.length;
  }

  function adopt(next: JobPost | null) {
    if (samePost(post, next)) return;
    post = next;
    key = null;
    error = null;
    askRating = false;
    draw();
    if (next) {
      void postKey(next.url).then((value) => {
        if (post?.url !== next.url) return;
        key = value;
        draw();
      });
    }
  }

  // What this page itself shows, on a supported job site or one detect.ts recognises.
  function ownPost(page: Page): JobPost | null {
    if (onJobSite) {
      // Workday's apply steps reuse the job's address but show a form, not the post.
      if (platform === "workday" && /\/apply(?:\/|$)/i.test(location.pathname)) return null;
      const read = readPost(page);
      if (read || !detects) return read;
    }
    const found = detectJobPage(page, framed);
    detected = found !== null && found.kind !== "frame";
    genericForm = found?.kind === "form";
    if (genericForm && !platform) ensureSession("generic");
    if (found?.kind === "post") return readPagePost(page);
    return genericForm ? readDeclaredPost(page) : null;
  }

  function scan() {
    lastScan = Date.now();
    const page = currentPage();
    const own = ownPost(page);
    if (own) remember(own);
    if (!onJobSite && !detected && !summoned) {
      adopt(own ?? kept());
      return;
    }
    // A framed form that shows less of its job than the page around it (Greenhouse's embed on Airbnb's page) takes the page's.
    if (framed) loadTopPost();
    const fuller = topPost && session?.present() && topPost.text.length > (own?.text.length ?? 0);
    let found = (fuller ? topPost : null) ?? own ?? kept();
    if (!found) loadFormPost();
    const form = session?.present() ?? false;
    // A form with no post anywhere: its own title and words stand in, so the badge and Fill with Otto are still there.
    if (!found && (genericForm || form)) found = readFormPost(page);
    if (found || !summoned) adopt(found);
    else if (!post) adopt(readDeclaredPost(page));
    // A form drawn after the post (Ashby's tab, Workday's next step) brings Fill with Otto in.
    if (form !== formShown) {
      formShown = form;
      draw();
    }
    if (form || genericForm) watchShadows();
  }

  // A form built of web components changes inside their shadow roots, which watching the page doesn't see.
  const watchedShadows = new WeakSet<object>();
  function watchShadows() {
    for (const shadow of shadowRoots(document.documentElement)) {
      if (watchedShadows.has(shadow)) continue;
      watchedShadows.add(shadow);
      observer.observe(shadow as unknown as Node, { childList: true, subtree: true });
    }
  }

  // Single-page sites swap the post in place: look again a moment after the page settles.
  function schedule() {
    window.clearTimeout(timer);
    const wait = Math.max(SCAN_DEBOUNCE_MS, SCAN_GAP_MS - (Date.now() - lastScan));
    timer = window.setTimeout(scan, location.href === lastUrl ? wait : SCAN_DEBOUNCE_MS);
  }

  async function loadState() {
    state = await send<State>({ type: "state" });
    draw();
  }

  function open(path: string) {
    void send({ type: "open", path });
  }

  async function save(): Promise<string | null> {
    const existing = savedRef();
    if (existing) return existing.id;
    if (!post) return null;
    const { site: postSite, url, title, company, location: place, text } = post;
    const reply = await send<SaveReply>({
      type: "save",
      post: { site: postSite, url, title, company, location: place, text },
    });
    if (!reply.ok) {
      error = reply.message;
      return null;
    }
    key = reply.post.key;
    const savedPost = post;
    void countSave().then((count) => {
      if (!asksForRating(count, navigator.userAgent) || post !== savedPost) return;
      askRating = true;
      draw();
    });
    return reply.post.id;
  }

  async function run(kind: Exclude<Busy, null>) {
    if (busy) return;
    busy = kind;
    error = null;
    draw();
    await save();
    busy = null;
    draw();
  }

  function act({ action, value, fields }: UiAction) {
    switch (action) {
      case "connect":
        return open(CONNECT_PATH);
      case "minimize":
        mode = "mini";
        void writeStored({ collapsed: true });
        return draw();
      case "expand":
        mode = "card";
        void writeStored({ collapsed: false });
        return draw();
      case "more":
        mode = "panel";
        return draw();
      case "less":
        mode = "card";
        return draw();
      case "escape":
        if (mode === "panel" || mode === "answers") mode = "card";
        return draw();
      case "fill":
        if (!state?.profile?.access.fill) return open(FILL_UPGRADE_PATH);
        return void session?.run();
      case "save-asks":
        return void session?.saveAsks(fields ?? {});
      case "use-draft":
        return session?.useDraft(fields?.draft ?? "");
      case "cancel-draft":
        return session?.cancelDraft();
      case "answers":
        mode = "answers";
        draw();
        return void session?.openAnswers();
      case "close-answers":
        mode = "card";
        return draw();
      case "save-answers": {
        const saved = session?.state.answers?.saved;
        if (!session || !saved) return;
        return void session.saveAnswers(answersPatch(fields ?? {}, saved)).then((ok) => {
          if (!ok) return;
          mode = "card";
          draw();
        });
      }
      case "undo-applied":
        return void session?.undo();
      case "open-applied": {
        const toast = session?.state.toast;
        return toast?.kind === "applied" ? open(toast.boardPath) : undefined;
      }
      case "close-toast":
        return session?.closeToast();
      case "save":
        return void run("save");
      case "board": {
        const ref = savedRef();
        return ref ? open(savedPostBoardPath(ref.id)) : undefined;
      }
      case "resume":
        if (!value) return;
        // Show the new resume's check at once; storage catches up behind it.
        if (state) state = { ...state, resumeId: value };
        draw();
        return void send({ type: "pick-resume", id: value });
      case "otto":
        return open(state?.profile?.resumes.length ? "/dashboard" : "/studio");
      case "disconnect":
        return void send({ type: "disconnect" });
      case "use-selection": {
        const chosen = postFromSelection(currentPage(), window.getSelection()?.toString() ?? "");
        selectError = chosen ? null : t("selectMore");
        if (chosen) adopt(chosen);
        return draw();
      }
      case "rate":
        askRating = false;
        void send({ type: "rate" });
        return draw();
      case "all-sites":
        return void send({ type: "all-sites" });
      case "rate-dismiss":
        askRating = false;
        return draw();
      case "close":
        summoned = false;
        post = null;
        return draw();
    }
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!isTabMessage(message)) return false;
    // A frame answers the toolbar only for a post it shows; the page itself does the rest.
    if (framed && !post) return false;
    if (!post && !summoned) {
      summoned = true;
      mode = "card";
      scan();
    } else {
      mode = mode === "mini" ? "card" : "mini";
    }
    draw();
    sendResponse({ ok: true });
    return false;
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (Object.keys(changes).every((name) => UI_KEYS.has(name))) return;
    void loadState();
  });

  void readStored().then((stored) => {
    if (stored.collapsed) mode = "mini";
    void loadState();
  });
  scan();
  void send<RecallReply>({ type: "recall-job" }).then((reply) => {
    recalled = reply?.post ?? null;
    if (recalled && !post) scan();
  });
  // After the page's own scripts take over the document, so Otto isn't part of what they hydrate.
  void pageSettled().then(() => {
    settled = true;
    scan();
    draw();
  });

  // Single-page sites: job sites and split-view boards are watched for good; other pages Otto was brought into follow their own navigation.
  observer.observe(document, {
    childList: true,
    subtree: true,
    characterData: onJobSite || board,
  });
  const moved = () => {
    if (location.href === lastUrl) return;
    lastUrl = location.href;
    schedule();
  };
  if (onJobSite || board) window.setInterval(moved, URL_POLL_MS);
  (window as unknown as { navigation?: EventTarget }).navigation?.addEventListener(
    "navigatesuccess",
    moved,
  );
  window.addEventListener("popstate", moved);
}

const flags = window as unknown as Record<string, boolean>;
if (!flags[RUNNING]) {
  flags[RUNNING] = true;
  start();
}
