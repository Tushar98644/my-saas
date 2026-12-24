const SECOND = 1_000;

export type TailorStageKey = "reading" | "comparing" | "writing" | "still";

const TAILOR_STAGES = [
  { from: 0, key: "reading" },
  { from: 8 * SECOND, key: "comparing" },
  { from: 20 * SECOND, key: "writing" },
  { from: 45 * SECOND, key: "still" },
] as const satisfies readonly { from: number; key: TailorStageKey }[];

export function tailorStage(elapsedMs: number): TailorStageKey {
  let key: TailorStageKey = TAILOR_STAGES[0].key;
  for (const stage of TAILOR_STAGES) if (elapsedMs >= stage.from) key = stage.key;
  return key;
}

export function nextStageIn(elapsedMs: number): number | null {
  const next = TAILOR_STAGES.find((stage) => stage.from > elapsedMs);
  return next ? next.from - elapsedMs : null;
}
