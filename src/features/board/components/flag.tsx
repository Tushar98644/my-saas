import { FLAGS_URL } from "./map-files";

// A country's round flag, by its ISO code.
export function Flag({ code, className }: { code: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 512 512" width="18" height="18" aria-hidden>
      <use href={`${FLAGS_URL}#${code.toLowerCase()}`} />
    </svg>
  );
}
