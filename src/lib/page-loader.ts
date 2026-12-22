// What a click on a link shows while the next page comes: a thin line along the top, then, for a slow page, a quiet
// cover with Otto's face. Only for links the browser itself follows, since a framework's own navigation calls
// preventDefault and shows its own waiting. A page that comes at once never shows either, and both go with the old page
// (or after 10 s, if the browser stayed: a download, a cancelled load).
const LINE_MS = 120;
const COVER_MS = 550;
const GIVE_UP_MS = 10_000;

const FRAME = "position:fixed;z-index:2147483647;pointer-events:none;";

function drawLine(): HTMLElement {
  const line = document.createElement("div");
  line.style.cssText = `${FRAME}top:0;left:0;height:2px;width:100%;background:#171717;transform-origin:0 0`;
  line.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(.92)" }], {
    duration: 8_000,
    easing: "cubic-bezier(.1,.7,.2,1)",
    fill: "both",
  });
  return line;
}

function drawCover(): HTMLElement {
  const cover = document.createElement("div");
  cover.style.cssText = `${FRAME}inset:0;display:grid;place-items:center;background:rgb(255 255 255/.94)`;
  const face = new Image(64, 64);
  face.src = "/icon.svg";
  face.alt = "";
  cover.append(face);
  cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    face.animate([{ transform: "translateY(0)" }, { transform: "translateY(-7px)" }], {
      duration: 720,
      easing: "ease-in-out",
      direction: "alternate",
      iterations: Infinity,
    });
  return cover;
}

function leavesPage(event: MouseEvent): boolean {
  if (event.defaultPrevented || event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return false;
  if (link.target && link.target !== "_self") return false;
  const to = new URL(link.href, location.href);
  const same = to.pathname === location.pathname && to.search === location.search;
  return to.origin === location.origin && !same;
}

export function showPageLoader(): void {
  let shown: HTMLElement[] = [];
  let timers: number[] = [];
  const clear = () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    shown.forEach((part) => part.remove());
    shown = [];
    timers = [];
  };
  const show = (part: HTMLElement) => {
    part.setAttribute("aria-hidden", "true");
    document.body.append(part);
    shown.push(part);
  };
  window.addEventListener("click", (event) => {
    if (!leavesPage(event)) return;
    clear();
    timers = [
      window.setTimeout(() => show(drawLine()), LINE_MS),
      window.setTimeout(() => show(drawCover()), COVER_MS),
      window.setTimeout(clear, GIVE_UP_MS),
    ];
  });
  // Back to this page from the browser's cache: what the click that left it showed is gone too.
  window.addEventListener("pageshow", clear);
}
