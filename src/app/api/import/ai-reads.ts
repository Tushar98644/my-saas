import { planIncludes } from "@/config/plans";
import { takeCall, type Payer, type TakenUnit } from "@/features/billing/lib/usage/call";
import { aiEnabled } from "@/lib/env";
import { log } from "@/lib/log";

export type AiRead = {
  // The unit that pays for it; null leaves the upload to the basic reader.
  unit: TakenUnit | null;
  limited: boolean;
};

export const NO_AI_READ: AiRead = { unit: null, limited: false };
const LIMITED: AiRead = { unit: null, limited: true };

// Credit pays only for a read the person asked for, never for the automatic one after a weak read.
export async function claimAiRead(
  payer: Payer | null,
  { credit = false }: { credit?: boolean } = {},
): Promise<AiRead> {
  if (!aiEnabled()) return NO_AI_READ;
  if (!payer || !planIncludes(payer.user.plan, "import")) return LIMITED;
  try {
    const { unit } = await takeCall(payer, "import", { credit });
    if (unit?.allowed) return { unit, limited: false };
    if (unit?.budget)
      log.warn("ai_budget.reached", { plan: payer.user.plan, period: unit.period.kind });
    return LIMITED;
  } catch (error) {
    log.warn("import.ai_reads_unavailable", {}, error);
    return NO_AI_READ;
  }
}
