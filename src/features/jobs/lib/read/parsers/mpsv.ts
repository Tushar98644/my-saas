import { z } from "zod";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { iscoKind } from "./official-kinds";
import { eachItem, FeedShapeError, httpsLink, joinLocation, type RawJob } from "./shared";
import { payFromFields } from "@/features/jobs/lib/facts/pay";
import type { StatedType } from "@/features/jobs/lib/facts/job-type";

// Vacancies name contact people: only these fields are read, and contacts are cut out (GDPR).

export const MPSV_DUMP_URL = "https://data.mpsv.cz/od/soubory/volna-mista/volna-mista.json.gz";

export const mpsvDetailUrl = (portalId: number) =>
  `https://up.gov.cz/volna-mista-v-cr#/volna-mista-detail/${portalId}`;

const REGIONS: Record<string, string> = {
  "19": "Prague",
  "27": "Central Bohemian Region",
  "35": "South Bohemian Region",
  "43": "Plzeň Region",
  "51": "Karlovy Vary Region",
  "60": "Ústí nad Labem Region",
  "78": "Liberec Region",
  "86": "Hradec Králové Region",
  "94": "Pardubice Region",
  "108": "Vysočina Region",
  "116": "South Moravian Region",
  "124": "Olomouc Region",
  "132": "Zlín Region",
  "141": "Moravian-Silesian Region",
};

const Ref = z.object({ id: z.string() }).nullish();
const Cs = z.object({ cs: z.string().nullish() }).nullish();
const Vacancy = z.object({
  portalId: z.number().int().positive(),
  pozadovanaProfese: Cs,
  profeseCzIsco: Ref,
  zamestnavatel: z.object({ nazev: z.string().nullish() }).nullish(),
  datumVlozeni: z.string().nullish(),
  expirace: z.string().nullish(),
  upresnujiciInformace: Cs,
  urlAdresa: z.string().nullish(),
  mesicniMzdaOd: z.number().nullish(),
  mesicniMzdaDo: z.number().nullish(),
  typMzdy: Ref,
  pocetHodinTydne: z.number().nullish(),
  pracovnePravniVztahy: z.array(z.object({ id: z.string() })).nullish(),
  mistoVykonuPrace: z
    .object({
      typMistaVykonuPrace: Ref,
      pracoviste: z.array(z.object({ adresa: z.object({ kraj: Ref }).nullish() })).nullish(),
    })
    .nullish(),
});
type Vacancy = z.infer<typeof Vacancy>;

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE = /(?:\+|00)?\d[\d\s/-]{7,}\d/g;

export function withoutContacts(text: string): string {
  return text
    .replace(EMAIL, "")
    .replace(PHONE, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function typeOf(vacancy: Vacancy): StatedType | null {
  const kinds = (vacancy.pracovnePravniVztahy ?? []).map((kind) => kind.id);
  const part = kinds.includes("PracovnepravniVztah/zkraceny");
  if (kinds.includes("PracovnepravniVztah/plny")) return part ? "full_or_part" : "full_time";
  if (part) return "part_time";
  if (kinds.some((kind) => /dpp|dpc/.test(kind))) return "contract";
  return null;
}

function placeOf(vacancy: Vacancy): string {
  const where = vacancy.mistoVykonuPrace;
  const regions = [
    ...new Set(
      (where?.pracoviste ?? []).flatMap((spot) => {
        const code = spot.adresa?.kraj?.id?.split("/")[1];
        return code && REGIONS[code] ? [REGIONS[code]] : [];
      }),
    ),
  ];
  return joinLocation([...regions.slice(0, 2), "Czechia"]);
}

const czk = (value: number) => `${value.toLocaleString("en-US").replace(/,/g, " ")} CZK`;

// "TypMzdy/hod" is by the hour, whatever the fields' names say; the rest is by the month.
function payOf({ mesicniMzdaOd: from, mesicniMzdaDo: to, typMzdy }: Vacancy) {
  if (!from) return { pay: null, line: null };
  const [period, words] = /hod$/.test(typMzdy?.id ?? "")
    ? ["hour", "Hourly pay"]
    : ["month", "Monthly pay"];
  const range = !to ? `from ${czk(from)}` : to === from ? czk(from) : `${czk(from)} to ${czk(to)}`;
  return {
    pay: payFromFields({ min: from, max: to, currency: "CZK", period }),
    line: `${words}: ${range}`,
  };
}

export function parseMpsv(data: unknown): RawJob[] {
  const list = (data as { polozky?: unknown } | null)?.polozky;
  if (!Array.isArray(list)) throw new FeedShapeError("mpsv");
  return eachItem(list, Vacancy).flatMap((vacancy): RawJob[] => {
    const title = vacancy.pozadovanaProfese?.cs?.trim();
    const company = vacancy.zamestnavatel?.nazev?.trim();
    if (!title || !company) return [];
    const own = httpsLink(vacancy.urlAdresa);
    const notes = withoutContacts(vacancy.upresnujiciInformace?.cs ?? "");
    const { pay, line } = payOf(vacancy);
    const kind = iscoKind(vacancy.profeseCzIsco?.id.split("/")[1]);
    const hours = vacancy.pocetHodinTydne ? `Hours a week: ${vacancy.pocetHodinTydne}` : null;
    return [
      {
        externalId: String(vacancy.portalId),
        company,
        title,
        location: placeOf(vacancy),
        remote: false,
        employmentType: typeOf(vacancy),
        ...(kind ? { work: { kind, coded: true } } : {}),
        postedAt: toTime(vacancy.datumVlozeni),
        validThrough: toTime(vacancy.expirace),
        url: own ?? mpsvDetailUrl(vacancy.portalId),
        text: [notes, line, hours].filter(Boolean).join("\n\n"),
        pay,
      },
    ];
  });
}
