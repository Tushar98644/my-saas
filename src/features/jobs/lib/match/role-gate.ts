import { neighboursOf, occupationCodes } from "../job-titles";
import { familyOfOccupation, narrowestFamily } from "./roles";
import type { RoleFamily } from "../types";

// An entry is a code or the start of one: "29-1141" is every registered nurse specialty.
const ROLE_GROUPS: readonly (readonly string[])[] = [
  // Software, and not technical support, sales engineering, marketing or finance.
  [
    "11-3021",
    "15-1251",
    "15-1252",
    "15-1253",
    "15-1254",
    "15-1299.08",
    "15-1299.05",
    "15-1243",
    "15-1241",
    "15-1221",
    "15-2051.00",
  ],
  // Data and ML.
  ["15-2051", "15-2041", "15-2031", "15-1243.01", "15-1221", "13-2099.01"],
  // Design.
  ["15-1255", "27-1024"],
  // Product.
  ["11-X101", "15-1299.09"],
  // Marketing.
  ["11-2021", "11-2011", "11-2032", "13-1161", "27-3031", "27-3043"],
  // Sales.
  ["41-4011", "41-4012", "41-3091", "41-9031", "11-2022", "41-1012", "41-X102", "41-X101"],
  // Support.
  ["41-X101", "43-4051", "15-1232", "15-1231"],
  // Legal.
  ["23-1011", "23-1012", "23-2011", "13-1041", "11-9199.02"],
  // Accounting and finance.
  ["13-2011", "11-3031", "13-2061", "13-2082", "13-2051", "13-2031", "43-3031", "43-3051"],
  // Nursing.
  ["29-1141", "29-1171", "29-2061", "29-1161", "29-1151"],
];

export type RoleGate = {
  codes: readonly string[];
  family: RoleFamily | null;
  kin: readonly string[];
};

const startsAny = (code: string, prefixes: readonly string[]) =>
  prefixes.some((prefix) => code.startsWith(prefix));

const gates = new Map<string, readonly string[]>();

function allowedCodes(target: string): readonly string[] {
  const known = gates.get(target);
  if (known) return known;
  const groups = ROLE_GROUPS.filter((group) => startsAny(target, group));
  const prefixes =
    groups.length > 0 ? groups.flat() : [target.slice(0, 7), ...neighboursOf(target).close];
  const codes = occupationCodes().filter((code) => code === target || startsAny(code, prefixes));
  gates.set(target, codes);
  return codes;
}

const kinds = new Map<RoleFamily, readonly string[]>();

function kinOf(family: RoleFamily): readonly string[] {
  let codes = kinds.get(family);
  if (!codes) {
    codes = occupationCodes().filter((code) => narrowestFamily(code) === family);
    kinds.set(family, codes);
  }
  return codes;
}

// "Any role", with no occupation and no kind, lets the skills decide.
export function roleGate(role: {
  occupation: string | null;
  family: RoleFamily | null;
}): RoleGate | null {
  if (role.occupation) {
    return {
      codes: allowedCodes(role.occupation),
      family: role.family ?? familyOfOccupation(role.occupation),
      kin: [],
    };
  }
  return role.family ? { codes: [], family: role.family, kin: kinOf(role.family) } : null;
}

export function gateAllows(
  gate: RoleGate | null,
  job: { occupation?: string | null; family?: RoleFamily | null },
): boolean {
  if (!gate) return true;
  if (gate.codes.length > 0 && job.occupation) return gate.codes.includes(job.occupation);
  if (job.family) return job.family === gate.family;
  return job.occupation ? gate.kin.includes(job.occupation) : false;
}
