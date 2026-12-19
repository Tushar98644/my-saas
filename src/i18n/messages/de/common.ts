import type { Messages } from "..";
import type { Translation } from "../../types";

// Words shared by every page, in German.
export default {
  skipToContent: "Zum Inhalt springen",
  otto: "Otto, der Otter",
  video: { play: "Abspielen", pause: "Pause" },
  brand: {
    tagline: "Deine ganze Jobsuche, an einem Ort.",
    description:
      "Otto findet jeden Tag Jobs, die zu deinem Lebenslauf passen. Seine Chrome-Erweiterung zeigt deinen Abgleich auf jeder Stellenanzeige und füllt die Bewerbung aus, damit du sie prüfst und abschickst.",
  },
  toast: { region: "Benachrichtigungen", dismiss: "Schließen" },
} satisfies Translation<Messages["common"]>;
