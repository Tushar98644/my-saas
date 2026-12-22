import { Fragment, type CSSProperties, type ReactNode } from "react";
import {
  bulletMark,
  contactLines,
  entryRows,
  headingRuns,
  headlineLine,
  nameRuns,
  SECTION_KINDS,
  type PlannedRow,
  type Run,
} from "@/features/resume/components/pdf/layout";
import type { EntryKind, PdfStyle, TemplateTheme } from "@/features/resume/components/pdf/theme";
import { themeFor } from "@/features/resume/components/pdf/themes";
import {
  buildPdfModel,
  type PdfEntry,
  type PdfExtraSection,
  type PdfModel,
  type PdfSection,
} from "@/features/resume/lib/pdf/model";
import { templateOf } from "@/features/resume/lib/pdf/templates";
import type { Resume } from "@/features/resume/lib/schema";
import { points, webStyle } from "./web-style";
import { documentTitles } from "@/features/resume/lib/labels";

// `mini` draws the picture on a resume card: laid out as the PDF is, in plain tags without ids, links in
// the format's own look. Without it the resume is real text on a page, its links plain text.
type Look = {
  theme: TemplateTheme;
  mini: boolean;
  css: (style: PdfStyle | undefined, omit?: readonly string[]) => CSSProperties;
};
type Drawn = { look: Look };

const HEADING: CSSProperties = { fontFamily: "inherit", fontWeight: "inherit" };
const PAGE_SPACING = [
  "paddingTop",
  "paddingBottom",
  "paddingHorizontal",
  "paddingLeft",
  "paddingRight",
];
const ROW: CSSProperties = { display: "flex", flexWrap: "wrap", columnGap: points(12) };
const LEAD: CSSProperties = { flex: "1 1 16rem", minWidth: 0 };

function Piece({ text, style, link, look }: Drawn & Run) {
  const { link: mail, webLink } = look.theme.styles;
  const own = look.mini && link?.href ? (link.href.startsWith("mailto:") ? mail : webLink) : {};
  return <span style={look.css({ ...style, ...own })}>{text}</span>;
}

type LineProps = Drawn & {
  as: "h3" | "h4" | "h5" | "h6" | "p";
  id?: string;
  style: CSSProperties;
  runs: readonly Run[];
};

function Line({ as, id, style, runs, look }: LineProps) {
  const Tag = look.mini ? "p" : as;
  return (
    <Tag id={id} style={Tag === "p" ? style : { ...HEADING, ...style }}>
      {runs.map((run, index) =>
        run.style ? (
          <Piece key={index} {...run} look={look} />
        ) : (
          <Fragment key={index}>{run.text}</Fragment>
        ),
      )}
    </Tag>
  );
}

function Header({ model, look }: Drawn & { model: PdfModel }) {
  const { theme, css } = look;
  const { styles } = theme;
  const name = nameRuns(model, theme);
  const headline = headlineLine(model, theme);
  return (
    <header style={{ display: "flex", flexDirection: "column", ...css(styles.header) }}>
      {name.length > 0 ? (
        <Line as="h3" style={css(styles.name)} runs={name} look={look} />
      ) : look.mini ? null : (
        <h3 className="sr-only">{documentTitles(model.lang ?? "en").resume}</h3>
      )}
      {headline ? <p style={css(styles.headline)}>{headline}</p> : null}
      {contactLines(model, theme).map((items, line) => (
        <p key={line} style={css(line === 0 ? styles.contact : styles.contactNext)}>
          {items.map((item, index) => (
            <Fragment key={`${index}-${item.text}`}>
              {index > 0 ? <span aria-hidden>{theme.contactSeparator}</span> : null}
              <Piece text={item.text} link={item} look={look} />
            </Fragment>
          ))}
        </p>
      ))}
      {theme.headerRule ? <div aria-hidden style={css(styles.headerRule)} /> : null}
    </header>
  );
}

// On a page the dates drop under a long title; the card's picture keeps the PDF's one line.
function Row({ row, as, look }: Drawn & { row: PlannedRow; as: LineProps["as"] }) {
  const { lead, side, box, text } = row;
  const { css } = look;
  if (look.mini) {
    return (
      <div style={{ display: "flex", ...css(box) }}>
        <Line as="p" style={css(text)} runs={lead} look={look} />
        {side ? (
          <p style={css(side.style)}>
            <Piece text={side.text} link={side.link} look={look} />
          </p>
        ) : null}
      </div>
    );
  }
  const leadStyle = { ...css(text, ["flex", "paddingRight"]), ...LEAD };
  return (
    <div style={{ ...ROW, ...css(box, ["flexDirection", "justifyContent"]) }}>
      <Line as={as} style={leadStyle} runs={lead} look={look} />
      {side ? (
        <p style={css(side.style, ["textAlign"])} className="sm:text-right">
          {side.text}
        </p>
      ) : null}
    </div>
  );
}

