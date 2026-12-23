import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { kindOf } from "@/features/board/lib/kind-of";
import {
  byJobs,
  GROUP_NAMES,
  kindCode,
  kindsIn,
  WORK_KINDS,
  type WorkKind,
} from "@/features/board/lib/kinds";
import { packOccupation } from "../store/codes";
import { iscoKind, ssykKind } from "../read/parsers/official-kinds";
import { guessKind, kindModelFrom } from "./kind-model";

const model = kindModelFrom(readFileSync("src/data/job-titles/kind-model.br"));
const guess = (title: string, others: Partial<Record<WorkKind, number>> = {}) => {
  const jobs = new Uint32Array(32);
  for (const [kind, n] of Object.entries(others)) jobs[kindCode(kind as WorkKind)] = n;
  return WORK_KINDS[guessKind(model, title, jobs) - 1] ?? "none";
};

describe("the title model", () => {
  it.each([
    ["PALLETIZER OPERATOR", "factory"],
    ["Ultrasonographer - South Ultrasound", "healthcare"],
    ["Customer Center Specialist", "support"],
    ["Nätverksspecialist till Keepoint", "engineering"],
    ["Filialleiterstellvertreter (m/w/d)", "retail"],
    // Says nothing of the work.
    ["Initiativbewerbung", "none"],
    ["General Application", "none"],
    ["Intern", "none"],
  ])("%s: %s", (title, kind) => expect(guess(title)).toBe(kind));

  it("hears the employer's other jobs where the title says little", () => {
    expect(guess("Shift Supervisor")).toBe("none");
    expect(guess("Shift Supervisor", { food: 400, retail: 10 })).toBe("food");
    expect(guess("Ultrasonographer", { food: 5 })).toBe("healthcare");
  });
});

describe("official occupation codes", () => {
  it.each([
    ["25120", "engineering"],
    ["2221", "healthcare"],
    ["72121", "factory"],
    ["7231", "trades"],
    ["33392", "sales"],
    ["33391", "marketing"],
    ["9112", "cleaning"],
    ["5246", "food"],
    ["01", "security"],
    ["96299", undefined],
  ])("ISCO %s: %s", (code, kind) => expect(iscoKind(code)).toBe(kind));

  it("reads Sweden's own list where it differs, and leaves its managers to their titles", () => {
    expect(ssykKind("4322")).toBe("driving");
    expect(iscoKind("4322")).toBe("office");
    expect(ssykKind("5223")).toBe("retail");
    expect(ssykKind("1230")).toBeUndefined();
  });
});

describe("the list of kinds", () => {
  it("keeps the codes stored jobs hold", () => {
    expect(WORK_KINDS.slice(0, 27).join(" ")).toBe(
      "engineering data design product marketing sales support operations people finance legal " +
        "healthcare care education science hardware trades factory driving retail food cleaning " +
        "security property farming office personal",
    );
  });

  it("puts every kind into one group", () => {
    expect(GROUP_NAMES.flatMap(kindsIn).toSorted()).toEqual([...WORK_KINDS].sort());
  });

  it("puts the other work last whatever its number", () => {
    const jobs = { other: 900, sales: 5, legal: 20 };
    expect((["other", "sales", "legal"] as const).toSorted(byJobs(jobs))).toEqual([
      "legal",
      "sales",
      "other",
    ]);
  });

  it("gives a kind to every group of occupations", () => {
    for (const group of [11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43, 45])
      expect(kindOf(packOccupation(`${group}-1011.00`), 0), String(group)).toBeGreaterThan(0);
  });
});
