// A company page's "Email me new <company> jobs" form (src/lean/pages/company.tsx AlertForm) with no React, loaded by
// a.ts only where the form is: checks the email, posts it to /api/company-alerts as JSON, then says to confirm from
// the inbox in place of the form, or says what went wrong. Its words ride on the form (data-e, data-d, data-f,
// data-x); the slug (data-ca) and the page's language (data-g) go with the email. Counted with the slug only.
import type { track as Track } from "@/lib/analytics/client";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// `track` is handed over: imported here too, it would become a file every lean page loads.
export function wireCompanyAlert(form: HTMLFormElement, track: typeof Track): void {
  const email = form.querySelector<HTMLInputElement>("input[name=email]");
  const trap = form.querySelector<HTMLInputElement>("input[name=website]");
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const status = form.querySelector<HTMLElement>("[role=status]");
  if (!email || !button || !status) return;
  const words = form.dataset;
  const company = words.ca ?? "";
  const say = (text: string, invalid = false) => {
    status.textContent = text;
    if (invalid) email.setAttribute("aria-invalid", "true");
    else email.removeAttribute("aria-invalid");
  };
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = email.value.trim();
    if (value.length > 254 || !EMAIL.test(value)) {
      say(words.e ?? "", true);
      email.focus();
      return;
    }
    say("");
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    let code = 0;
    try {
      const res = await fetch("/api/company-alerts", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: value,
          company,
          locale: words.g ?? "en",
          website: trap?.value ?? "",
        }),
      });
      code = res.status;
    } catch {
      code = 0;
    }
    button.disabled = false;
    button.removeAttribute("aria-busy");
    if (code === 200) {
      track("company_alert_requested", { company: company.slice(0, 40) });
      const done = document.createElement("p");
      done.setAttribute("role", "status");
      done.className = "dn";
      done.textContent = words.d ?? "";
      form.replaceWith(done);
      return;
    }
    if (code === 400) say(words.e ?? "", true);
    else say((code === 429 || code === 409 ? words.x : words.f) ?? "");
  });
}
