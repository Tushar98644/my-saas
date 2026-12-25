import { clientIp } from "@/lib/http";

const NAMED = /Googlebot|Google-InspectionTool|bingbot|Applebot/;
// Never googleusercontent.com or google.com: anybody can send visits from those.
const HOSTS = /\.(?:googlebot\.com|search\.msn\.com|applebot\.apple\.com)$/;
const ANSWER_MS = 1_000;
const MAX_KEPT = 5_000;
const NO_NAME: ReadonlySet<string> = new Set(["ENOTFOUND", "ENODATA"]);

const checked = new Map<string, Promise<boolean>>();

export const saysSearchEngine = (req: Request): boolean =>
  NAMED.test(req.headers.get("user-agent") ?? "");

// The address's name must be theirs, and that name must lead back to the address.
export function isSearchEngine(req: Request): Promise<boolean> {
  const address = clientIp(req);
  const known = checked.get(address);
  if (known) return known;
  if (checked.size >= MAX_KEPT) checked.clear();
  const answer = check(address).catch((error: { code?: string }) => {
    if (!NO_NAME.has(error.code ?? "")) checked.delete(address);
    return false;
  });
  checked.set(address, answer);
  return answer;
}

async function check(address: string): Promise<boolean> {
  const { Resolver } = await import("node:dns/promises");
  const dns = new Resolver({ timeout: ANSWER_MS, tries: 2 });
  const name = (await dns.reverse(address)).find((host) => HOSTS.test(host));
  if (!name) return false;
  const back = address.includes(":") ? dns.resolve6(name) : dns.resolve4(name);
  return (await back).includes(address);
}
