import { afterEach, describe, expect, it } from "vitest";
import { LOCALES, type Locale } from "@/i18n/config";
import { emailMessages } from "./locale";
import { processorNoticeEmail, processorNoticeLinks } from "./processor-notice";
import { trialEndingEmail } from "./trial-ending";
import { unsubscribeCopy, unsubscribePage } from "./unsubscribe-page";

// Every email in English, saved before the builders took a locale: English must never change.

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 10, 20, 14, 0, 0);
const GOLDEN = "./golden/english.json";

function render(locale: Locale) {
  const trial = { to: "maya@example.com", accountUrl: "https://otto.test/account?a=1&b=2", locale };
  const head = "https://otto.test/email/otto-head.png";
  const links = {
    ottoHeadUrl: head,
    settingsUrl: "https://otto.test/dashboard/account#reminders",
    unsubscribeUrl: "https://otto.test/api/notifications/unsubscribe?u=1&t=2&l=career",
  };
  const copy = unsubscribeCopy(locale);
  return {
    trialEmails: [
      trialEndingEmail({
        ...trial,
        plan: "pro",
        interval: "month",
        endsAt: NOW + DAY,
        timeZone: null,
        ottoHeadUrl: head,
      }),
      trialEndingEmail({
        ...trial,
        plan: "pro",
        interval: "3month",
        endsAt: NOW + DAY,
        timeZone: "Australia/Sydney",
        ottoHeadUrl: head,
      }),
    ],
    processorNotice: processorNoticeEmail({
      to: "maya@example.com",
      startsOn: Date.UTC(2026, 11, 1),
      links: processorNoticeLinks("https://otto.test", locale),
      locale,
    }),
    unsubscribePages: [
      ...Object.values(copy.lists).flatMap((list) => [
        unsubscribePage({
          title: list.name,
          message: list.ask,
          action: "/api/notifications/unsubscribe?u=1&t=2&l=jobs&page=1",
          press: list.press,
          settingsUrl: links.settingsUrl,
          ottoHeadUrl: head,
          locale,
        }),
        unsubscribePage({
          title: list.name,
          message: list.done,
          action: null,
          press: "",
          settingsUrl: links.settingsUrl,
          ottoHeadUrl: head,
          locale,
        }),
      ]),
      unsubscribePage({
        title: copy.title,
        message: copy.invalid,
        action: null,
        press: "",
        settingsUrl: links.settingsUrl,
        ottoHeadUrl: head,
        locale,
      }),
    ],
  };
}

function renderAll(locale: Locale) {
  const plain = render(locale).trialEmails;
  process.env.EMAIL_POSTAL_ADDRESS = "1 Main St, Springfield";
  return { ...render(locale), trialWithoutAddress: plain };
}

// The fixed words of every English message, two words or longer, as they would sit in the output.
function englishFragments(tree: unknown): string[] {
  if (typeof tree === "string") {
    return tree
      .split(/\{\w+\}/)
      .map((part) => part.trim())
      .filter((part) => /\p{L}+\s+\p{L}+/u.test(part));
  }
  return Object.values(tree as Record<string, unknown>).flatMap(englishFragments);
}

describe("emails", () => {
  afterEach(() => {
    delete process.env.EMAIL_POSTAL_ADDRESS;
  });

  it("read in English exactly as they did before languages", async () => {
    await expect(`${JSON.stringify(renderAll("en"), null, 2)}\n`).toMatchFileSnapshot(GOLDEN);
  });

  it.each(LOCALES.filter((locale) => locale !== "en"))(
    "read in %s, with no English sentence left",
    (locale) => {
      const english = renderAll("en");
      const translated = renderAll(locale);
      expect(Object.keys(translated)).toEqual(Object.keys(english));
      const output = JSON.stringify(translated).replaceAll("&#39;", "'");
      const leftovers = englishFragments(emailMessages("en")).filter((part) =>
        output.includes(part),
      );
      expect(leftovers).toEqual([]);
      expect(output).toContain(`lang=\\"${locale}\\"`);
    },
  );
});
