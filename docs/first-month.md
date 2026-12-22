# First month at a lower price

Pro's first month at $15, then $20 a month. Built and **off**: `FIRST_MONTH.on` in `src/config/plans.ts`.

## Turn it on

1. In Dodo (live mode), **Discounts**, create a code:

   | Field                    | Value                                                |
   | ------------------------ | ---------------------------------------------------- |
   | Discount Name            | First month $15                                      |
   | Code                     | `FIRSTMONTH`                                         |
   | Type                     | Amount                                               |
   | Currency Options         | USD, amount **5.00**, set as **Default**             |
   | Subscription Cycle Limit | **1** (empty would take $5 off every month for good) |
   | Per-Customer Usage Limit | 1                                                    |
   | Customer Eligibility     | First-time customers                                 |
   | Apply to specific items  | Only **Pro (1 month)**                               |
   | Preserve on Plan Change  | Off                                                  |
   | Usage limit, dates       | Empty, unless the offer really ends                  |

2. Check it (reads only): `bun --env-file=.env.dodo.live.local scripts/billing/check-dodo-catalog.ts` must say `Code FIRSTMONTH: first month $15`.
3. Set `FIRST_MONTH.on` to `true` and deploy. Its line in the Terms comes with it. Off again is the same line.

To change the price, change `priceUsd` and the code's amount together: the amount is the monthly price less `priceUsd`.

## How it stays honest

| Rule                       | Where                                                                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Once per account           | `firstMonthOpen` (`src/features/billing/lib/first-month.ts`): on Free, never billed, and its email never billed before. Dodo checks first-time and 1 use too |
| Charges what the page says | The page sends `firstMonth: true`; the checkout opens with the code or is refused (409 `offer_unavailable`), and the page goes back to $20                   |
| No other way in            | `lookupPromo` refuses the code from a `?code=` link                                                                                                          |
| Price after it, always     | "$15 for the first month, then $20 every month until you cancel" under the button, in the board's panel and the app's upgrade window                         |
