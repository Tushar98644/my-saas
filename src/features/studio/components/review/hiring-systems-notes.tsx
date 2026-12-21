import { HiringNoteRow } from "@/features/studio/components/hiring-notes";
import { fileReadingNotes } from "@/features/jobs/lib/ats/systems";

export function HiringSystemsNotes() {
  return (
    <ul className="mt-1 divide-y divide-border">
      {fileReadingNotes().map(({ system, note }) => (
        <HiringNoteRow key={system.id} note={note} title={system.name} />
      ))}
    </ul>
  );
}
