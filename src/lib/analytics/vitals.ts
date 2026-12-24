import { sendVitalsOnLeave } from "./client";

const SAMPLE_RATE = 0.2;

type Metric = { name: string; value: number };

let started = false;

export function startVitals(route: string, sample = Math.random()): void {
  if (started) return;
  started = true;
  if (sample >= SAMPLE_RATE) return;
  const metrics: Record<string, number> = {};
  const keep = ({ name, value }: Metric) => {
    metrics[name] = name === "CLS" ? Math.round(value * 1000) / 1000 : Math.round(value);
  };
  const load = () =>
    import("web-vitals")
      .then(({ onCLS, onINP, onLCP, onTTFB }) => {
        // Each change: a page left by a link is sent off before the library settles the values.
        const changes = { reportAllChanges: true };
        onLCP(keep, changes);
        onINP(keep, changes);
        onCLS(keep, changes);
        onTTFB(keep);
        sendVitalsOnLeave(route, metrics);
      })
      .catch(() => {});
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(load, { timeout: 4_000 });
  } else {
    window.setTimeout(load, 1_500);
  }
}
