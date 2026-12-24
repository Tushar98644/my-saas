import { hasProTools, planIncludes, type PlanId } from "@/config/plans";

type ExtensionTool = "badge" | "save" | "tailor" | "letter" | "fill";

export type ExtensionAccess = Record<ExtensionTool, boolean>;

export function extensionAccess(plan: PlanId): ExtensionAccess {
  return {
    badge: true,
    save: true,
    tailor: planIncludes(plan, "tailor"),
    letter: planIncludes(plan, "letter"),
    fill: hasProTools(plan),
  };
}
