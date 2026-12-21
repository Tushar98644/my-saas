import { after } from "next/server";

export type Write = () => Promise<void>;

// Runs the writes once the answer is sent, one after another. Outside a request (tests, scripts) there is no after(),
// so they run before answering.
export async function afterResponse(writes: readonly Write[]): Promise<void> {
  if (writes.length === 0) return;
  const run = async () => {
    for (const write of writes) await write();
  };
  try {
    after(run);
  } catch {
    await run();
  }
}
