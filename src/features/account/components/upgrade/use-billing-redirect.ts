"use client";

import { useCallback, useEffect, useState } from "react";
import { failToast } from "@/features/account/components/fail-toast";
import type { BillingInterval, PaidPlanId } from "@/config/plans";
import { endFirstMonth } from "@/features/billing/components/first-month";
import { track } from "@/lib/analytics/client";
import { api, isApiError } from "@/lib/api/client";
import { refreshMe } from "../use-me";

export type BillingDestination = "checkout" | "portal";

const FAILURE_TITLES: Record<BillingDestination, string> = {
  checkout: "Couldn't start checkout",
  portal: "Couldn't open billing",
};

export function useBillingRedirect(destination: BillingDestination) {
  const [pending, setPending] = useState(false);

  // Back from the provider can restore this page from bfcache with the button still spinning.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const go = useCallback(
    // firstMonth: the page showed the first-month price, so the checkout must be at that price.
    async (
      plan?: PaidPlanId,
      interval?: BillingInterval,
      next?: string | null,
      firstMonth = false,
    ) => {
      setPending(true);
      if (destination === "checkout") track("upgrade_clicked");
      try {
        const { url } =
          destination === "checkout"
            ? await api.checkout(plan, interval, next, firstMonth)
            : await api.portal();
        window.location.assign(url);
      } catch (error) {
        setPending(false);
        const changingPlan = isApiError(error, "plan_change_failed");
        failToast(changingPlan ? "Couldn't change your plan" : FAILURE_TITLES[destination], error);
        if (isApiError(error, "offer_unavailable")) endFirstMonth();
        if (changingPlan || isApiError(error, "bad_request") || isApiError(error, "unauthorized")) {
          void refreshMe();
        }
      }
    },
    [destination],
  );

  return { go, pending };
}
