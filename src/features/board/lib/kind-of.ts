import { unpackOccupation } from "@/features/jobs/lib/store/codes";
import { narrowestFamily } from "@/features/jobs/lib/match/roles";
import { kindCode, type WorkKind } from "./kinds";

// Which kind of work a job is, from its occupation (an O*NET code) and the kind of role its title named.

// Hands-on work: the occupation says it whatever the title's words suggested (a shop's "Sales Associate" is not a
// sales rep). The longest start that fits wins.
const FIRST: Partial<Record<WorkKind, readonly string[]>> = {
  healthcare: ["29", "31", "19-303"],
  care: ["21", "39", "31-112"],
  // Hairdressers, coaches and trainers, lifeguards, casino and cinema staff.
  personal: ["39-1", "39-3", "39-4", "39-5", "39-903", "27-202", "33-9092"],
  education: ["25"],
  science: ["19"],
  trades: ["47", "49"],
  factory: ["51"],
  // "Technical Designer" reads as a pattern maker's.
  design: ["51-6092"],
  driving: ["53", "43-5011", "43-5021", "43-5032", "43-5071"],
  retail: ["41-1011", "41-2", "27-1026"],
  // With hotels and travel: porters, tour guides, cabin crew, travel agents.
  food: ["35", "39-6", "39-7", "43-4081", "43-4181", "41-3041", "53-2031"],
  cleaning: ["37"],
  // Guards, and the people who keep a site or its workers safe.
  security: ["33", "19-5", "11-3013.01", "13-1199.07"],
  property: ["41-9021", "41-9022", "11-9141"],
  farming: ["45", "39-2"],
  // Secretaries, assistants and receptionists.
  office: ["43-6", "43-4171", "43-9061"],
};
// Engineers and managers: only when the title named no kind, as a "Senior Engineer (Backend)" can read as a machine
// engineer's occupation.
const NEXT: Partial<Record<WorkKind, readonly string[]>> = {
  hardware: ["17", "11-9041"],
  healthcare: ["11-9111"],
  care: ["11-9151"],
  education: ["11-903"],
  science: ["11-9121"],
  trades: ["11-9021"],
  driving: ["11-3071"],
  // Performers, journalists, editors, interpreters and camera crews; the rest of 27 is design and marketing.
  design: ["27-1013", "27-2", "27-302", "27-304", "27-309", "27-4"],
  food: ["11-9051", "11-9081"],
};
// What is left when neither the title nor the occupation names a kind.
const REST: Partial<Record<WorkKind, readonly string[]>> = {
  office: ["43"],
  design: ["27"],
  operations: ["11", "13"],
};

function longest(
  table: Partial<Record<WorkKind, readonly string[]>>,
  code: string,
): WorkKind | null {
  let best: WorkKind | null = null;
  let length = 0;
  for (const [kind, starts] of Object.entries(table) as [WorkKind, readonly string[]][])
    for (const start of starts)
      if (start.length > length && code.startsWith(start)) {
        best = kind;
        length = start.length;
      }
  return best;
}

// family: the matcher's kind as its code (familyCode, the same as kindCode for those), 0 for none.
export function kindOf(occupation: number, family: number): number {
  const code = unpackOccupation(occupation);
  if (!code) return family;
  const first = longest(FIRST, code);
  if (first) return kindCode(first);
  if (family !== 0) return family;
  const named = longest(NEXT, code) ?? narrowestFamily(code) ?? longest(REST, code);
  return named ? kindCode(named) : 0;
}
