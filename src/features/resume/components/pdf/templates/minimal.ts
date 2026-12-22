import { PDF_FONT } from "@/features/resume/lib/pdf/fonts";
import { INK, defineTheme } from "../theme";

// After RenderCV's "engineeringresumes" theme (MIT).

export const minimal = defineTheme({
  contactSeparator: "  |  ",
  rows: {
    job: [{ lead: ["title", "org", "detail"], side: "dates" }],
    school: [{ lead: ["org", "title", "detail"], side: "dates" }],
    item: [{ lead: ["title", "org", "tech", "detail"], side: "dates" }],
  },
  companyRow: { lead: ["org", "detail"] },
  separators: { org: ", ", title: ", ", detail: " – ", tech: " – " },
  headingRule: "below",
  bulletOffset: -2.2,
  accentSlots: ["sectionTitle", "sectionTitleRule"],
  styles: {
    page: {
      paddingTop: 50.4,
      paddingBottom: 50.4,
      paddingHorizontal: 50.4,
      fontFamily: PDF_FONT.charis,
      fontSize: 10,
      lineHeight: 1.3,
    },
    name: { fontSize: 25, fontWeight: "normal", lineHeight: 1.2 },
    headline: { marginTop: 2, fontSize: 11 },
    contact: { marginTop: 10 },
    section: { marginTop: 13 },
    sectionTitle: { fontSize: 12, lineHeight: 1.2 },
    sectionTitleRule: {
      borderBottomWidth: 0.5,
      borderBottomColor: INK,
      marginTop: 1,
      marginBottom: 7,
    },
    paragraph: { marginTop: 2.3 },
    entry: { marginTop: 11 },
    role: { marginTop: 5 },
    row2First: { fontWeight: "bold" },
    entryNote: { marginTop: 2 },
    bullet: { marginTop: 2.3 },
    bulletGlyph: { width: 11, fontSize: 13, lineHeight: 1 },
    bulletMark: { marginTop: 4.8, color: INK },
    skillLine: { marginTop: 2.3 },
  },
});
