import type { Messages } from "..";
import type { Translation } from "../../types";

// The sign-in page around the form, in German.
export default {
  title: "Anmelden oder kostenlos starten",
  note: "Melde dich mit Google an oder lass dir einen 6-stelligen Code per E-Mail schicken. Kein Passwort zum Merken.",
  alertTitle: "Anmelden und Job-Alarm starten",
  alertNote:
    "Deine Auswahl bleibt erhalten. Du kommst zu deiner Suche zurück, und der Alarm wird in deinem Konto gespeichert.",
  heading: "Das bekommst du mit einem kostenlosen Konto",
  get: {
    save: "Deinen Lebenslauf speichern und an jedem Computer bearbeiten",
    fit: "Die {count} offenen Jobs sehen, die am besten dazu passen",
    tailor: "Deinen Lebenslauf an {count} Jobs im Monat anpassen",
    track: "Jede Bewerbung im Blick behalten",
    email: "Montags neue passende Jobs per E-Mail bekommen, wenn du willst",
  },
} satisfies Translation<Messages["boardSignIn"]>;
