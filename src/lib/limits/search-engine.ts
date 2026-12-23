import { clientIp } from "@/lib/http";

const NAMED = /Googlebot|Google-InspectionTool|bingbot/;
// The only names Google and Microsoft give their search crawlers' addresses. Never googleusercontent.com or
// google.com: anybody can send visits from those.
const HOSTS = /\.(?:googlebot\.com|search\.msn\.com)$/;
const ANSWER_MS = 500;
const MAX_KEPT = 5_000;
const NO_NAME: ReadonlySet<string> = new Set(["ENOTFOUND", "ENODATA"]);

const checked = new Map<string, Promise<boolean>>();

export const saysSearchEngine = (req: Request): boolean =>
  NAMED.test(req.headers.get("user-agent") ?? "");

// Whether the address really is a search engine's, the way both companies say to check it: the address's name is theirs,
// and that name leads back to the address. Asked once for each address.
export function isSearchEngine(req: Request): Promise<boolean> {
  const address = clientIp(req);
  const known = checked.get(address);
  if (known) return known;
  if (checked.size >= MAX_KEPT) checked.clear();
  const answer = check(address).catch((error: { code?: string }) => {
    // No such name is an answer; no answer in time isn't one, and is asked for again.
    if (!NO_NAME.has(error.code ?? "")) checked.delete(address);
    return false;
  });
  checked.set(address, answer);
  return answer;
}

async function check(address: string): Promise<boolean> {
  const { Resolver } = await import("node:dns/promises");
  const dns = new Resolver({ timeout: ANSWER_MS, tries: 1 });
  const name = (await dns.reverse(address)).find((host) => HOSTS.test(host));
  if (!name) return false;
  const back = address.includes(":") ? dns.resolve6(name) : dns.resolve4(name);
  return (await back).includes(address);
}
