import { picture } from "@/lib/assets/pictures";

export function Drawing({
  name,
  width,
  height,
  className = "mr-3 block h-auto w-53.75 max-[861px]:hidden",
}: {
  name:
    | "companies"
    | "company"
    | "salaries"
    | "tools"
    | "map-small"
    | "jobs-sides"
    | "front-door"
    | "pricing";
  width: number;
  height: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already the right size and format
    <img
      className={className}
      src={picture(`/board/${name}.avif`)}
      width={width}
      height={height}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}
