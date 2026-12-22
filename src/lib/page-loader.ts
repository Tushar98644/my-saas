// What a click on a link shows while the next page comes: a thin line along the top, over the page they are still
// reading. Only for links the browser itself follows, since a framework's own navigation calls preventDefault and shows
// its own waiting. A page that comes at once never shows it, and it goes with the old page (or after 10 s, if the
// browser stayed: a download, a cancelled load).
const LINE_MS = 120;
const GIVE_UP_MS = 10_000;

function drawLine(): HTMLElement {
  const line = document.createElement("div");
  line.setAttribute("aria-hidden", "true");
  line.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;top:0;left:0;height:2px;width:100%;background:#171717;transform-origin:0 0`;
  line.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(.92)" }], {
    duration: 8_000,
    easing: "cubic-bezier(.1,.7,.2,1)",
    fill: "both",
  });
  return line;
}

// The link a click leaves this page by, if the browser is to follow it.
export function leavingLink(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return null;
  if (link.target && link.target !== "_self") return null;
  const to = new URL(link.href, location.href);
  const same = to.pathname === location.pathname && to.search === location.search;
  return to.origin === location.origin && !same ? link : null;
}

// The same line for a page this document fetches itself; the answer takes it away.
export function beginPageLoad(): () => void {
  let line: HTMLElement | null = null;
  const timers = [
    window.setTimeout(() => document.body.append((line = drawLine())), LINE_MS),
    window.setTimeout(() => line?.remove(), GIVE_UP_MS),
  ];
  return () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    line?.remove();
  };
}

export function showPageLoader(): void {
  let line: HTMLElement | null = null;
  let timers: number[] = [];
  const clear = () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    line?.remove();
  };
  window.addEventListener("click", (event) => {
    if (!leavingLink(event)) return;
    clear();
    timers = [
      window.setTimeout(() => {
        // Answered since, by a listener after this one (src/lean/app/switch.ts).
        if (!event.defaultPrevented) document.body.append((line = drawLine()));
      }, LINE_MS),
      window.setTimeout(clear, GIVE_UP_MS),
    ];
  });
  // Back to this page from the browser's cache: what the click that left it showed is gone too.
  window.addEventListener("pageshow", clear);
}
