import { manifestCovers } from "./all-sites";
import { chrome } from "./chrome";
import { OTTO_ORIGIN } from "./config";
import { detectJobPage } from "./page/detect";

// It only looks; the badge (content.js) is brought in on a job page.

const FLAG = "__ottoScout";
const DEBOUNCE_MS = 700;
const WATCH_MS = 20_000;

function scout() {
  const framed = window !== window.top;
  if (location.origin === OTTO_ORIGIN || manifestCovers(location.href, framed)) return;
  let done = false;
  let timer = 0;
  let stopTimer = 0;
  let observer: MutationObserver | null = null;
  let lastUrl = location.href;

  function stop() {
    observer?.disconnect();
    observer = null;
    window.clearTimeout(timer);
    window.clearTimeout(stopTimer);
    timer = 0;
  }

  function check() {
    timer = 0;
    if (done) return;
    const found = detectJobPage(
      { root: document.documentElement, url: location.href, title: document.title },
      framed,
    );
    if (!found || found.kind === "frame") return;
    done = true;
    stop();
    void chrome.runtime.sendMessage({ type: "inject" }).catch(() => undefined);
  }

  function soon() {
    if (!timer && !done) timer = window.setTimeout(check, DEBOUNCE_MS);
  }

  function watch() {
    if (done) return;
    window.clearTimeout(stopTimer);
    stopTimer = window.setTimeout(stop, WATCH_MS);
    if (observer) return;
    observer = new MutationObserver(soon);
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  function navigated() {
    if (location.href === lastUrl) return;
    lastUrl = location.href;
    soon();
    watch();
  }

  check();
  watch();
  const navigation = (window as unknown as { navigation?: EventTarget }).navigation;
  navigation?.addEventListener("navigatesuccess", navigated);
  window.addEventListener("popstate", navigated);
}

const flags = window as unknown as Record<string, boolean>;
if (!flags[FLAG]) {
  flags[FLAG] = true;
  scout();
}
