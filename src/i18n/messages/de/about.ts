// Die Über-uns-Seite (/about) auf Deutsch: src/i18n/messages/en/about.ts.
export default {
  meta: {
    title: "Über Otto Sensei: wer es macht und wie es sich finanziert",
    description:
      "Otto Sensei wird von Tushar gemacht, dem Gründer. Was Otto tut, was es nie tut, wie es sich mit {pro} finanziert und wie du den Menschen dahinter erreichst.",
  },
  crumb: "Über uns",
  eyebrow: "Über uns",
  title: "Wer macht",
  titleEm: "{brand}",
  intro:
    "Otto Sensei wird von Tushar gemacht, dem Gründer. Otto findet Jobs, die zu deinem Lebenslauf passen, zeigt dir, was Bewerbungssoftware übersehen wird, und passt deinen Lebenslauf an jeden Job an. Auf Absenden drückst immer du.",
  does: {
    title: "Was Otto tut",
    items: {
      jobs: "Gleicht jeden Tag offene Stellen von Karriereseiten der Unternehmen und öffentlichen Job-Feeds mit deinem Lebenslauf ab.",
      check:
        "Zeigt dir den Text, den Bewerbungssoftware aus deinem Lebenslauf liest, und welche Dateiprüfungen bestehen oder scheitern.",
      tailor:
        "Passt deinen Lebenslauf an eine Stellenanzeige an und entwirft das Anschreiben dazu.",
      fill: "Mit {pro} füllt Otto für Chrome das Bewerbungsformular aus deinem Lebenslauf aus, damit du es prüfst.",
    },
  },
  doesnt: {
    title: "Was Otto nie tut",
    items: {
      apply:
        "Es bewirbt sich nie für dich. Otto füllt Formulare aus und entwirft Notizen; nichts geht raus, bevor du auf Absenden drückst.",
      numbers:
        "Es erfindet keine Zahlen. Braucht eine Zeile eine, fragt Otto dich nach der echten.",
      keep: "Es behält die Datei aus einer kostenlosen Prüfung nicht. Die Prüfung liest deine Datei und löscht sie dann. Dein Lebenslauf bleibt nur, wenn du ihn in einem Konto speicherst.",
    },
  },
  free: {
    title: "Kostenlose Prüfungen, ohne Konto",
    text: "Die Lebenslauf-Prüfung und der Job-Abgleich sind kostenlos und brauchen kein Konto, keine E-Mail und keine Karte.",
  },
  paid: {
    title: "Wie Otto sich finanziert",
    text: "Durch die Menschen, die {pro} wählen. Es gibt keine Werbung, und wir verkaufen deine Daten nicht und teilen sie nicht für Werbung. <link>Zu den Tarifen</link> oder <link>zur Datenschutzerklärung</link>.",
  },
  contact: {
    title: "Kontakt",
    text: "Fragen, Fehler oder Ideen: schreib an <link>{email}</link>.",
  },
  founderAlt: "Tushar, der Gründer von Otto Sensei",
  action: "Lebenslauf hinzufügen",
  closing: {
    title: "Sieh, wie Bewerbungssoftware deinen Lebenslauf liest",
    otto: "Otto liest einen Lebenslauf",
    note: "Kostenlos, ohne Konto.",
  },
} as const;
