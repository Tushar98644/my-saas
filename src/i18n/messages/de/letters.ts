import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  page: {
    title: "Anschreiben",
    and: "{list} und {last}",
    write: "Schreiben",
    noResume: "Ich brauche einen Lebenslauf zum Schreiben. Füge einen hinzu und komm dann zurück.",
    jobs: { one: "{count} Stelle", other: "{count} Stellen" },
    from: "aus „{title}“",
    newest: "Deine neuesten {shown} von {total} gespeicherten werden angezeigt.",
    loading: "Deine Anschreiben werden geladen",
  },
  counts: {
    letter: { one: "{count} Anschreiben", other: "{count} Anschreiben" },
  },
  kinds: {
    letter: "Anschreiben",
  },
  picker: "Was du schreiben willst",
  targets: {
    untitled: "Stelle ohne Titel",
    savedJob: "gespeicherter Job",
    tailoredCopy: "angepasste Kopie",
    saved: "Otto nutzt die Stellenanzeige, die mit deiner angepassten Kopie gespeichert ist.",
    feed: "Otto liest die Stellenanzeige aus deinem Jobs-Tab.",
    link: "Otto liest die Stellenanzeige über ihren Link.",
    paste: "Für diese ist keine Stellenanzeige gespeichert. Füge unten ihren Link oder Text ein.",
    for: "Für",
    another: "Andere Stelle: Link einfügen",
  },
  quick: {
    unkept: {
      letter: "Dieses Anschreiben ließ sich nicht behalten",
    },
  },
  boxes: {
    placeholder: "Stellenanzeige oder Link einfügen",
    question: "Die Frage, so wie die Bewerbung sie stellt",
  },
  write: {
    letterTitle: "Anschreiben verfassen",
    letterNote:
      "Ich schreibe etwa 200 Wörter aus deinem Lebenslauf und dieser Stelle, nichts erfunden.",
    letterLabel: "Mein Anschreiben schreiben",
    sent: ", die Version, die du geschickt hast.",
    tailored: ", die auf diese Stelle angepasste Kopie.",
    lastEdited: ", der Lebenslauf, den du zuletzt bearbeitet hast.",
    resume: "Lebenslauf als Grundlage",
    tailoredOption: "{title} (angepasst)",
    writtenFrom: "Geschrieben aus <b>{title}</b>",
    another: "Anderen Lebenslauf nehmen",
    question: "Die Frage",
    pasteBelow: "{failure} Füge die Stellenanzeige stattdessen unten ein.",
    tooShort: "Die Anzeige ist zu kurz zum Schreiben.",
    upload: "Lebenslauf hochladen",
  },
  reader: {
    from: "Aus „{source}“",
    setStyle: "Stil festlegen",
    styleParts: {
      tones: { natural: "Natürlich", warm: "Herzlich", direct: "Direkt", formal: "Formell" },
      lengths: { standard: "Standard", shorter: "Kürzer" },
      spellings: { us: "US-Englisch", uk: "UK-Englisch" },
      notes: "deine Notizen",
      join: " · ",
    },
    saving: "Wird gespeichert…",
    saved: "Gespeichert",
    download: "PDF herunterladen",
    again: "Neu schreiben",
    note: "Notiz: {count} von {max}",
    words: { one: "{count} Wort", other: "{count} Wörter" },
    all: "Alle Anschreiben",
    post: "Stellenanzeige",
    copy: "Kopieren",
    writtenFrom:
      "Hier ist es, geschrieben aus „{source}“. Lies es einmal, dann kopiere es oder schick es als E-Mail.",
    unsaved: "Nicht in deinem Konto gespeichert",
    subject: "Betreff",
    email: "E-Mail",
    question: "Frage",
    actions: "Aktionen",
  },
} satisfies Translation<Messages["letters"]>;
