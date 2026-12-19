import { z } from "zod";

// Yes on the dashboard card or the account switch, the switch turned off, or the card closed.
export const EmailUpdatesSchema = z.union([
  z.strictObject({ optIn: z.literal(true), source: z.enum(["card", "account"]) }),
  z.strictObject({ optIn: z.literal(false) }),
  z.strictObject({ closePrompt: z.literal(true) }),
]);
