// "Start from this example" on a lean resume example (src/lean/pages/resume-examples.tsx), bundled by
// scripts/site-build/lean-build.ts. The page can't reach the studio's saved resumes, so the button takes the visitor to the
// studio with the example's slug and language in its address (data-h), and the studio adds the copy itself
// (src/features/studio/components/example-param.tsx), asking for room first on a Free account as the page used to.
export function startExampleButtons(root: ParentNode = document): void {
  for (const button of root.querySelectorAll<HTMLButtonElement>("button[data-h]")) {
    button.addEventListener("click", () => {
      button.setAttribute("aria-busy", "true");
      window.location.assign(button.dataset.h ?? "/studio");
    });
  }
}

if (typeof document !== "undefined") startExampleButtons();
