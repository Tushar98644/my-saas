/** @jsxImportSource @/lean */
// The shared frame of a tool's lean page (ToolHero and MoreTools in (marketing)/_components/section.tsx): the way
// back to Tools, its pen picture, and three more tools at the end.
import { ART_HEIGHT, ART_WIDTH, type ToolFrame } from "@/components/site-v2/tool-art";
import type { Html } from "./jsx-runtime";

export function ToolBack({ back }: { back: ToolFrame["back"] }): Html {
  return (
    <a class="ht" data-tool-back href={back.href}>
      {back.label}
    </a>
  );
}

export function ToolArt({ art }: { art: string }): Html {
  return <img class="hi" src={art} width={ART_WIDTH} height={ART_HEIGHT} alt="" />;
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
