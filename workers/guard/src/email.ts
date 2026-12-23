import { setting, type Env } from "./config";
import { ask, post, Unread } from "./http";
import type { Mail, Quota } from "./state";
import { PAGES } from "./words";

const escaped = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Pages name themselves, so all text is escaped and only our own links become some.
const linked = (line: string) =>
  PAGES.reduce(
    (text, [url, name]) => text.replace(escaped(url), `<a href="${escaped(url)}">${name}</a>`),
    escaped(line),
  );

const CELL = "padding:6px 12px 6px 0;border-bottom:1px solid #ddd;text-align:left";

export function html({ lines, table = [] }: Pick<Mail, "lines" | "table">): string {
  const rows = table.map((row, index) => {
    const tag = index === 0 ? "th" : "td";
    return `<tr>${row.map((cell) => `<${tag} style="${CELL}">${escaped(cell)}</${tag}>`).join("")}</tr>`;
  });
  const top =
    rows.length > 0 ? `<table style="border-collapse:collapse">${rows.join("")}</table>` : "";
  const body = lines.map((line) => `<p>${linked(line)}</p>`).join("");
  return `<div style="font:16px/1.5 sans-serif;color:#111">${top}${body}</div>`;
}

const number = (value: string | null) =>
  value !== null && /^\d+$/.test(value) ? Number(value) : null;

// Hands an email to Resend. Null when it has this key already (409): that email is on its way.
export async function send(env: Env, mail: Mail): Promise<Quota | null> {
  const { key, subject, lines, table = [] } = mail;
  const init = post(setting(env, "RESEND_API_KEY"), {
    from: setting(env, "EMAIL_FROM"),
    to: [setting(env, "ALERT_TO")],
    subject,
    html: html(mail),
    text: [...table.map((row) => row.join(" | ")), "", ...lines].join("\n"),
  });
  try {
    const { headers } = await ask("Resend", "https://api.resend.com/emails", {
      ...init,
      headers: { ...(init.headers as Record<string, string>), "Idempotency-Key": `guard-${key}` },
    });
    return {
      month: number(headers.get("x-resend-monthly-quota")),
      day: number(headers.get("x-resend-daily-quota")),
    };
  } catch (error) {
    if (error instanceof Unread && error.status === 409) return null;
    throw error;
  }
}
