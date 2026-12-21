// The hiring report's "Copy citation" button (blog/_components/copy-button.tsx) with no React: copies the
// citation printed above it, says "Copied" for two seconds, and on failure shows the toast copyText() did.
// Bundled by scripts/site-build/lean-build.ts into public/_l/a/copy.<hash>.js, loaded only by the report.

const SHOWN_MS = 2000;
// English only, as the report is (components/ui/copy-text.ts's fallback words).
const FAILED = {
  title: "Couldn't copy",
  text: "Select the text in the box and copy it from there.",
};

function toast(title: string, text: string): void {
  const box = document.createElement("div");
  box.className = "ts";
  box.setAttribute("role", "status");
  const heading = document.createElement("b");
  heading.textContent = title;
  const line = document.createElement("p");
  line.textContent = text;
  box.append(heading, line);
  document.body.append(box);
  setTimeout(() => box.remove(), 8000);
}

export function wireCopy(root: ParentNode): void {
  for (const figure of root.querySelectorAll("figure")) {
    const button = figure.querySelector<HTMLButtonElement>("button[data-k]");
    const label = button?.querySelector("span");
    const quote = figure.querySelector("blockquote");
    if (!button || !label || !quote) continue;
    const idle = label.textContent ?? "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(quote.textContent ?? "");
      } catch {
        toast(FAILED.title, FAILED.text);
        return;
      }
      button.classList.add("ok");
      label.textContent = button.dataset.k ?? idle;
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.classList.remove("ok");
        label.textContent = idle;
      }, SHOWN_MS);
    });
  }
}

if (typeof document !== "undefined") wireCopy(document);
