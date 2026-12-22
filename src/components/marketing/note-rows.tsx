import type { ReactNode } from "react";
import { Notes } from "./feature-page";

export type Note = { title: string; text: ReactNode };

// Notes in the page's two halves, each pair on one line. The list's own box is gone, so its rows are the grid's.
export function NoteColumns({ notes }: { notes: readonly Note[] }) {
  return (
    <div className="grid gap-x-12 lg:grid-cols-2 [&_li]:first:border-t lg:[&_li]:nth-2:border-t [&>ul]:contents">
      <Notes notes={notes} />
    </div>
  );
}
