import g from "./pages.module.css";

// A page's pen drawing, at the top right of its title (public/board, made by scripts/drawings). Decoration: it says
// nothing the page doesn't, and phones leave it out.
export function Drawing({
  name,
  width,
  height,
  className = g.drawing,
}: {
  name:
    | "companies"
    | "company"
    | "salaries"
    | "tools"
    | "map"
    | "jobs-left"
    | "jobs-right"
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
      src={`/board/${name}.webp`}
      width={width}
      height={height}
      alt=""
      decoding="async"
    />
  );
}