function BulletList({ items, look }: Drawn & { items: { id: string; content: ReactNode }[] }) {
  const { theme, mini, css } = look;
  const { styles } = theme;
  if (items.length === 0) return null;
  const mark = bulletMark(theme);
  const color = typeof styles.bulletMark.color === "string" ? styles.bulletMark.color : undefined;
  const Text = mini ? "p" : "span";
  return (
    // role="list": Safari drops list semantics once list-style is none.
    <ul role="list">
      {items.map((item) => (
        <li key={item.id} style={{ display: "flex", ...css(styles.bullet) }}>
          <span aria-hidden style={{ flexShrink: 0, ...css(styles.bulletGlyph) }}>
            {mark.kind === "glyph" ? (
              mark.glyph
            ) : (
              <span
                style={{
                  display: "block",
                  ...css(styles.bulletMark),
                  ...(mark.shape === "square"
                    ? { backgroundColor: color }
                    : { border: `${mini ? 0.7 : 1}px solid ${color}`, borderRadius: "50%" }),
                }}
              />
            )}
          </span>
          <Text style={{ ...(mini ? {} : { minWidth: 0 }), ...css(styles.bulletText) }}>
            {item.content}
          </Text>
        </li>
      ))}
    </ul>
  );
}

const isLaterRole = ({ company }: PdfEntry) => company !== undefined && !company.first;

type EntriesProps = Drawn & { entries: readonly PdfEntry[]; kind: EntryKind };

function Entries({ entries, kind, look }: EntriesProps) {
  const { theme, css } = look;
  const { styles } = theme;
  return entries.map((entry, index) => {
    const later = isLaterRole(entry);
    return (
      <div key={entry.id} style={index === 0 ? {} : css(later ? styles.role : styles.entry)}>
        {entryRows(entry, kind, theme).map((row, at) => (
          <Row key={row.key} row={row} as={at > 0 ? "p" : later ? "h6" : "h5"} look={look} />
        ))}
        {entry.note ? <p style={css(styles.entryNote)}>{entry.note}</p> : null}
        <BulletList
          items={entry.bullets.map((bullet) => ({ id: bullet.id, content: bullet.text }))}
          look={look}
        />
      </div>
    );
  });
}

const spaced = (style: PdfStyle, index: number, { css }: Look) =>
  css(index > 0 ? style : { ...style, marginTop: 0 });

function SectionBody({ section, look }: Drawn & { section: PdfSection }): ReactNode {
  const { theme, css } = look;
  const { styles } = theme;
  switch (section.key) {
    case "summary":
      return section.paragraphs.map((paragraph, index) => (
        <p key={index} style={spaced(styles.paragraph, index, look)}>
          {paragraph}
        </p>
      ));
    case "skills": {
      const lines = section.lines.map((line) => ({
        id: line.id,
        content: (
          <>
            {line.label ? <span style={css(styles.skillLabel)}>{`${line.label}: `}</span> : null}
            <span style={css(styles.skillItems)}>{line.items}</span>
          </>
        ),
      }));
      if (theme.skills === "bullets") return <BulletList items={lines} look={look} />;
      return lines.map((line, index) => (
        <p key={line.id} style={spaced(styles.skillLine, index, look)}>
          {line.content}
        </p>
      ));
    }
    default:
      return <Entries entries={section.entries} kind={SECTION_KINDS[section.key]} look={look} />;
  }
}

function ExtraBody({ section, look }: Drawn & { section: PdfExtraSection }): ReactNode {
  if (section.list === null) return <Entries entries={section.entries} kind="item" look={look} />;
  return <p style={spaced(look.theme.styles.paragraph, 0, look)}>{section.list}</p>;
}

type SectionProps = Drawn & { id: string; title: string; children: ReactNode };

function Section({ id, title, look, children }: SectionProps) {
  const { theme, css } = look;
  const { styles, headingRule } = theme;
  const titleId = look.mini ? undefined : `section-${id}`;
  const runs = headingRuns(title, theme);
  const titled = (
    <Line as="h4" id={titleId} style={css(styles.sectionTitle)} runs={runs} look={look} />
  );
  const rule = <div aria-hidden style={css(styles.sectionTitleRule)} />;
  return (
    <section aria-labelledby={titleId} style={css(styles.section)}>
      {headingRule === "after" ? (
        <div style={{ display: "flex", ...css(styles.sectionTitleRow) }}>
          {titled}
          {rule}
        </div>
      ) : (
        <>
          {headingRule === "above" ? rule : null}
          {titled}
          {headingRule === "below" ? rule : null}
        </>
      )}
      {children}
    </section>
  );
}

const miniStyle: Look["css"] = (style, omit) => webStyle(style, omit, true);

type BodyProps = { model: PdfModel; theme: TemplateTheme; mini?: boolean };

export function ResumeBody({ model, theme, mini = false }: BodyProps) {
  const look: Look = { theme, mini, css: mini ? miniStyle : webStyle };
  return (
    <>
      <Header model={model} look={look} />
      {model.sections.map((section) => (
        <Section key={section.key} id={section.key} title={section.title} look={look}>
          <SectionBody section={section} look={look} />
        </Section>
      ))}
      {(model.extras ?? []).map((section) => (
        <Section
          key={`extra-${section.id}`}
          id={`extra-${section.id}`}
          title={section.title}
          look={look}
        >
          <ExtraBody section={section} look={look} />
        </Section>
      ))}
    </>
  );
}

// The resume under a page's own h1 and h2.
export function ResumeWeb({ resume }: { resume: Resume }) {
  const theme = themeFor(resume);
  return (
    <article
      data-format={templateOf(resume)}
      style={webStyle(theme.styles.page, PAGE_SPACING)}
      className="wrap-anywhere [--pt:1.45px] sm:[--pt:1.6px]"
    >
      <ResumeBody model={buildPdfModel(resume, { charset: "unicode" })} theme={theme} />
    </article>
  );
}
