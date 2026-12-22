// The hiring signals waitlist (src/lean/pages/hiring-signals.tsx) with no React: checks the email, posts the
// tagged idea to /api/feedback, then thanks the visitor in place of the fields or says the send failed. Its words
// ride on the form (data-e, data-d, data-f). Bundled by scripts/site-build/lean-build.ts into public/_l/a/waitlist.<hash>.js,
// loaded only by that page.
import {
  isWaitlistEmail,
  WAITLIST_FEATURES,
  waitlistRequest,
  type WaitlistFeature,
} from "@/app/[lang]/(marketing)/hiring-signals/waitlist";

const ERROR_ID = "we-e";

function showError(input: HTMLInputElement, text: string | null): void {
  const field = input.parentElement;
  field?.querySelector(`#${ERROR_ID}`)?.remove();
  const hint = input.getAttribute("aria-describedby")?.split(" ")[0] ?? "";
  if (text === null) {
    input.removeAttribute("aria-invalid");
    input.setAttribute("aria-describedby", hint);
    return;
  }
  const line = document.createElement("p");
  line.id = ERROR_ID;
  line.className = "er";
  line.textContent = text;
  field?.append(line);
  input.setAttribute("aria-invalid", "true");
  input.setAttribute("aria-describedby", `${hint} ${ERROR_ID}`);
}

export function wireWaitlist(form: HTMLFormElement): void {
  const email = form.querySelector<HTMLInputElement>("input[name=email]");
  const note = form.querySelector<HTMLInputElement>("input[name=note]");
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const status = form.querySelector<HTMLElement>("[role=status]");
  if (!email || !note || !button || !status) return;
  const words = form.dataset;
  // Gone as soon as the address is right.
  email.addEventListener("input", () => {
    if (isWaitlistEmail(email.value)) showError(email, null);
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    // At work it stays the button in use: a disabled one would send a keyboard back to the top of the page.
    if (button.ariaBusy) return;
    if (!isWaitlistEmail(email.value)) {
      showError(email, words.e ?? "");
      email.focus();
      return;
    }
    showError(email, null);
    const features = [...form.querySelectorAll<HTMLInputElement>("input[name=features]:checked")]
      .map((box) => box.value)
      .filter((value): value is WaitlistFeature =>
        (WAITLIST_FEATURES as readonly string[]).includes(value),
      );
    button.ariaBusy = "true";
    status.textContent = "";
    let ok = false;
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          waitlistRequest({
            email: email.value,
            features,
            note: note.value,
            pagePath: words.p ?? location.pathname,
          }),
        ),
      });
      ok = res.ok;
    } catch {
      ok = false;
    }
    button.ariaBusy = null;
    if (!ok) {
      status.textContent = words.f ?? "";
      return;
    }
    // The half keeps its height, so nothing under the form moves.
    const half = button.parentElement!;
    half.style.minHeight = `${half.offsetHeight}px`;
    const done = document.createElement("p");
    done.className = "dn";
    done.tabIndex = -1;
    done.textContent = words.d ?? "";
    form.querySelector("fieldset")!.disabled = true;
    half.replaceChildren(done);
    done.focus();
  });
}

if (typeof document !== "undefined") {
  const form = document.querySelector<HTMLFormElement>("form[data-d]");
  if (form) wireWaitlist(form);
}
