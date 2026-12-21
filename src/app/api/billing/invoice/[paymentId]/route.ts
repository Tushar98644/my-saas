import { accountRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE } from "@/lib/api/respond";
import { BillingError } from "@/features/billing/lib";
import { invoiceFor } from "@/features/billing/lib/history";
import { readLimit } from "../../read-limit";
import { tooManyTries } from "../../shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ paymentId: string }> };

const NOT_FOUND = "We couldn't find that invoice.";

// Another account's payment gets the same 404 as a missing one, so ids can't be probed.
export const GET = accountRoute(
  {
    signIn: "Sign in to download your invoices.",
    name: "billing.invoice",
    failed: "Couldn't get that invoice. Please try again.",
    download: true,
    rescue: (error) =>
      error instanceof BillingError
        ? fail(
            "billing_unavailable",
            "We couldn't get that invoice right now. Please try again in a minute.",
            503,
            NO_STORE,
          )
        : null,
    limit: () => readLimit("invoice"),
    tooMany: tooManyTries,
  },
  async ({ user, billing, now }, _req: Request, { params }: Context) => {
    const { paymentId } = await params;
    const invoice = await invoiceFor(user, paymentId, now, billing);
    if (!invoice) return fail("not_found", NOT_FOUND, 404, NO_STORE);
    return new Response(invoice.pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${invoice.filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
);
