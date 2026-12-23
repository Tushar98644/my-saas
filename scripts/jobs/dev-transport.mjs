// Dev only: Bun can't pin the address, so this re-resolves the host; never use it in production.

export async function sendPinned({ url, headers, signal, body }) {
  const method = body === undefined ? "GET" : "POST";
  // Bun can wait past the signal for a connection that never opens: 133 s for a 90 s limit (2026-12-22).
  const aborted = new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  const res = await Promise.race([
    fetch(url, { method, headers, body, signal, redirect: "manual" }),
    aborted,
  ]);
  const reader = res.body?.getReader();
  return {
    status: res.status,
    header: (name) => res.headers.get(name),
    body: {
      async *[Symbol.asyncIterator]() {
        if (!reader) return;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) return;
          yield value;
        }
      },
    },
    discard: () => void reader?.cancel().catch(() => undefined),
  };
}
