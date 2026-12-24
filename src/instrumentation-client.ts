import { holdEarlyErrors } from "@/lib/observability/browser";
import { watchKeys } from "@/lib/watch-keys";

// Sentry weighs more than any page here: it comes with the first error, which is kept for it.
holdEarlyErrors();
watchKeys();
