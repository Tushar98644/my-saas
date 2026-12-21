import type { Localize } from "@/i18n/pages";
import type { RoleExample } from "@/content/examples";
import { examplePath } from "@/content/paths";
import { LinkCards } from "./guide-parts";

export function ExampleCards({
  examples,
  href = (path) => path,
  className,
}: {
  examples: readonly RoleExample[];
  href?: Localize;
  className?: string;
}) {
  return (
    <LinkCards
      className={className}
      cards={examples.map((example) => ({
        href: href(examplePath(example.slug)),
        title: example.role,
        text: example.card,
      }))}
    />
  );
}
