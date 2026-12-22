import { defineTheme } from "../theme";

export const classic = defineTheme({
  styles: {
    sectionTitle: { textAlign: "center" },
    entry: { marginTop: 9 },
    role: { marginTop: 3 },
    bullet: { marginTop: 0 },
    bulletGlyph: { width: 30, paddingLeft: 12 },
  },
});
