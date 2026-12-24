import { onTestFinished, vi } from "vitest";

function spentSince(started: NodeJS.CpuUsage): number {
  const { user, system } = process.threadCpuUsage(started);
  return (user + system) / 1_000;
}

// CPU time, in ms: unlike wall-clock time, a busy machine can't stretch it.
export function cpuMs(run: () => unknown): number {
  const started = process.threadCpuUsage();
  run();
  return spentSince(started);
}

export async function cpuMsAsync(run: () => Promise<unknown>): Promise<number> {
  const started = process.threadCpuUsage();
  await run();
  return spentSince(started);
}

export function freezeClock(): void {
  vi.useFakeTimers({ toFake: ["Date"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
}
