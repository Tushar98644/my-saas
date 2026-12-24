"use client";

import { useCallback, useEffect, useState } from "react";
import { failToast } from "@/features/account/components/fail-toast";
import { DEFAULT_INTERVAL, type BillingInterval, type PaidPlanId } from "@/config/plans";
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
    async (
      plan?: PaidPlanId,
      interval?: BillingInterval,
      next?: string | null,
      firstMonth = false,
      counted = false,
    ) => {
      setPending(true);
      if (destination === "checkout" && !counted)
        track("upgrade_clicked", { signed_in: true, interval: interval ?? DEFAULT_INTERVAL });
      try {
        const { url } =
          destination === "checkout"
            ? await api.checkout(plan, interval, next, firstMonth)
            : await api.portal();
        window.location.assign(url);
      } catch (error) {
        setPending(false);
        failToast(FAILURE_TITLES[destination], error);
        if (isApiError(error, "offer_unavailable")) endFirstMonth();
        if (isApiError(error, "bad_request") || isApiError(error, "unauthorized")) {
          void refreshMe();
        }
      }
    },
    [destination],
  );

  return { go, pending };
}
