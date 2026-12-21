// A lean blog article's two interactive bits (src/lean/pages/blog.tsx), bundled by scripts/site-build/lean-build.ts:
// the contents list marks the section being read (legal-contents.tsx), and the copy button copies the template
// or checklist at the top (copy-button.tsx), saying so for two seconds.

// A little below where a heading lands after a jump, so the jumped-to section counts as read (legal-contents.tsx).
const READ_LINE_PX = 128;
// A short last section may never reach the read line, so the pick holds while the jump's own scroll lands.
const JUMP_HOLD_MS = 600;
const COPIED_MS = 2000;

export function pickReading(
  tops: readonly { id: string; top: number }[],
  { atEnd }: { atEnd: boolean },
): string | null {
  if (atEnd) return tops.at(-1)?.id ?? null;
  let reading: string | null = null;
  for (const { id, top } of tops) if (top <= READ_LINE_PX) reading = id;
  return reading;
}

export function startContents(root: Document = document): void {
  const links = [...root.querySelectorAll<HTMLAnchorElement>(".tc a[href^='#']")];
  if (links.length === 0) return;
  const ids = [...new Set(links.map((link) => link.hash.slice(1)))];
  let heldUntil = 0;
  let frame = 0;
  const mark = (id: string | null) => {
    for (const link of links) {
      if (link.hash.slice(1) === id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };
  const update = () => {
    frame = 0;
    if (performance.now() < heldUntil) return;
    const tops = ids.flatMap((id) => {
      const heading = root.getElementById(id);
      return heading ? [{ id, top: heading.getBoundingClientRect().top }] : [];
    });
    const page = root.documentElement;
    const atEnd =
      window.scrollY > 0 && window.innerHeight + window.scrollY >= page.scrollHeight - 2;
    mark(pickReading(tops, { atEnd }));
  };
  const schedule = () => {
    if (frame === 0) frame = window.requestAnimationFrame(update);
  };
  for (const link of links) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
        return;
      // Folding the phone list before the jump keeps the heading where the browser scrolls it.
      link.closest("details")?.removeAttribute("open");
      mark(link.hash.slice(1));
      heldUntil = performance.now() + JUMP_HOLD_MS;
    });
  }
  schedule();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
}

// The top block as plain text (src/content/blog topText): a template's parts as "Label: text" a blank line
// apart, a checklist's items as "- item" lines.
export function topTextOf(list: Element): string {
  const items = [...list.children];
  if (list.tagName === "OL")
    return items
      .map(
        (item) =>
          `${item.querySelector("b")?.textContent ?? ""}: ${item.querySelector("p")?.textContent ?? ""}`,
      )
      .join("\n\n");
  return items.map((item) => `- ${item.textContent ?? ""}`).join("\n");
}

function toast(title: string, description: string): void {
  const box = document.createElement("div");
  box.className = "ts";
  box.setAttribute("role", "status");
  const heading = document.createElement("b");
  heading.textContent = title;
  const text = document.createElement("p");
  text.textContent = description;
  box.append(heading, text);
  document.body.append(box);
  setTimeout(() => box.remove(), 8000);
}

export function startCopy(root: ParentNode = document): void {
  const button = root.querySelector<HTMLButtonElement>("button[data-d]");
  const list = button?.closest("section")?.querySelector(":scope > ol, :scope > ul");
  const label = button?.querySelector("span");
  if (!button || !list || !label) return;
  const idle = label.textContent ?? "";
  let timer = 0;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(topTextOf(list));
    } catch {
      // As copyText() says it on the App Router page, in the page's language (data-f, data-h).
      toast(
        button.dataset.f ?? "Couldn't copy",
        button.dataset.h ?? "Select the text in the box and copy it from there.",
      );
      return;
    }
    button.classList.add("ok");
    label.textContent = button.dataset.d ?? idle;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.classList.remove("ok");
      label.textContent = idle;
    }, COPIED_MS);
  });
}

if (typeof document !== "undefined") {
  startContents();
  startCopy();
}
