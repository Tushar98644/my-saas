/** @jsxImportSource @/lean */
import { ART_HEIGHT, ART_WIDTH, artEdge, type ToolFrame } from "@/components/site/tool-art";
import type { Child, Html } from "./jsx-runtime";

export function ToolHead({
  back,
  art,
  title,
  lead,
  free,
  facts,
}: Pick<ToolFrame, "back" | "art"> & {
  title: Child;
  lead: Child;
  free: string;
  facts?: Child;
}): Html {
  return (
    <header class="h">
      <div>
        <a class="ht" data-tool-back href={back.href}>
          {back.label}
        </a>
        <h1>{title}</h1>
        <p>{lead}</p>
        <p class="ff">
          <b>{free}</b> {facts}
        </p>
      </div>
      <img
        class="hi"
        style={`translate:${artEdge(art)}`}
        src={art}
        width={ART_WIDTH}
        height={ART_HEIGHT}
        alt=""
      />
    </header>
  );
}

export function ToolClosing({
  otto,
  alt,
  title,
  note,
  children,
}: {
  otto: string | undefined;
  alt: string;
  title: string;
  note: Child;
  children?: Child;
}): Html {
  return (
    <section class="cs">
      <h2>{title}</h2>
      <p>{note}</p>
      {children}
      <img src={otto ?? ""} alt={alt} width="144" height="144" loading="lazy" />
    </section>
  );
}

export function MoreTools({ frame }: { frame: ToolFrame }): Html {
  return (
    <section class="mt" data-paint={frame.paint}>
      <div>
        <h2>{frame.title}</h2>
        <a href={frame.back.href}>{frame.all}</a>
      </div>
      <ul role="list">
        {frame.more.map((tool) => (
          <li>
            <a href={tool.href}>
              <img
                src={tool.art}
                width={ART_WIDTH}
                height={ART_HEIGHT}
                loading="lazy"
                decoding="async"
                alt=""
              />
              <b>{tool.name}</b>
              <span>{tool.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
