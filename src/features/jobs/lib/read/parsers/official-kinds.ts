import type { WorkKind } from "@/features/board/lib/kinds";

// The kind of work a public register states for each job: an occupation code, or a field of its own list. It sorts the
// jobs whose title names no kind (normalize.ts), such as "Ведущий специалист".

type Codes = Partial<Record<WorkKind, string>>;

// ISCO-08, the International Labour Organization's list, by the start of a code: the longest that fits wins. Czechia's
// CZ-ISCO only adds a digit (33391: advertising). Left out: "other" groups that name no work (9629).
const ISCO: Codes = {
  engineering: "133 25 351",
  finance: "1211 1346 241 331 3352 4211 4213 4214 431",
  people: "1212 2423 2424 3333 4416",
  marketing: "1222 2431 2432 33391",
  sales: "1221 2433 2434 332 3339 524",
  support: "422",
  design: "2163 2166 264 265 343 3521",
  operations: "11 12 134 143 242 3323 3332",
  legal: "261 3351 3354 3411",
  healthcare: "1342 22 32 5329 2634",
  care: "1341 1343 1344 2635 2636 3412 3413 5162 53",
  education: "1345 23 262 4411 5165 5312",
  science: "211 212 213 263 314",
  hardware: "214 215 216 311 3522",
  trades: "1322 1323 3121 3123 71 723 74 7541 7542 811 8342 931 9622",
  factory: "1321 3122 313 72 73 75 81 82 932",
  driving: "1324 315 3331 4321 4323 4412 5112 83 933 961 9621",
  retail: "142 52 95",
  food: "141 3434 4221 4224 511 512 513 5246 94",
  cleaning: "515 7544 91",
  security: "0 3355 54",
  property: "3334",
  farming: "131 3142 3143 5164 6 8341 92",
  office: "334 3353 3359 41 4223 4226 4227 4322 44",
  personal: "1431 342 4212 514 516",
};
// Where Sweden's SSYK 2012 differs from ISCO. Its managers (from 1) are numbered another way: left to their titles.
const SSYK: Codes = {
  design: "217",
  science: "218",
  people: "4112",
  finance: "4111",
  healthcare: "535",
  care: "266 267 533 534",
  education: "344",
  food: "345",
  factory: "76",
  property: "3335",
  security: "336",
  driving: "4322",
  office: "421 4225",
};

const starts = (codes: Codes) =>
  new Map(
    Object.entries(codes).flatMap(([kind, list]) =>
      list.split(" ").map((start) => [start, kind as WorkKind] as const),
    ),
  );
const byIsco = starts(ISCO);
const bySsyk = starts(SSYK);

function longest(table: ReadonlyMap<string, WorkKind>, code: string): WorkKind | undefined {
  for (let end = code.length; end > 0; end--) {
    const kind = table.get(code.slice(0, end));
    if (kind) return kind;
  }
}

export const iscoKind = (code: string | null | undefined) =>
  code ? longest(byIsco, code) : undefined;
export const ssykKind = (code: string | null | undefined) =>
  code && !code.startsWith("1") ? (longest(bySsyk, code) ?? longest(byIsco, code)) : undefined;

// Работа в России's fields (codeProfessionalSphere). "NotQualification" names no work.
export const RUSSIAN_FIELDS: Readonly<Record<string, WorkKind>> = {
  AccountingTaxesManagement: "finance",
  Agricultural: "farming",
  BuldindRealty: "trades",
  ChemicalAndFuelIndustry: "factory",
  Communal: "trades",
  Consulting: "operations",
  Culture: "design",
  DeskWork: "office",
  Education: "education",
  ElectricpowerIndustry: "trades",
  Entertainment: "design",
  Finances: "finance",
  Food: "factory",
  Forest: "factory",
  HomePersonal: "care",
  HumanRecruitment: "people",
  Industry: "factory",
  InformationTechnology: "engineering",
  Jurisprudence: "legal",
  Management: "operations",
  Marketing: "marketing",
  MechanicalEngineering: "factory",
  Medicine: "healthcare",
  Metallurgy: "factory",
  Resources: "trades",
  Restaurants: "food",
  RootLightIndustry: "factory",
  Safety: "security",
  Sales: "retail",
  ServiceMaintenance: "support",
  SportsFitnessBeautySalons: "personal",
  StateServices: "office",
  Transport: "driving",
  WorkingSpecialties: "trades",
};

// TaiwanJobs' fields (CJOB1_COUNT). 03 (people, legal and patents) and 22 (other) name no one kind.
export const TAIWAN_FIELDS: Readonly<Record<string, WorkKind>> = {
  "01": "office",
  "02": "sales",
  "04": "finance",
  "05": "design",
  "06": "retail",
  "07": "hardware",
  "08": "engineering",
  "09": "factory",
  "10": "trades",
  "11": "trades",
  "12": "design",
  "14": "education",
  "15": "driving",
  "16": "food",
  "17": "healthcare",
  "18": "security",
  "19": "cleaning",
  "20": "farming",
  "21": "marketing",
};
