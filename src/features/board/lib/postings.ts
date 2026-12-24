import { readDocs } from "@/features/jobs/lib/store/packs";
import { queryWords } from "@/features/jobs/lib/read/records";
import type { BoardData } from "./data";

export async function docsWith(data: BoardData, word: string): Promise<number> {
  const lists = await data.postings(word);
  return lists.length === 1
    ? readDocs(lists[0]!).length
    : new Set(lists.flatMap((list) => readDocs(list))).size;
}

function mark(marks: Uint8Array, list: Uint8Array, turn: number): void {
  let doc = -1;
  for (let i = 0; i < list.length;) {
    let step = 0;
    for (let shift = 0; ; shift += 7) {
      const byte = list[i++]!;
      step |= (byte & 127) << shift;
      if (byte < 128) break;
    }
    doc += step + 1;
    if (marks[doc] === turn - 1) marks[doc] = turn;
  }
}

export async function qRowsFor(data: BoardData, q: string): Promise<Uint8Array | null> {
  const words = queryWords(q);
  if (words.length === 0) return null;
  // Each word is a file of its own to a cold server, so they are read side by side.
  const [rowOfDoc, ...lists] = await Promise.all([
    data.docRows(),
    ...words.map((word) => data.postings(word)),
  ]);
  const marks = new Uint8Array(rowOfDoc.length);
  lists.forEach((of, at) => of.forEach((list) => mark(marks, list, at + 1)));
  const mask = new Uint8Array(data.scan.n);
  for (let doc = 0; doc < marks.length; doc++)
    if (marks[doc] === words.length && rowOfDoc[doc]! >= 0) mask[rowOfDoc[doc]!] = 1;
  return mask;
}
