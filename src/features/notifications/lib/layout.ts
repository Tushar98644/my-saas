import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import type { EmailMessage } from "./email";
import { escapeHtml, FONT, FOREST, INK, MUTED, RULE } from "./email-style";
import { emailMessages, signOff } from "./locale";
import { listUnsubscribeHeaders } from "./unsubscribe";

// The optional emails share one plain layout: it escapes all text, and a middle block brings its own escaped HTML. Every one carries the one-click unsubscribe link, its List-Unsubscribe headers and the sender's postal address.

export type EmailLinks = {
  ottoHeadUrl: string;
  // Null for an email to someone with no account (company job alerts): no settings to link.
  settingsUrl: string | null;
  unsubscribeUrl: string;
};

export type EmailBlock = { text: string; html: string };

type Link = { label: string; url: string };

export type LetterInput = {
  to: string;
  locale: Locale;
  subject: string;
  tag: string;
  lead: readonly string[];
  middle?: EmailBlock;
  after?: readonly string[];
  button: Link;
  // A quieter link under the button, such as the trial.
  secondary?: Link;
  reason: string;
  postalAddress: string;
  links: EmailLinks;
};

const paragraph = (text: string, bottom = 16) =>
  `<p style="margin:0 0 ${bottom}px">${escapeHtml(text)}</p>`;

export function letterEmail(input: LetterInput): EmailMessage {
  const { links, locale } = input;
  const t = emailMessages(locale);
  const sign = signOff(locale);
  const after = input.after ?? [];
  const line = (link: Link) => fmt(t.linkLine, { label: link.label, url: link.url });

  const text = [
    ...input.lead.flatMap((item) => [item, ""]),
    ...(input.middle ? [input.middle.text, ""] : []),
    ...after.flatMap((item) => [item, ""]),
    line(input.button),
    ...(input.secondary ? [line(input.secondary)] : []),
    "",
    sign,
    "",
    "--",
    `${input.reason} ${fmt(t.unsubscribeLine, { url: links.unsubscribeUrl })}`,
    ...(links.settingsUrl ? [line({ label: t.emailSettings, url: links.settingsUrl })] : []),
    input.postalAddress,
  ].join("\n");
  const settings = links.settingsUrl
    ? ` · <a href="${escapeHtml(links.settingsUrl)}" style="color:${MUTED}">${escapeHtml(t.emailSettings)}</a>`
    : "";

  const secondary = input.secondary
    ? `<p style="margin:-8px 0 24px;font-size:14px"><a href="${escapeHtml(input.secondary.url)}" style="color:${INK};font-weight:600">${escapeHtml(input.secondary.label)}</a></p>\n`
    : "";

  const html = `<div style="font-family:${FONT};font-size:16px;line-height:1.5;color:${INK};max-width:480px">
<img src="${escapeHtml(links.ottoHeadUrl)}" width="48" height="48" alt="Otto" style="display:block;margin:0 0 16px;border:0">
${input.lead.map((item) => paragraph(item)).join("\n")}
${input.middle ? input.middle.html : ""}
${after.map((item) => paragraph(item)).join("\n")}
<p style="margin:4px 0 24px"><a href="${escapeHtml(input.button.url)}" style="display:inline-block;background:${FOREST};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 18px;border-radius:10px">${escapeHtml(input.button.label)}</a></p>
${secondary}${paragraph(sign, 24)}
<p style="margin:0;padding-top:16px;border-top:1px solid ${RULE};color:${MUTED};font-size:13px">${escapeHtml(input.reason)} <a href="${escapeHtml(links.unsubscribeUrl)}" style="color:${MUTED}">${escapeHtml(t.unsubscribe)}</a>${settings}</p>
<p style="margin:8px 0 0;color:${MUTED};font-size:13px">${escapeHtml(input.postalAddress)}</p>
</div>`;

  return {
    to: input.to,
    subject: input.subject,
    text,
    html,
    headers: listUnsubscribeHeaders(links.unsubscribeUrl),
    tags: [{ name: "kind", value: input.tag }],
  };
}
