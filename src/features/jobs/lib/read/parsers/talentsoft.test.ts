import { describe, expect, it } from "vitest";
import { readTalentsoft } from "../talentsoft";
import { FeedShapeError } from "./shared";
import { parseTalentsoft } from "./talentsoft";

// Shaped like a career site's list at {company}.talent-soft.com/offre-de-emploi/liste-offres.aspx (trimmed; made-up).
const card = (id: number, title: string, facts: string[]) => `
  <div class="ts-offer-card Layer" title=""><h3 class="ts-offer-card__title">
    <a class="ts-offer-card__title-link " href="/offre-de-emploi/emploi-poste-h-f_${id}.aspx" title="x"> ${title} </a></h3>
    <div class="ts-offer-card-content offerContent"><ul class="ts-offer-card-content__list ">
    ${facts.map((fact) => `<li class="noBorder"> ${fact}</li>`).join("")}</ul></div></div>`;
const page = (total: number, ...cards: string[]) =>
  `<html><head><title>EXEMPLE - R&#233;sultat de votre recherche (${total} offres, page 1) / Tout afficher
  </title></head><body>${cards.join("")}</body></html>`;

describe("Talentsoft career sites", () => {
  it("reads title, day, contract, place and the job's page", () => {
    const { jobs, listed, total } = parseTalentsoft(
      page(
        498,
        card(2334, "Expert &amp; Conseil H/F", [
          "Réf. : 2026-2334",
          "18/12/2026",
          "DUREE INDETERMINEE",
          "Rennes",
        ]),
        card(8386, "Vendeur F/H", ["Réf. : 8386", "19/12/2026", "Eure et Loir (28)"]),
        card(45738, "Engineer", ["Réf. : 2026-45738", "21/12/2026", "Interim", ""]),
      ),
      "Exemple",
      "exemple-recrute",
    );
    expect({ listed, total }).toEqual({ listed: 3, total: 498 });
    expect(jobs[0]).toEqual({
      externalId: "2334",
      company: "Exemple",
      title: "Expert & Conseil H/F",
      location: "Rennes",
      remote: false,
      employmentType: "full_time",
      postedAt: Date.UTC(2026, 11, 18),
      validThrough: null,
      url: "https://exemple-recrute.talent-soft.com/offre-de-emploi/emploi-poste-h-f_2334.aspx",
      text: "",
    });
    expect(jobs[1]).toMatchObject({ location: "Eure et Loir, France", employmentType: null });
    expect(jobs[2]).toMatchObject({ location: "", employmentType: "temporary" });
    expect(() => parseTalentsoft("<title>Maintenance</title>", "X", "x")).toThrow(FeedShapeError);
  });

  it("reads a site in another language, and nothing below a job's own list", () => {
    const { jobs, total } = parseTalentsoft(
      `<title>Beispiel - Ihr Suchergebnis (112 Stellenangebote, Seite 1) / Alle</title>${card(7, "Berater", ["18.12.2026", "Köln"]).replaceAll("offre-de-emploi/emploi-", "stelle/stelle-")}<ul><li>Plan du site</li></ul>`,
      "Beispiel",
      "beispiel-career",
    );
    expect(total).toBe(112);
    expect(jobs[0]).toMatchObject({ location: "Köln", postedAt: Date.UTC(2026, 11, 18) });
  });

  it("reads page after page until the site's own total", async () => {
    const asked: string[] = [];
    const { raws, incremental } = await readTalentsoft(
      "exemple-recrute",
      "Exemple",
      {
        text: async (url) => {
          asked.push(url.searchParams.get("page")!);
          const first = asked.length * 2;
          return page(
            4,
            card(first, "Poste", ["01/12/2026"]),
            card(first + 1, "Poste", ["01/12/2026"]),
          );
        },
      },
      Date.now() + 60_000,
    );
    expect(asked).toEqual(["1", "2"]);
    expect(raws).toHaveLength(4);
    expect(incremental).toBe(false);
  });
});
