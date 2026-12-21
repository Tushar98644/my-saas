import { PLANS, PRO_TRIAL } from "@/config/plans";
import { trialOffered } from "./intervals";
import { proFromPrice, trialHeadline } from "./prices";

// Server only: trialOffered reads the billing mode. Kept out of prices.ts so client bundles stay free of it.
// What an upgrade message ends with: the trial while it is offered, else Pro's lowest price.
export function upgradeHeadline(): string {
  return trialOffered()
    ? trialHeadline()
    : `Get ${PLANS[PRO_TRIAL.plan].name} from ${proFromPrice()}`;
}
