import { ACCENT_COLORS } from "@/features/resume/lib/pdf/design";
import { PDF_FONT } from "@/features/resume/lib/pdf/fonts";
import { tint } from "../design";
import { defineTheme } from "../theme";

// After moderncv's "banking" style (LPPL), in Palatino (TeX Gyre Pagella).

const ACCENT = ACCENT_COLORS.navy;
const GRAY = "#727272";

export const executive = defineTheme({
  contactLines: [["location"], ["phone", "email", "links"]],
  bullet: { glyph: "○", shape: "circle" },
  separators: { org: ", ", detail: ", ", tech: ", ", title: ", " },
  headingRule: "below",
  headlineInline: true,
  accentSlots: ["name", "sectionTitle", ["sectionTitleRule", 0.55], "bulletGlyph", "bulletMark"],
  styles: {
    page: {
      paddingTop: 54,
      paddingBottom: 50,
      paddingHorizontal: 64,
      fontFamily: PDF_FONT.pagella,
      lineHeight: 1.24,
    },
    name: {
      fontSize: 22,
      lineHeight: 1.15,
      color: ACCENT,
    },
    headlineInline: { fontWeight: "normal", color: "#878787" },
    headline: { fontSize: 13, color: "#878787" },
    contact: { marginTop: 2, color: GRAY },
    contactNext: { color: GRAY },
    link: { color: GRAY },
    webLink: { color: GRAY },
    section: { marginTop: 13 },
    sectionTitle: { fontSize: 14.4, color: ACCENT, lineHeight: 1.1 },
    sectionTitleRule: {
      borderBottomWidth: 0.4,
      borderBottomColor: tint(ACCENT, 0.55),
      marginBottom: 5,
    },
    entry: { marginTop: 7 },
    row1Side: { fontWeight: "bold" },
    row2Text: { fontStyle: "italic" },
    row2Side: { fontStyle: "italic" },
    entryNote: { fontSize: 10 },
    bullet: { marginTop: 1.5 },
    bulletGlyph: { width: 13, fontSize: 8, lineHeight: 13.02 / 8, color: ACCENT },
    bulletMark: { width: 4, height: 4, marginTop: 5.5, marginLeft: 1, color: ACCENT },
    bulletText: { fontSize: 10.5 },
    skillLine: { marginTop: 2 },
  },
});
