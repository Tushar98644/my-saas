export const AUTH_DEADLINE_MS = 8_000;

export function fetchWithDeadline(ms = AUTH_DEADLINE_MS): typeof fetch {
  const deadline = AbortSignal.timeout(ms);
  return (input, init) =>
    fetch(input, {
      ...init,
      signal: init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline,
    });
}
