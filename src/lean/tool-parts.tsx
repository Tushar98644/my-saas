/** @jsxImportSource @/lean */
// The shared frame of a tool's lean page (ToolHero, ToolClosing and MoreTools in components/marketing/section.tsx): its
// title block, Otto's one line at the end, and three more tools.
import { ART_HEIGHT, ART_WIDTH, artEdge, type ToolFrame } from "@/components/site/tool-art";
import type { Child, Html } from "./jsx-runtime";

function ToolBack({ back }: { back: ToolFrame["back"] }): Html {
  return (
    <a class="ht" data-tool-back href={back.href}>
      {back.label}
    </a>
  );
}

function ToolArt({ art }: { art: string }): Html {
  return (
    <img
      class="hi"
      style={`translate:${artEdge(art)}`}
      src={art}
      width={ART_WIDTH}
      height={ART_HEIGHT}
      alt=""
    />
  );
}

// A tool's title block: the way back, the title, one line on what you get, one quiet line of facts (what it costs, where
// your text goes), then the page's own button if it has one.
export function ToolHead({
  back,
  art,
  title,
  lead,
  free,
  facts,
  children,
}: Pick<ToolFrame, "back" | "art"> & {
  title: Child;
  lead: Child;
  free: string;
  facts?: Child;
  children?: Child;
}): Html {
  return (
    <header class="h">
      <div>
        <ToolBack back={back} />
        <h1>{title}</h1>
        <p>{lead}</p>
        <p class="ff">
          <b>{free}</b> {facts}
        </p>
        {children}
      </div>
      <ToolArt art={art} />
    </header>
  );
}

// Otto's one line at the end of a tool's page, with its button.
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
      <img src={otto ?? ""} alt={alt} width="144" height="144" loading="lazy" />
      <div>
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
      {children}
    </section>
  );
}

export function MoreTools({ frame }: { frame: ToolFrame }): Html {
  return (
    <section class="mt">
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
