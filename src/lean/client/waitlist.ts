// The hiring signals waitlist (hiring-signals/waitlist-form.tsx) with no React: checks the email, posts the
// tagged idea to /api/feedback, then thanks the visitor in place of the form or says the send failed. Its words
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
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!isWaitlistEmail(email.value)) {
      showError(email, words.e ?? "");
      return;
    }
    showError(email, null);
    const features = [...form.querySelectorAll<HTMLInputElement>("input[name=features]:checked")]
      .map((box) => box.value)
      .filter((value): value is WaitlistFeature =>
        (WAITLIST_FEATURES as readonly string[]).includes(value),
      );
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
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
    button.disabled = false;
    button.removeAttribute("aria-busy");
    if (!ok) {
      status.textContent = words.f ?? "";
      return;
    }
    const done = document.createElement("p");
    done.setAttribute("role", "status");
    done.className = "dn";
    done.textContent = words.d ?? "";
    form.replaceWith(done);
  });
}

if (typeof document !== "undefined") {
  const form = document.querySelector<HTMLFormElement>("form[data-d]");
  if (form) wireWaitlist(form);
}
