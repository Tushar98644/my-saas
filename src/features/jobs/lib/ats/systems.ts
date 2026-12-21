import SYSTEMS from "@/data/ats/systems.json";
import type { HiringNote, HiringSystem, HiringSystemId } from "./types";

export const HIRING_SYSTEMS = SYSTEMS as Readonly<Record<HiringSystemId, HiringSystem>>;

const FILE_NOTE_SYSTEMS: readonly HiringSystemId[] = [
  "workday",
  "greenhouse",
  "successfactors",
  "taleo",
  "workable",
];

export type SystemNote = { system: HiringSystem; note: HiringNote };

export function fileReadingNotes(): SystemNote[] {
  return FILE_NOTE_SYSTEMS.flatMap((id) => {
    const system = HIRING_SYSTEMS[id];
    const note = system.notes.find((entry) => entry.topic === "file");
    return note ? [{ system, note }] : [];
  });
}
