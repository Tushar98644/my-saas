// This page can't reach the studio's saved resumes, so the studio adds the copy itself.
export function startExampleButtons(root: ParentNode = document): void {
  for (const button of root.querySelectorAll<HTMLButtonElement>("button[data-h]")) {
    button.addEventListener("click", () => {
      button.setAttribute("aria-busy", "true");
      window.location.assign(button.dataset.h ?? "/studio");
    });
  }
}

if (typeof document !== "undefined") startExampleButtons();
