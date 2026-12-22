import { describe, expect, it } from "vitest";
import type { ContentLang } from "@/i18n/languages";
import { checkScamFlags } from "./flags";

const found = (text: string, lang: ContentLang = "en") =>
  Object.fromEntries(checkScamFlags(text, lang).map((hit) => [hit.flag, hit.found]));

describe("checkScamFlags", () => {
  it("finds a phrase across wrapped lines, double spaces and non-breaking spaces", () => {
    const signs = { money: ["buy equipment", "send you a check"], noInterview: ["No interview"] };
    const text = "We will send you a check to buy equipment. No interview needed.";
    expect(found(text)).toEqual(signs);
    for (const space of ["\n", "\r\n", "  ", "\u00a0"]) {
      expect(found(text.replaceAll(" ", space))).toEqual(signs);
    }
  });

  it("finds a phrase with a curly apostrophe", () => {
    expect(
      found(
        "Gagnez jusqu’à 45 € de l’heure. Frais d’inscription : 20 €. Commencez aujourd’hui.",
        "fr",
      ),
    ).toEqual({
      money: ["Frais d'inscription"],
      pay: ["Gagnez jusqu'à"],
      urgency: ["Commencez aujourd'hui"],
    });
  });

  it("gives the words as the text has them, each once", () => {
    expect(found("Write on Telegram or WHATSAPP, or to Ana@gmail.com. Ana@gmail.com!")).toEqual({
      chat: ["Telegram", "WHATSAPP"],
      freeEmail: ["Ana@gmail.com"],
    });
    expect(found("Du musst Ausrüstung kaufen. Schreib auf Telegram.", "de")).toEqual({
      money: ["Ausrüstung kaufen"],
      chat: ["Telegram"],
    });
  });

  it.each(["en", "de", "es", "fr", "pt"] as const)(
    "knows an English scam on the %s page",
    (lang) => {
      const text =
        "You are hired, no interview needed. We will send you a check to buy equipment. Pay the training fee and send your bank account number.";
      expect(Object.keys(found(text, lang))).toEqual(["money", "personal", "noInterview"]);
    },
  );

  it.each(["en", "de", "es", "fr", "pt"] as const)("leaves an ordinary post alone (%s)", (lang) => {
    const text =
      "Office Manager at Acme, $45,000 a year. Two interviews with the team. Apply at acme.com/careers or write to jobs@acme.com.";
    expect(checkScamFlags(text, lang)).toEqual([]);
  });
});
