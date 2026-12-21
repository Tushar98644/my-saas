import { FLAGS_URL, LOCAL_FLAGS_URL } from "../map/map-files";

// A country's round flag, by its ISO code. `local`: from the small file of the Free tools page's own.
export function Flag(props: { code: string; className?: string; local?: boolean }) {
  const { code, className, local } = props;
  return (
    <svg className={className} viewBox="0 0 512 512" width="18" height="18" aria-hidden>
      <use href={`${local ? LOCAL_FLAGS_URL : FLAGS_URL}#${code.toLowerCase()}`} />
    </svg>
  );
}
