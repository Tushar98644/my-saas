import type { Messages } from "..";
import type { Translation } from "../../types";

// The pricing page, plan cards and shared price words, in German. Plan names stay as they are.
export default {
  prices: {
    cancelAnytime: "Jederzeit kündbar.",
    perInterval: { "2week": "alle 2 Wochen", month: "pro Monat", "3month": "alle 3 Monate" },
    priceLabel: {
      "2week": "{price}/2 Wochen",
      month: "{price}/Monat",
      "3month": "{price}/3 Monate",
    },
    trialOffer: "{plan} {days} Tage lang",
    trialHeadline: "Teste {offer}",
    trialSentence:
      "{price} für {days} Tage, danach {planPrice} {perInterval}. Du kannst jederzeit vor Ende der Testphase kündigen.",
    monthly: "{price} pro Monat. Jederzeit kündbar.",
    twoWeeks: "{price} alle 2 Wochen. Jederzeit kündbar.",
    threeMonths:
      "{price} alle 3 Monate, etwa {perMonth} pro Monat. {saved} weniger als bei monatlicher Zahlung.",
    threeMonthsFlat: "{price} alle 3 Monate. Jederzeit kündbar.",
    perPeriod: { month: "pro Monat", trial: "während der Testphase" },
  },
  features: {
    fix: "Zeilenkorrekturen",
    tailor: "angepasste Versionen",
    letter: "Anschreiben und Antworten",
    import: "KI-Auswertungen hochgeladener Lebensläufe",
    draft: "Entwürfe mit „Mit Otto erstellen“",
  },
  credit: {
    buys: "{usd} = {list}",
    item: "{count} {label}",
    labels: {
      tailor: "angepasste Versionen",
      letter: "Anschreiben",
      fix: "Zeilenkorrekturen",
      import: "KI-Auswertungen von Lebensläufen",
      draft: "Entwürfe mit „Mit Otto erstellen“",
    },
    each: {
      tailor: "{price} pro angepasster Version",
      letter: "{price} pro Anschreiben",
      fix: "{price} pro Zeilenkorrektur",
      import: "{price} pro KI-Auswertung eines Lebenslaufs",
      draft: "{price} pro Entwurf mit „Mit Otto erstellen“",
    },
    cents: "{cents} Cent",
  },
  plans: {
    period: {
      month: { short: "/Monat", spoken: "pro Monat" },
    },
    free: "kostenlos",
  },
  copy: {
    free: {
      summary: "Deine passendsten Jobs und ein Lebenslauf zum Prüfen und Verbessern.",
      note: "Keine Karte nötig",
      outcomes: {
        upload: "Lade einen Lebenslauf hoch und sieh, was Bewerbermanagementsysteme lesen",
        download: "Lade ein sauberes PDF im Format {formats} herunter",
        matches: "Deine {count} passendsten Jobs, jeden Tag neu gesucht",
        extension: "Dein Abgleich auf jeder Stellenanzeige, mit Otto für Chrome",
        tailor: {
          one: "Otto verbessert Zeilen und passt deinen Lebenslauf an {count} Job pro Monat an",
          other: "Otto verbessert Zeilen und passt deinen Lebenslauf an {count} Jobs pro Monat an",
        },
        track: "Verfolge jede Bewerbung, mit Erinnerungen zum Nachfassen",
      },
    },
    pro: {
      summary: "Alle passenden Jobs, und Bewerbungen, die Otto für dich ausfüllt.",
      lead: "Alles aus Free, plus:",
      note: "Jederzeit in deinem Konto kündbar",
      ai: {
        tailor: "Otto passt deinen Lebenslauf an jeden Job an und schreibt Anschreiben",
      },
      tools: {
        apply:
          "„Mit Otto ausfüllen“ füllt Bewerbungsformulare aus, und „Mit Otto entwerfen“ schreibt die Antworten",
        links: "Der Bewerbungslink zu jedem Job",
        formats: "Alle {formats} Formate, bis zu {resumes} Lebensläufe und Word-Downloads",
        jobs: "Alle passenden Jobs aus {open} offenen Stellen, mit Filtern und gespeicherten Jobs",
        jobsNoCount: "Offene Jobs passend zu deinem Lebenslauf, mit Filtern und gespeicherten Jobs",
      },
    },
    resumes: { one: "{count} Lebenslauf", other: "{count} Lebensläufe" },
    trackedApplications: {
      one: "{count} verfolgte Bewerbung",
      other: "{count} verfolgte Bewerbungen",
    },
    limit: "{count} {label} {period}",
    quota: {
      free: "{resumes} · {fix} {fixLabel} · {tailor} {tailorLabel} {period} von Otto",
      paid: "{items} {period}",
      item: "{count} {label}",
      letters: "Anschreiben und Nachrichten",
    },
  },
  faq: {
    trial: {
      question: "Wie funktioniert die Pro-Testphase?",
      answer:
        "Neue Konten können Pro {days} Tage lang testen, einmal pro Person. Du hinterlegst beim Bezahlen eine Karte und zahlst {price} (zzgl. etwaiger Steuern), wenn die Testphase beginnt. Wenn sie endet, startet Pro für {priceLabel}. Kündige jederzeit vor dem Ende der Testphase, und du zahlst nichts mehr.",
    },
    free: {
      question: "Was bleibt kostenlos?",
      answer:
        "Deine {matches} passendsten Jobs, dein Abgleich auf Stellenanzeigen mit Otto für Chrome, Hochladen mit dem einfachen Einlesen ohne KI, die Recruiter-Ansicht, Bearbeiten und Verbessern von Hand, {fix} Zeilenkorrekturen und {tailor} angepasste Versionen pro Monat mit Otto, {resumes}, die Formate Classic und Compact, PDF-Downloads und bis zu {applications} mit Erinnerungen zum Nachfassen. Keine Karte, kein Zeitlimit. Die volle Liste passender Jobs mit Filtern, „Mit Otto ausfüllen“ und „Mit Otto entwerfen“, mehr Zeilenkorrekturen und angepasste Versionen, der Rest von Ottos KI-Hilfe, die anderen Formate, bis zu {proResumes} Lebensläufe, Word-Downloads und die Prüfung der Arbeitserlaubnis gibt es mit Pro. Wenn ein bezahlter Tarif endet, bleibt alles, was du erstellt hast: Du kannst es weiter öffnen, bearbeiten und herunterladen.",
    },
    payments: {
      question: "Wer wickelt die Zahlungen ab?",
      answer:
        "{merchant}, unser Merchant of Record. Der Anbieter wickelt deine Zahlung auf seiner eigenen Bezahlseite ab, schickt dir die Belege und kümmert sich um Umsatz- oder Mehrwertsteuer. Auf deiner Kartenabrechnung erscheint die Zahlung unter seinem Namen, beginnend mit {prefix}. Deine vollständige Kartennummer sehen wir nie.",
    },
    tax: {
      question: "Zahle ich zusätzlich Steuern?",
      answer:
        "Je nachdem, wo du wohnst, kann beim Bezahlen Umsatz- oder Mehrwertsteuer hinzukommen. Die Preise sind in US-Dollar, und deine Bank rechnet sie eventuell in deine Währung um.",
    },
    cancel: {
      question: "Wie kündige ich?",
      answer:
        "Auf deiner Kontoseite, jederzeit. Du behältst deinen Tarif bis zum Ende des bezahlten Zeitraums und wirst nicht erneut belastet.",
    },
    refund: {
      question: "Kann ich eine Erstattung bekommen?",
      answer:
        "Erstattungsanfragen bearbeitet {merchant}, unser Merchant of Record, nach seinen <link>Käuferbedingungen</link>. Du kannst außerdem jederzeit auf deiner Kontoseite kündigen und wirst dann nicht erneut belastet. Siehe auch unsere <link>Erstattungsrichtlinie</link>.",
    },
    limits: {
      question: "Welche Limits gibt es?",
      free: "Free hat {fix} {fixLabel} (Hilfe bei der Zusammenfassung zählt als eine) und {tailor} {tailorLabel} pro Monat, zurückgesetzt zu Beginn jedes Monats, und keine andere KI-Hilfe.",
      monthly:
        "Die Limits von Pro werden zurückgesetzt, wenn sich dein Tarif verlängert (beim 3-Monats-Tarif jeden Monat an dem Tag, an dem er begonnen hat): {list}.",
      monthlyItem: "{label}: {pro} bei Pro",
      trial:
        "Die {days}-tägige Pro-Testphase hat ein eigenes Kontingent für die ganze Testphase: {list}.",
      trialItem: "{count} {label}",
      kept: "Lebensläufe, angepasste Versionen außer bei Free mitgezählt: {freeResumes} bei Free, {proResumes} bei Pro und in der Testphase. Verfolgte Bewerbungen: {freeApplications} bei Free, {proApplications} bei Pro und in der Testphase.",
      uploads:
        "Uploads funktionieren immer: Bei Free oder nach den KI-Auswertungen werden sie stattdessen ohne KI eingelesen.",
    },
    switch: {
      question: "Kann ich ändern, wie oft ich zahle?",
      answer:
        "Nicht mitten im Zeitraum. Kündige auf deiner Kontoseite, und du behältst Pro bis zum Ende des bezahlten Zeitraums. Wähl danach auf der Preisseite 2 Wochen, 1 Monat oder 3 Monate. Alles, was du erstellt hast, bleibt.",
    },
    cancelled: {
      question: "Was passiert mit meinen Lebensläufen, wenn ich kündige?",
      answer:
        "Nichts. Sie gehören weiter dir, und du kannst sie weiterhin kostenlos bearbeiten und herunterladen.",
    },
    credit: {
      question: "Was, wenn mein Kontingent vor der Verlängerung aufgebraucht ist?",
      answer:
        "Bei {pro} kannst du Guthaben von {min} bis {maxUsd} auf einmal aufladen, in ganzen Dollar, zzgl. etwaiger Steuern. {buys}: {prices}. Guthaben wird erst genutzt, wenn das Monatskontingent für die Funktion oder das KI-Budget aufgebraucht ist, zu den Preisen, die zum Zeitpunkt der Nutzung angezeigt werden. Es ist vorausbezahlt und nach der Nutzung nicht erstattungsfähig, verfällt nie, solange dein Konto besteht, funktioniert nur mit einem bezahlten Tarif (nicht mit Free oder in der Testphase) und wird entfernt, wenn du dein Konto löschst. Ein Guthaben kann bis zu {balance} betragen.",
    },
  },
} satisfies Translation<Messages["pricing"]>;
