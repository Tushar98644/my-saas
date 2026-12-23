import { afterEach, beforeEach, expect, it, vi } from "vitest";

type Script = { src: string; onload: () => void; onerror: () => void };
let scripts: Script[] = [];
const turnstile = { render: vi.fn(() => "widget"), remove: vi.fn() };
const [onToken, onFailed] = [vi.fn(), vi.fn()];
const box = (clientWidth = 400) => ({ clientWidth }) as HTMLElement;
const settle = () => new Promise((resolve) => setTimeout(resolve));

// A fresh copy each time: the script is loaded once for a page's life.
async function draw(width?: number) {
  const { drawCheck } = await import("./turnstile");
  return () => drawCheck(box(width), { siteKey: "site", action: "check" }, onToken, onFailed);
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  scripts = [];
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", {
    documentElement: { lang: "pt-BR" },
    createElement: () => ({}),
    head: { append: (script: Script) => scripts.push(script) },
  });
});
afterEach(() => vi.unstubAllGlobals());

const arrive = async () => {
  vi.stubGlobal("window", { turnstile });
  scripts[0]!.onload();
  await settle();
};

it("loads Cloudflare's script with the first check only, and names the tool to it", async () => {
  const show = await draw();
  const close = show();
  await arrive();
  expect(scripts.map(({ src }) => src)).toEqual([
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
  ]);
  const options = { sitekey: "site", action: "check", language: "pt-br", size: "flexible" };
  expect(turnstile.render).toHaveBeenCalledWith(box(), expect.objectContaining(options));
  close();
  expect(turnstile.remove).toHaveBeenCalledWith("widget");
  show();
  await settle();
  expect(scripts).toHaveLength(1);
  expect(turnstile.render).toHaveBeenCalledTimes(2);
});

it("fits a narrow phone", async () => {
  (await draw(280))();
  await arrive();
  expect(turnstile.render).toHaveBeenCalledWith(
    box(280),
    expect.objectContaining({ size: "compact" }),
  );
});

it.each(["onerror", "onload"] as const)(
  "says so when an ad blocker stops the script (%s without it), and tries again next time",
  async (event) => {
    const show = await draw();
    show();
    scripts[0]![event]();
    await settle();
    expect(onFailed).toHaveBeenCalledOnce();
    show();
    expect(scripts).toHaveLength(2);
  },
);

it("draws nothing once the check was closed", async () => {
  (await draw())()();
  await arrive();
  expect(turnstile.render).not.toHaveBeenCalled();
});
