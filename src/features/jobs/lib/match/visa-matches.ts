import NAMES from "@/data/employers/visa-registers.json";

// Matching by name alone is unsafe ("Kraken Technologies" is Octopus Energy's).

export type RegisterNames = { uk?: readonly string[]; us?: readonly string[] };

export const VISA_REGISTER_NAMES: Readonly<Record<string, RegisterNames>> = NAMES;
