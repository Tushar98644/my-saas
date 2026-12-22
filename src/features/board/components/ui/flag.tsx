import { useLayoutEffect } from "react";
import { FLAGS_URL } from "../map/map-files";

// A browser draws a symbol (<use>) from this page or this site only, so the flags' file, which the CDN keeps, is read
// once and put into the page.
const brought = new Set<string>();
function bring(url: string): void {
  if (brought.has(url)) return;
  brought.add(url);
  void fetch(url)
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error(url))))
    .then((flags) => {
      const box = document.createElement("div");
      box.hidden = true;
      box.innerHTML = flags.replaceAll(' id="', ' id="flag-');
      document.documentElement.append(box);
    })
    .catch(() => brought.delete(url));
}

// A country's round flag, by its ISO code, drawn from what the page holds.
export const FlagMark = ({ code, className }: { code: string; className?: string }) => (
  <svg className={className} viewBox="0 0 512 512" width="18" height="18" aria-hidden>
    <use href={`#flag-${code.toLowerCase()}`} />
  </svg>
);

// The same on a page that works in the browser: the file of all of them comes with the first one shown.
export function Flag(props: { code: string; className?: string }) {
  useLayoutEffect(() => bring(FLAGS_URL), []);
  return <FlagMark {...props} />;
}
