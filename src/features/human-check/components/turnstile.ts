import type { HumanCheck } from "@/lib/api/types";

type Turnstile = {
  render: (box: HTMLElement, options: Record<string, unknown>) => string | undefined;
  remove: (widget: string) => void;
};

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const NARROWEST_WIDE_WIDGET = 300;

let loading: Promise<Turnstile> | null = null;

// Loaded with the first check. One that was stopped, by an ad blocker as a rule, is asked for again the next time.
function loadTurnstile(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((ready, stopped) => {
    const stop = () => {
      loading = null;
      stopped(new Error("Turnstile didn't load"));
    };
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => {
      const { turnstile } = window as { turnstile?: Turnstile };
      if (turnstile) ready(turnstile);
      else stop();
    };
    script.onerror = stop;
    document.head.append(script);
  });
  return loading;
}

// Draws the widget in the box and hands over its token, or says that it can't. The answer takes it away again.
export function drawCheck(
  box: HTMLElement,
  { siteKey, action }: Pick<HumanCheck, "siteKey" | "action">,
  onToken: (token: string) => void,
  onFailed: () => void,
): () => void {
  let gone = false;
  let remove = () => {};
  loadTurnstile()
    .then((turnstile) => {
      if (gone) return;
      const widget = turnstile.render(box, {
        sitekey: siteKey,
        action,
        theme: "light",
        size: box.clientWidth < NARROWEST_WIDE_WIDGET ? "compact" : "flexible",
        language: document.documentElement.lang.toLowerCase() || "auto",
        "response-field": false,
        callback: onToken,
        "error-callback": onFailed,
        "unsupported-callback": onFailed,
      });
      if (widget) remove = () => turnstile.remove(widget);
    })
    .catch(onFailed);
  return () => {
    gone = true;
    remove();
  };
}
