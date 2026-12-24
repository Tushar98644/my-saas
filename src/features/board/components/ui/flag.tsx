import { useLayoutEffect } from "react";
import { FLAGS_URL } from "../map/map-files";

// A browser draws <use> from this page or site only, so the CDN's file is put into the page.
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

export const FlagMark = ({ code, className }: { code: string; className?: string }) => (
  <svg className={className} viewBox="0 0 512 512" width="18" height="18" aria-hidden>
    <use href={`#flag-${code.toLowerCase()}`} />
  </svg>
);

export function Flag(props: { code: string; className?: string }) {
  useLayoutEffect(() => bring(FLAGS_URL), []);
  return <FlagMark {...props} />;
}
