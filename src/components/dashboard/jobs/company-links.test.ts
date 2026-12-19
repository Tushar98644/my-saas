import { describe, expect, it } from "vitest";
import { linkedInCompanyUrl, searchName } from "./company-links";

describe("searchName", () => {
  it("drops legal suffixes so searches match how people write the name", () => {
    expect(searchName("Acme, Inc.")).toBe("Acme");
    expect(searchName("Acme Pty. Ltd.")).toBe("Acme");
    expect(searchName("Siemens AG")).toBe("Siemens");
    expect(searchName("  Linear  ")).toBe("Linear");
  });

  it("drops dotted, compound and bracketed suffixes", () => {
    expect(searchName("Mollie B.V.")).toBe("Mollie");
    expect(searchName("Acme S.p.A.")).toBe("Acme");
    expect(searchName("Acme Co.")).toBe("Acme");
    expect(searchName("Acme Technologies Pvt Ltd")).toBe("Acme Technologies");
    expect(searchName("Acme Private Limited")).toBe("Acme");
    expect(searchName("Acme Pte. Ltd.")).toBe("Acme");
    expect(searchName("Acme GmbH & Co. KG")).toBe("Acme");
    expect(searchName("Square Enix Holdings Co., Ltd.")).toBe("Square Enix Holdings");
    expect(searchName("Klarna Bank AB (publ)")).toBe("Klarna Bank");
    expect(searchName("Acme (YC W24)")).toBe("Acme");
  });

  it("never empties the name", () => {
    expect(searchName("Inc")).toBe("Inc");
    expect(searchName("The Browser Company")).toBe("The Browser Company");
    expect(searchName("Costco")).toBe("Costco");
    expect(searchName("(Stealth)")).toBe("(Stealth)");
  });
});

describe("linkedInCompanyUrl", () => {
  it("searches LinkedIn companies by the name without its legal suffix", () => {
    const url = new URL(linkedInCompanyUrl("Acme, Inc."));
    expect(url.pathname).toBe("/search/results/companies/");
    expect(url.searchParams.get("keywords")).toBe("Acme");
  });
});
