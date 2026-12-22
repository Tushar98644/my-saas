import { showPageLoader } from "@/lib/page-loader";
import { holdEarlyErrors } from "@/lib/observability/browser";

// Sentry weighs more than any page here: it comes with the first error, which is kept for it.
holdEarlyErrors();
showPageLoader();
