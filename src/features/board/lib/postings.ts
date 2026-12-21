import { MAP_DOCS } from "@/features/jobs/lib/store/packs";
import { queryWords } from "@/features/jobs/lib/read/records";
import type { BoardData } from "./data";

// ---- q: the search postings' docs, as scan rows.

const docRows = new Map<string, Map<number, Int32Array>>();

async function rowsOfDocs(data: BoardData, docs: readonly number[]): Promise<Int32Array[]> {
  let chunks = docRows.get(data.version);
  if (!chunks) {
    docRows.clear();
    docRows.set(data.version, (chunks = new Map()));
  }
  const kept = chunks;
  const wanted = [...new Set(docs.map((doc) => Math.floor(doc / MAP_DOCS)))];
  await Promise.all(
    wanted
      .filter((chunk) => !kept.has(chunk))
      .map(async (chunk) => {
        const ids = await data.chunkIds(chunk);
        kept.set(
          chunk,
          Int32Array.from(ids, (id) => data.rowOf(id)),
        );
      }),
  );
  return wanted.map((chunk) => kept.get(chunk)!);
}

function intersect(a: number[], b: number[]): number[] {
  const out: number[] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i]! < b[j]!) i++;
    else if (a[i]! > b[j]!) j++;
    else {
      out.push(a[i]!);
      i++;
      j++;
    }
  }
  return out;
}

export async function qRowsFor(data: BoardData, q: string): Promise<Uint8Array | null> {
  const words = queryWords(q);
  if (words.length === 0) return null;
  // Each word is a file of its own to a cold server, so they are read side by side.
  const docs = (await Promise.all(words.map((word) => data.docsOf(word)))).reduce(intersect);
  const mask = new Uint8Array(data.scan.n);
  if (docs.length === 0) return mask;
  await rowsOfDocs(data, docs);
  const chunks = docRows.get(data.version)!;
  for (const doc of docs) {
    const row = chunks.get(Math.floor(doc / MAP_DOCS))?.[doc % MAP_DOCS];
    if (row !== undefined && row >= 0) mask[row] = 1;
  }
  return mask;
}
