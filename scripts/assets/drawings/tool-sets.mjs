// Puts the tools' small drawings (public/board/tools) side by side in one picture per page that
// lists many of them, so the page asks for one file and not one a drawing. Run after redrawing or adding one:
//   node scripts/assets/drawings/tool-sets.mjs
// It also writes src/features/board/components/tools/tool-sets.ts, where each drawing stands.
import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const FROM = "public/board/tools";
// Shown at most 62 px wide, so sharp on a 2x screen.
const WIDTH = 130;
const HEIGHT = 150;

const all = (await readdir(FROM))
  .filter((file) => file.endsWith(".avif"))
  .map((file) => path.basename(file, ".avif"))
  .sort();
const sets = {
  // Pricing and the Get Pro sheet.
  pro: [
    "who-is-hiring",
    "job-match",
    "resume-builder",
    "interview-emails",
    "extension",
    "application-tracker",
    "resume-templates",
  ],
  // The Tools page, which lists them all.
  all,
};

for (const [name, arts] of Object.entries(sets)) {
  const cells = await Promise.all(
    arts.map(async (art, i) => ({
      input: await sharp(path.join(FROM, `${art}.avif`))
        .resize(WIDTH, HEIGHT, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer(),
      left: i * WIDTH,
      top: 0,
    })),
  );
  const { size } = await sharp({
    create: {
      width: WIDTH * arts.length,
      height: HEIGHT,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(cells)
    .avif({ quality: 38, effort: 7, chromaSubsampling: "4:4:4" })
    .toFile(`public/board/tool-set-${name}.avif`);
  console.log(`${name}: ${arts.length} drawings, ${Math.round(size / 1024)} KB`);
}

await writeFile(
  "src/features/board/components/tools/tool-sets.ts",
  `// Written by scripts/assets/drawings/tool-sets.mjs: the drawings in each public/board/tool-set-<name>.avif, left to right.
export const TOOL_SETS = ${JSON.stringify(sets, null, 2)} as const;

export type ToolArt = (typeof TOOL_SETS)["all"][number];
`,
);
