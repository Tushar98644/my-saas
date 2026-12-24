import { z } from "zod";

export const EmailUpdatesSchema = z.union([
  z.strictObject({ optIn: z.literal(true), source: z.enum(["card", "account"]) }),
  z.strictObject({ optIn: z.literal(false) }),
  z.strictObject({ closePrompt: z.literal(true) }),
]);
