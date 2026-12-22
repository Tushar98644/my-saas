import { PDF_FONT } from "@/features/resume/lib/pdf/fonts";
import { INK, defineTheme } from "../theme";

// After Jake Gutierrez's LaTeX resume template (MIT, credited in docs/third-party-notices.md).

const INDENT = 10.8;
const INSET = 5.4;

export const developer = defineTheme({
  contactLines: [["location", "phone", "email", "links"]],
  contactSeparator: " | ",
  rows: {
    job: [
      { lead: ["title"], side: "dates" },
      { lead: ["org"], side: "detail" },
    ],
    school: [
      { lead: ["org"], side: "detail" },
      { lead: ["title"], side: "dates" },
    ],
    item: [{ lead: ["title", "tech", "org", "detail"], side: "dates" }],
  },
  companyRow: undefined,
  separators: { tech: " | ", org: ", ", detail: " | ", title: ", " },
  headingRule: "below",
  bulletOffset: 2.4,
  styles: {
    page: {
      paddingHorizontal: 36,
      fontFamily: PDF_FONT.cmu,
    },
    name: { fontSize: 24.88, lineHeight: 1.15 },
    headline: { fontSize: 11 },
    contact: { marginTop: 1, fontSize: 10 },
    contactNext: { fontSize: 10 },
    link: { textDecoration: "underline" },
    webLink: { textDecoration: "underline" },
    section: { marginTop: 9 },
    sectionTitle: {
      fontSize: 12,
      fontWeight: "normal",
      fontFeatureSettings: ["smcp"],
      lineHeight: 1.1,
      marginBottom: 0,
    },
    sectionTitleRule: {
      borderBottomWidth: 0.4,
      borderBottomColor: INK,
      marginTop: 1,
      marginBottom: 4,
    },
    paragraph: { marginTop: 2, paddingLeft: INDENT, paddingRight: INSET, fontSize: 10 },
    entry: { marginTop: 5 },
    role: { marginTop: 2 },
    row1: { paddingLeft: INDENT, paddingRight: INSET },
    row1Text: { fontSize: 11 },
    row1Rest: { fontSize: 10, fontStyle: "italic" },
    row1Side: { fontSize: 11 },
    row2: { paddingLeft: INDENT, paddingRight: INSET },
    row2Text: { fontSize: 10, fontStyle: "italic" },
    row2Side: { fontSize: 10, fontStyle: "italic" },
    entryNote: { paddingLeft: INDENT, fontSize: 10 },
    bullet: { marginTop: 1.2, paddingLeft: INDENT + 14, paddingRight: INSET },
    bulletGlyph: { width: 11, fontSize: 7, lineHeight: 12 / 7, textAlign: "center" },
    bulletMark: { width: 2.6, height: 2.6, marginTop: 4.6, color: INK },
    bulletText: { fontSize: 10, lineHeight: 1.2 },
    skillLine: { marginTop: 0.5, paddingLeft: INDENT, paddingRight: INSET, fontSize: 10 },
  },
});
