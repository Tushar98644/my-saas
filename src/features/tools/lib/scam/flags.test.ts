import { describe, expect, it } from "vitest";
import { checkScamFlags } from "./flags";

const flags = (text: string, lang: "en" | "de" = "en") =>
  checkScamFlags(text, lang).map((hit) => hit.flag);

describe("checkScamFlags", () => {
  it("finds money asks, chat apps, free email and no interview in a classic fake offer", () => {
    const hits = checkScamFlags(
      "Congrats! You're hired, no interview needed. Contact our HR on Telegram or hr.team@gmail.com. We will send you a check to buy equipment.",
      "en",
    );
    const by = Object.fromEntries(hits.map((hit) => [hit.flag, hit.found]));
    expect(by.chat).toEqual(["telegram"]);
    expect(by.freeEmail).toEqual(["hr.team@gmail.com"]);
    expect(by.noInterview).toEqual(["no interview"]);
    expect(by.money).toContain("send you a check");
  });

  it("passes an ordinary job post", () => {
    expect(
      flags(
        "Data Analyst at Northwind. You'll build dashboards in SQL. Apply at careers.northwind.com. Interviews start in March.",
      ),
    ).toEqual([]);
  });

  it("doesn't match inside other words", () => {
    expect(flags("We are a designated signalling team at kikker labs")).toEqual([]);
  });

  it("reads each language's own phrases", () => {
    expect(flags("Sofort eingestellt, schreib uns auf WhatsApp", "de")).toEqual([
      "chat",
      "noInterview",
    ]);
  });
});
