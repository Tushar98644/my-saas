import "server-only";
import { formatFor } from "@/i18n/intl";
import EN_OTTO from "@/data/texts/en/otto.json";
import { planFullCopy } from "./plan-limits-copy";

export const planFullText = planFullCopy(EN_OTTO.full, formatFor("en"));
