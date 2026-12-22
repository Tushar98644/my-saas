// Can Workable's own file of every customer's jobs be read whole from here? It asks once and saves nothing. Workable
// allows one request an hour (docs/job-sources.md, "Workable's own file").
//   bun scripts/sources/check-workable-file.ts
const started = Date.now();
const seconds = () => Math.round((Date.now() - started) / 1_000);
let megabytes = 0;
let rows = 0;
let newest = "";
let tail = "";
let outcome = "cut off";
try {
  const answer = await fetch("https://www.workable.com/boards/workable.xml", {
    headers: { "User-Agent": "OttoResumeBot/1.0", "Accept-Encoding": "gzip" },
    signal: AbortSignal.timeout(20 * 60_000),
  });
  console.log(`status ${answer.status}, first byte after ${seconds()} s`);
  const text = new TextDecoder();
  for await (const chunk of answer.body!) {
    megabytes += chunk.length / 1e6;
    const parts = (tail + text.decode(chunk, { stream: true })).split("</job>");
    tail = parts.pop()!;
    rows += parts.length;
    newest = parts.at(-1)?.match(/<date>\s*<!\[CDATA\[([^\]]*)/)?.[1] ?? newest;
  }
  if (tail.trimEnd().endsWith("</source>")) outcome = "whole";
} catch (error) {
  outcome = `cut off: ${error instanceof Error ? error.message : String(error)}`;
}
console.log(
  `${outcome} after ${seconds()} s: ${Math.round(megabytes)} MB unpacked, ${rows} rows, last one of ${newest}`,
);
if (outcome !== "whole") process.exitCode = 1;

export {};
