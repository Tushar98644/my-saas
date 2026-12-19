import type { CompareTranslation, CompareValues } from "../../compare";

// Comparisons of Otto Sensei with other resume tools, in German.
export default function compare(v: CompareValues): CompareTranslation {
  const OTTO = {
    what: {
      answer: "Komplette Jobsuche-Pipeline",
      detail: `Prüfe und erstelle deinen Lebenslauf und finde dann offene Jobs, die passend dazu gerankt sind. Pro bringt für jeden Job eine angepasste Kopie, ein Anschreiben und Kontaktnachrichten, bis zu ${v.proApplications} Bewerbungen, die sich über deine E-Mails aktualisieren, Interviewvorbereitung und eine Portfolio-Website.`,
    },
    score: {
      answer: "Jeder Punkt erklärt",
      detail:
        "Der kostenlose Job-Abgleich bewertet deinen Lebenslauf gegen eine Stellenanzeige mit bis zu 100 Punkten und zeigt jeden Punkt: Skills, Jobtitel, Jahre, Abschluss, Datei und Ort.",
    },
    free: {
      answer: `${v.plural({ one: "{count} Lebenslauf", other: "{count} Lebensläufe" }, v.freeResumes)}, ohne Karte`,
      detail: `Prüfe ihn, verbessere ihn und lade ihn als PDF in den Formaten ${v.freeFormats} herunter. Dazu gibt es ${v.fixes} Zeilenkorrekturen pro Monat von Otto, deine ${v.freeJobMatches} passendsten Jobs und ${v.plural({ one: "{count} verfolgte Bewerbung", other: "{count} verfolgte Bewerbungen" }, v.freeApplications)}.`,
    },
    paid: {
      answer: `Pro: ${v.proMonthly} pro Monat`,
      detail: `Oder ${v.proTwoWeeks} für 2 Wochen bzw. ${v.proThreeMonths} für 3 Monate. Jederzeit kündbar.`,
    },
    downloads: {
      answer: "Kostenlose PDFs, ohne Limit",
      detail: `In den Formaten ${v.freeFormats}. Alle Formate und Word-Downloads (.docx) gibt es mit Pro.`,
    },
    formats: {
      answer: `${v.templateCount} Formate, ${v.freeTemplateCount} kostenlos`,
      detail: `Jedes übernimmt ein weitverbreitetes Lebenslauf-Layout: ${v.freeFormats} bei Free, alle bei Pro.`,
    },
    jobs: {
      answer: "Passend zu deinem Lebenslauf",
      detail: `Offene Jobs von Karriereseiten der Unternehmen und öffentlichen Job-Feeds, jeden Tag gelesen. Free zeigt deine ${v.freeJobMatches} passendsten; Pro zeigt jeden Treffer.`,
    },
    systems: {
      answer: `Erkennt ${v.systemCount} ATS`,
      detail:
        "Anhand eines Job-Links, mit belegten Hinweisen dazu, wie jedes System mit Bewerbungen umgeht.",
    },
    apply: {
      answer: "Du klickst auf Senden",
      detail:
        "Otto für Chrome zeigt dein Match direkt in der Stellenanzeige. Mit Pro füllt Fill with Otto das Formular aus deinem Lebenslauf aus; du prüfst es und schickst es ab.",
    },
  };

  const SHOWN_SCORE = {
    title: "Ein Score, der jeden Punkt zeigt",
    text: "Es gibt keinen Standard-ATS-Score: Jedes Bewerbermanagementsystem rankt Bewerbende auf seine eigene Weise, und keines zeigt dir eine Zahl. Ottos kostenloser Job-Abgleich gibt einen Score von 0 bis 100 und zeigt, woher jeder Punkt kommt: Skills, Jobtitel, Jahre, Abschluss, Datei und Ort.",
  };

  const FREE_PDFS = {
    title: "PDF-Downloads sind kostenlos",
    text: "Einen Lebenslauf zu prüfen, zu bearbeiten und als PDF herunterzuladen kostet nichts, ohne Limit bei den Downloads.",
  };

  const EMPLOYER_JOBS = {
    title: "Jobs von den eigenen Websites der Arbeitgeber",
    text: "Otto liest jeden Tag die Karriereseiten von Unternehmen und öffentliche Job-Feeds und rankt die Jobs nach deinem Lebenslauf. Mit Pro öffnest du den Link zu jeder Originalanzeige.",
  };

  const SOURCED_NOTES = {
    title: "Belegte Hinweise zu Bewerbermanagementsystemen",
    text: `Ottos Hinweise zu ${v.systemCount} Bewerbermanagementsystemen verlinken jeweils die Seite, von der sie stammen.`,
  };

  const READ_BACK = {
    title: "Formate, getestet durch Zurücklesen",
    text: "Jedes Format ist eine Spalte mit echtem Text, und jedes PDF wird getestet, indem es zurückgelesen wird.",
  };

  return {
    jobscan: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Ein Lebenslauf-Scanner",
            detail:
              "Es vergleicht deinen Lebenslauf mit einer Stellenanzeige und gibt eine Match-Rate aus. Dazu kommen ein Lebenslauf-Generator, ein Job-Tracker, Job-Matches, LinkedIn-Optimierung, ein Anschreiben-Generator, automatisches Bewerben und KI-Interviewtraining.",
          },
        },
        {
          label: "Bewertung",
          otto: OTTO.score,
          them: {
            answer: "Eine Match-Rate",
            detail:
              "Eine pro Scan, mit einem Zielwert von mindestens 75 %. Sie stützt sich zuerst auf Hard Skills, dann auf das Bildungsniveau (nur wenn die Anzeige einen höheren Abschluss verlangt), den Jobtitel, Soft Skills und andere Keywords.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Kostenlose Scans jeden Monat",
            detail:
              "Lebenslauf-Scans jeden Monat (fünf, laut dem Blog von Jobscan), der Lebenslauf-Generator und eine 7-tägige Premium-Testphase.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: "Premium, monatlich oder vierteljährlich",
            detail: "Jobscan nennt seine Preise auf seiner Tarifseite.",
          },
        },
        {
          label: "Jobs",
          otto: OTTO.jobs,
          them: {
            answer: "Matches und automatisches Bewerben",
            detail:
              "Jobs passend zu deinem Lebenslauf. Beim automatischen Bewerben prüfst du jede Bewerbung, bevor sie gesendet wird.",
          },
        },
        {
          label: "ATS",
          otto: OTTO.systems,
          them: {
            answer: "Erkennt bekannte Systeme",
            detail:
              "Es nennt das Bewerbermanagementsystem einer Stellenanzeige, wenn es das System des Unternehmens erkennt.",
          },
        },
      ],
      differences: [SHOWN_SCORE],
      extras: [FREE_PDFS, EMPLOYER_JOBS, SOURCED_NOTES],
      sources: [
        { label: "Jobscan-Startseite" },
        { label: "Jobscan-Tutorial" },
        { label: `Jobscan-Blog, „Jobscan vs Rezi“ (${v.date("2026-06-18")})` },
        { label: `Jobscan-Blog, „Jobscan vs Huntr“ (${v.date("2026-08-07")})` },
      ],
    },
    rezi: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Ein KI-Lebenslauf-Generator",
            detail:
              "Mit einem KI-Lebenslauf-Agenten, einem Lebenslauf-Checker und Keyword-Scanner, einem Anschreiben-Generator, KI-Interviewtraining und Jobsuche.",
          },
        },
        {
          label: "Bewertung",
          otto: OTTO.score,
          them: {
            answer: "Der Rezi Score",
            detail:
              "Er prüft deinen Lebenslauf anhand von 23 zentralen Kennzahlen, Abschnitt für Abschnitt. Eingeschränkt bei Free, vollständig bei Pro.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "1 Lebenslauf, 3 PDFs",
            detail:
              "Dazu 1 KI-Interview. Der Rezi Score und das KI-Keyword-Targeting sind eingeschränkt.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: `Pro: ${v.reziPro} pro Monat`,
            detail: `Mit unbegrenzten Lebensläufen, PDF-Downloads und KI-Interviews und einer Prüfung durch Fachleute pro Monat. Lifetime: ${v.usd(149)} einmalig, mit den Funktionen von Pro, aber ohne monatliche Prüfung.`,
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: { answer: "3 PDFs bei Free", detail: "Unbegrenzt bei Pro." },
        },
        { label: "Jobs", otto: OTTO.jobs, them: { answer: "Ein Tool zur Jobsuche" } },
      ],
      differences: [
        SHOWN_SCORE,
        {
          ...FREE_PDFS,
          text: `${FREE_PDFS.text} Der Free-Tarif von Rezi enthält 3 PDF-Downloads.`,
        },
        {
          title: "Ein niedrigerer Monatspreis",
          text: `Otto Pro kostet ${v.proMonthly} pro Monat; Rezi Pro kostet ${v.reziPro} pro Monat.`,
        },
      ],
      extras: [EMPLOYER_JOBS],
      sources: [{ label: "Rezi-Preisseite" }, { label: "Rezi-Startseite" }],
    },
    kickresume: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Generator für Lebenslauf und Anschreiben",
            detail:
              "Mit einem KI-Schreibassistenten, einem ATS-Lebenslauf-Checker, einem Baukasten für persönliche Websites, einer Jobbörse und Apps für iOS und Android.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "4 einfache Lebenslauf-Vorlagen",
            detail:
              "Dazu 4 Anschreiben-Vorlagen, 1 einfache Website-Vorlage und unbegrenzte Downloads. Der KI-Schreibassistent und der Lebenslauf-Checker sind nicht enthalten.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: "Premium, Preis je nach Land",
            detail: `${v.usd(9)} für einen Monat, ${v.usd(18)} für drei oder ${v.usd(48)} für ein Jahr. Premium bringt 40+ Vorlagen, den KI-Schreibassistenten, den ATS-Lebenslauf-Checker, LinkedIn- und PDF-Import und die mobilen Apps.`,
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: { answer: "Unbegrenzt in jedem Tarif" },
        },
        {
          label: "Vorlagen",
          otto: OTTO.formats,
          them: {
            answer: "40+ bei Premium",
            detail: "4 bei Free. Premium bringt mehr Farben und Schriften.",
          },
        },
      ],
      differences: [
        {
          title: "Ein Lebenslauf-Check bei Free",
          text: "Ottos kostenlose Recruiter-Ansicht zeigt den Text, den Bewerbermanagementsysteme aus deiner Datei ziehen, mit einem klaren Grund für jedes Problem. Den ATS-Lebenslauf-Checker von Kickresume gibt es mit Premium.",
        },
        {
          title: "KI-Hilfe bei Free",
          text: `Free enthält ${v.fixes} Zeilenkorrekturen pro Monat mit Otto. Den KI-Schreibassistenten von Kickresume gibt es mit Premium.`,
        },
      ],
      extras: [READ_BACK, EMPLOYER_JOBS],
      sources: [{ label: "Kickresume-Preisseite" }, { label: "Kickresume-Startseite" }],
    },
    "resume-io": {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Generator für Lebenslauf und Anschreiben",
            detail:
              "Mit einem KI-Schreibassistenten, einem ATS-Scorer, einer Jobbörse, Recruiter-Matching, automatischem Bewerben durch das eigene Team, Interviewtraining, einem Gehaltsanalysator und Kursen.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "1 Lebenslauf, TXT-Downloads",
            detail:
              "Ein Lebenslauf und ein Anschreiben, Downloads nur als TXT und eingeschränktes Teilen und eingeschränkte Analysen.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: "Wöchentliche oder jährliche Tarife",
            detail:
              "Preise je nach Land, mit unbegrenzten Lebensläufen, Anschreiben und PDF-Downloads. Auf den Tarifkarten steht Einmalzahlung; laut FAQ wird eine 7-tägige Testphase zur monatlichen Mitgliedschaft, wenn du nicht kündigst.",
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: {
            answer: "Nur TXT bei Free",
            detail:
              "PDF-Downloads gibt es mit einem Bezahltarif, und die Vorlagen lassen sich als Word oder PDF herunterladen.",
          },
        },
      ],
      differences: [
        {
          ...FREE_PDFS,
          text: `${FREE_PDFS.text} Beim kostenlosen Tarif von Resume.io gibt es Downloads nur als TXT.`,
        },
        {
          title: "Monatliche Abrechnung",
          text: "Otto Pro wird alle 2 Wochen, jeden Monat oder alle 3 Monate abgerechnet, und du kündigst in deinem Konto. Resume.io verkauft einen Tarif für eine Woche oder für ein Jahr.",
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [{ label: "Resume.io-Preisseite" }, { label: "Resume.io-Startseite" }],
    },
    enhancv: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Ein KI-Lebenslauf-Generator",
            detail:
              "Mit Inhaltsvorschlägen, einem ATS-Check und Lebenslauf-Feedback, Anpassung mit Match-Score, Übersetzung, einem Anschreiben-Generator, Interviewhilfe, einer Jobbörse und einem Tracker.",
          },
        },
        {
          label: "Bewertung",
          otto: OTTO.score,
          them: {
            answer: "Ein ATS-Score",
            detail:
              "Das Lebenslauf-Feedback gibt einen ATS-Score, und die Anpassung zeigt einen Match-Score für eine Stellenanzeige.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Kostenlos für 7 Tage",
            detail:
              "Alle Vorlagen und Design-Tools, Basis-Abschnitte, bis zu 12 Abschnittseinträge und Enhancv-Branding.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: "Pro, Preis je nach Land",
            detail:
              "Monatlich, alle 3 Monate oder alle 6 Monate abgerechnet. Bringt bis zu 300 Lebensläufe und Anschreiben, Inhaltsvorschläge, den ATS-Check, Pro-Abschnitte und kein Branding.",
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: {
            answer: "PDF, kein Word",
            detail: "Laut FAQ werden Lebensläufe als PDF heruntergeladen.",
          },
        },
      ],
      differences: [
        {
          title: "Ein kostenloser Tarif ohne Enddatum",
          text: "Ottos Free-Tarif hat kein Zeitlimit. Der Free-Tarif von Enhancv gilt 7 Tage.",
        },
        SHOWN_SCORE,
      ],
      extras: [FREE_PDFS, EMPLOYER_JOBS],
      sources: [{ label: "Enhancv-Preisseite" }, { label: "Enhancv-Startseite" }],
    },
    novoresume: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Generator für Lebenslauf und Anschreiben",
            detail:
              "Mit gestalteten Vorlagen, einem ATS-Checker, der deine Datei bewertet, KI-Schreibtools und einem Anschreiben-Generator bei Pro.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "1 Lebenslauf, 1 Seite",
            detail:
              "8 Vorlagen, 30 Farbthemen, 2 KI-Credits pro Monat und der ATS-Checker. Der Tarif läuft nicht ab, und das PDF trägt Novoresume-Branding.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: "Pro, Preis je nach Land",
            detail:
              "Monatlich, vierteljährlich oder jährlich bis zur Kündigung, oder ein einmonatiger Pass, der einmal berechnet wird. Pro bringt bis zu 144 Dokumente mit 25 Seiten, alle Vorlagen, den Anschreiben-Generator und 40 KI-Credits pro Monat.",
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: {
            answer: "PDF mit Branding bei Free",
            detail:
              "Pro entfernt das Branding. Ein Download, der dich zum Upgrade auffordert, klappt, sobald Pro-Funktionen gegen kostenlose getauscht sind.",
          },
        },
      ],
      differences: [
        {
          title: "Kostenlose PDFs ohne Branding",
          text: "Otto setzt kein Branding auf die PDFs, die du kostenlos herunterlädst. Die kostenlosen PDFs von Novoresume tragen dessen Branding.",
        },
        SHOWN_SCORE,
      ],
      extras: [FREE_PDFS, EMPLOYER_JOBS],
      sources: [{ label: "Novoresume-Preisseite" }, { label: "Novoresume-Startseite" }],
    },
    zety: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: { answer: "Ein Online-Lebenslauf-Generator" },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: { answer: "Eine kostenlose Stufe", detail: "Downloads nur als TXT." },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: `${v.usd(1.95)} für 14 Tage`,
            detail: `Die Testphase verlängert sich zu ${v.usd(25.95)} alle 4 Wochen. Oder zahl ${v.usd(71.4)} im Voraus für ein Jahr (${v.usd(5.95)} pro Monat). Eine 14-tägige Geld-zurück-Garantie.`,
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: {
            answer: "Nur TXT bei Free",
            detail: "PDF- und Word-Downloads brauchen einen Bezahltarif.",
          },
        },
      ],
      differences: [
        {
          ...FREE_PDFS,
          text: `${FREE_PDFS.text} Bei der kostenlosen Stufe von Zety gibt es Downloads nur als TXT.`,
        },
        {
          title: "Ein niedrigerer Preis von Monat zu Monat",
          text: `Otto Pro kostet ${v.proMonthly} pro Monat, monatlich abgerechnet. Die Testphase von Zety für ${v.usd(1.95)} verlängert sich zu ${v.usd(25.95)} alle 4 Wochen.`,
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [{ label: "Zety-Preisseite" }],
    },
    teal: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Eine Lebenslauf-App",
            detail: "Mit einem kostenlosen und einem bezahlten Tarif, Teal+.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: { answer: "Ja, ein kostenloser Tarif" },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: `Teal+: ${v.usd(13)} pro Woche`,
            detail: `Oder ${v.usd(29)} alle 30 Tage oder ${v.usd(79)} alle 90 Tage.`,
          },
        },
      ],
      differences: [
        {
          title: "Ein niedrigerer Monatspreis",
          text: `Otto Pro kostet ${v.proMonthly} pro Monat. Teal+ kostet ${v.usd(29)} alle 30 Tage.`,
        },
      ],
      extras: [FREE_PDFS, SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [
        { label: "Teal-Hilfecenter, „Teal vs Teal+“" },
        { label: "Teal-Blog, „Best resume apps“" },
      ],
    },
    canva: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Ein allgemeines Design-Tool",
            detail:
              "Lebensläufe sind eines der Dinge, die du damit gestalten kannst; es ist nicht nur dafür gebaut.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Kostenlos, mit Vorlagen",
            detail: "Der kostenlose Tarif enthält kostenlose Vorlagen.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: "Canva Pro, je nach Land",
            detail:
              "Die Preise sind je nach Land verschieden, also sieh auf der Preisseite von Canva nach, was für dich gilt.",
          },
        },
      ],
      differences: [
        {
          title: "Für Jobsuchende gemacht",
          text: "Otto ist nur für Lebensläufe und Bewerbungen gebaut: Er zeigt den Text, den Bewerbermanagementsysteme aus deiner Datei lesen, und benennt jedes Problem. Canva ist ein allgemeines Design-Tool.",
        },
      ],
      extras: [READ_BACK, FREE_PDFS, EMPLOYER_JOBS],
      sources: [{ label: "Canva-Pro-Preisseite" }],
    },
    simplify: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Jobbörse und Autofill",
            detail:
              "Passende Jobs, Copilot zum Ausfüllen von Bewerbungen im Browser, ein Bewerbungs-Tracker mit Gmail und ein Lebenslauf-Editor. Autopilot bewirbt sich auf Jobs, die du auswählst.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Ja, die Grundfunktionen",
            detail:
              "Jobsuche und Matches, das Ausfüllen mit Copilot, der Lebenslauf-Editor und der Bewerbungs-Tracker.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: `Simplify+: ${v.usd(39.99)} pro Monat`,
            detail: `Oder ${v.usd(19.99)} pro Woche oder ${v.usd(89.99)} alle 3 Monate. Dazu kommen KI-Anpassung des Lebenslaufs, KI-Anschreiben und -Antworten, E-Mail-Entwürfe, Empfehlungs-Tools und ${v.number(100)} Autopilot-Credits pro Woche.`,
          },
        },
        {
          label: "Bewerben",
          otto: OTTO.apply,
          them: {
            answer: "Autofill oder Autopilot",
            detail:
              "Copilot füllt Formulare aus, die du selbst abschickst. Autopilot schickt Bewerbungen für dich ab und verbraucht pro gesendeter Bewerbung einen Credit.",
          },
        },
      ],
      differences: [
        {
          title: "Ein niedrigerer Monatspreis",
          text: `Otto Pro kostet ${v.proMonthly} pro Monat. Simplify+ kostet ${v.usd(39.99)} pro Monat.`,
        },
        {
          title: "KI-Korrekturen im Free-Tarif",
          text: `Free enthält ${v.fixes} Zeilenkorrekturen pro Monat mit Otto. Die KI-Anpassung des Lebenslaufs bei Simplify gibt es mit Simplify+.`,
        },
      ],
      extras: [READ_BACK, SOURCED_NOTES],
      sources: [
        { label: "Simplify-Hilfecenter, „What's included in Simplify+ (features and pricing)“" },
        { label: "Simplify-Hilfecenter, „Autopilot credits and failed applications“" },
        { label: "Simplify-FAQ" },
      ],
    },
    huntr: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Bewerbungs-Tracker und Lebensläufe",
            detail:
              "Ein Tracker für Jobs, Kontakte und Interviews, mit Lebenslauf-Editor, KI-angepassten Lebensläufen, Anschreiben, einem Lebenslauf-Check und dem Ausfüllen von Bewerbungen.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Ja, immer kostenlos",
            detail: `Unbegrenzt viele Basis-Lebensläufe, PDF-Export, alle Vorlagen, 2 angepasste Lebensläufe, Tracking für bis zu ${v.number(100)} Jobs sowie unbegrenzt Kontakte und Autofills.`,
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: `Pro: ${v.usd(40)} pro Monat`,
            detail: `Oder ${v.usd(90)} alle 3 Monate oder ${v.usd(160)} alle 6 Monate. Dazu kommen unbegrenzt angepasste Lebensläufe, KI-Anschreiben, KI-Lebenslauf-Reviews und unbegrenztes Job-Tracking.`,
          },
        },
        {
          label: "Vorlagen",
          otto: OTTO.formats,
          them: { answer: "Alle kostenlos" },
        },
      ],
      differences: [
        {
          title: "Ein niedrigerer Monatspreis",
          text: `Otto Pro kostet ${v.proMonthly} pro Monat. Huntr Pro kostet ${v.usd(40)} pro Monat.`,
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS, READ_BACK],
      sources: [{ label: "Huntr-Preisseite" }],
    },
    jobright: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "KI-Jobvorschläge",
            detail:
              "Passende Jobs zu deinem Lebenslauf, Ausfüllen per Klick in Bewerbermanagementsystemen wie Workday, Greenhouse und Lever, angepasste Lebensläufe, Kontakte für Empfehlungen und ein KI-Copilot namens Orion.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Kostenlos zum Start",
            detail:
              "Seine Seiten laden zum kostenlosen Testen ein; welche Funktionen und Limits du bekommst, hängt von deinem Tarif ab.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: "Im Konto angezeigt",
            detail:
              "Seine Seiten nennen verschiedene Tarife und bitten dich, Details, Preis und Verlängerung dort zu prüfen.",
          },
        },
        {
          label: "Jobs",
          otto: OTTO.jobs,
          them: {
            answer: "KI-Matches",
            detail:
              "Sortiert nach deinem Lebenslauf und deinen Wünschen, dazu eine Liste mit Remote-Jobs in den USA, die laut Jobright stündlich aktualisiert wird.",
          },
        },
      ],
      differences: [
        {
          title: "Preise auf der Seite",
          text: `Ottos Preise sind öffentlich: Pro kostet ${v.proMonthly} pro Monat, ${v.proTwoWeeks} für 2 Wochen oder ${v.proThreeMonths} für 3 Monate. Die Seiten von Jobright bitten dich, Tarifdetails und Preise in deinem Konto zu prüfen.`,
        },
      ],
      extras: [FREE_PDFS, SHOWN_SCORE, READ_BACK],
      sources: [
        { label: "Jobright-Startseite" },
        { label: "Jobright-Seite zu KI-Jobvorschlägen" },
        { label: "Jobright-Seite zum KI-Lebenslauf-Editor" },
        { label: "Jobright-Seite zum Autofill" },
        { label: "Jobright-Seite zu Empfehlungen" },
        { label: "Jobright-Seite zu Remote-Jobs" },
      ],
    },
    lazyapply: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Automatisches Bewerben",
            detail:
              "Sein Job GPT bewirbt sich für dich auf Seiten wie Greenhouse, Dice, Indeed und ZipRecruiter, mit E-Mails für Empfehlungen und einem Statistik-Dashboard.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Kein kostenloser Tarif",
            detail:
              "Alle Tarife werden jährlich bezahlt. Die Suche nach Remote-Jobs ist kostenlos.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: `Ab ${v.usd(99)} pro Jahr`,
            detail: `Basic: ${v.usd(99)} pro Jahr für ${v.number(15)} Bewerbungen am Tag. Premium: ${v.usd(149)} für ${v.number(150)} am Tag. Ultimate: ${v.usd(999)} für ${v.number(1500)} am Tag. Erstattung innerhalb von 30 Tagen.`,
          },
        },
        {
          label: "Bewerben",
          otto: OTTO.apply,
          them: {
            answer: "Bewirbt sich für dich",
            detail:
              "Es füllt Bewerbungen mit deinen Angaben aus und schickt sie ab; wie viele am Tag, hängt vom Tarif ab.",
          },
        },
      ],
      differences: [
        {
          title: "Ein kostenloser Tarif",
          text: "Ottos Free-Tarif prüft, korrigiert und lädt einen Lebenslauf kostenlos herunter. Alle Tarife von LazyApply werden jährlich bezahlt.",
        },
        {
          title: "Du schickst jede Bewerbung ab",
          text: "Otto füllt das Formular aus und überlässt dir die letzte Prüfung und den Klick auf Senden. LazyApply schickt Bewerbungen für dich ab.",
        },
      ],
      extras: [EMPLOYER_JOBS, SHOWN_SCORE],
      sources: [{ label: "LazyApply-Preisseite" }],
    },
    careerflow: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Ein Karriere-Werkzeugkasten",
            detail:
              "Ein KI-Lebenslauf-Editor, ein Bewerbungs-Tracker, ein LinkedIn-Optimierer, KI-Anschreiben, Autofill, ein Networking-Tracker und KI-Probeinterviews.",
          },
        },
        {
          label: "Bewertung",
          otto: OTTO.score,
          them: {
            answer: "Ein ATS-Score",
            detail: "Premium bringt einen ATS-Score und eine Keyword-Analyse.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Basic, mit Limits",
            detail:
              "Die Chrome-Erweiterung, Recruiter-Suche und Ratgeber, mit begrenztem Bewerbungs-Tracker, Autofill, Lebenslauf-Editor und Skill-Gap-Analyse sowie einer einfachen LinkedIn- und Lebenslauf-Analyse.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: `Premium: ${v.usd(23.99)} pro Monat`,
            detail: `Oder ${v.usd(8.99)} pro Woche, ${v.usd(54.99)} alle 3 Monate oder ${v.usd(172.99)} pro Jahr. Premium Plus mit KI-Probeinterviews kostet ${v.usd(44.99)} pro Monat.`,
          },
        },
      ],
      differences: [
        {
          title: "Ein niedrigerer Preis von Monat zu Monat",
          text: `Otto Pro kostet ${v.proMonthly} pro Monat. Careerflow Premium kostet ${v.usd(23.99)} pro Monat.`,
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS, FREE_PDFS],
      sources: [{ label: "Careerflow-Startseite mit Tarifen und Preisen" }],
    },
    flowcv: {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Ein Lebenslauf-Generator",
            detail: "Mit Vorlagen, PDF-Export und Anschreiben.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Ja, 1 Lebenslauf",
            detail:
              "Und 1 Anschreiben, mit unbegrenzten PDF-Downloads, allen Vorlagen und ohne Wasserzeichen.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: `Pro: ${v.usd(5)} im Monat`,
            detail: `Jährlich abgerechnet, ${v.usd(60)}. Dazu kommen unbegrenzte Lebensläufe und Anschreiben, ein Job-Tracker und KI-Schreibwerkzeuge.`,
          },
        },
      ],
      differences: [
        {
          title: "Stellen, die für dich gefunden werden",
          text: `Der Pro-Tarif von FlowCV bietet einen Job-Tracker für die Stellen, die du findest. Otto findet außerdem jeden Tag offene Stellen und gleicht sie mit deinem Lebenslauf ab: deine ${v.freeJobMatches} besten Treffer mit Free, alle mit Pro.`,
        },
        {
          title: "Ausgefüllte Bewerbungen",
          text: "Mit Pro füllt Otto für Chrome die Bewerbung im Formular der Stelle aus deinem Lebenslauf aus, und du prüfst sie und klickst auf Absenden. Die Preisseite von FlowCV nennt kein Ausfüllen von Formularen.",
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [{ label: "FlowCV-Preise" }, { label: "FlowCV-Startseite" }],
    },
    "reactive-resume": {
      rows: [
        {
          label: "Was es ist",
          otto: OTTO.what,
          them: {
            answer: "Ein Open-Source-Lebenslauf-Generator",
            detail: "Kostenlos, unter der MIT-Lizenz, und du kannst ihn selbst hosten.",
          },
        },
        {
          label: "Kostenloser Tarif",
          otto: OTTO.free,
          them: {
            answer: "Kostenlos, ohne Bezahltarif",
            detail: "18 Vorlagen, mit Export als PDF, Word, Markdown und JSON.",
          },
        },
        {
          label: "Bezahltarife",
          otto: OTTO.paid,
          them: {
            answer: "Keine Bezahltarife",
            detail:
              "Die KI-Funktionen nutzen deinen eigenen Schlüssel eines Anbieters wie OpenAI oder Anthropic, den du bei diesem Anbieter bezahlst.",
          },
        },
      ],
      differences: [
        {
          title: "KI ohne eigenen Schlüssel",
          text: `Die KI von Reactive Resume braucht deinen eigenen Schlüssel eines KI-Anbieters. Ottos KI-Hilfe ist im Tarif enthalten: ${v.fixes} Zeilenkorrekturen im Monat mit Free, mehr mit Pro.`,
        },
        {
          title: "Stellen, die für dich gefunden werden",
          text: "Otto findet jeden Tag offene Stellen und gleicht sie mit deinem Lebenslauf ab. Die Startseite von Reactive Resume nennt keinen Stellenabgleich.",
        },
      ],
      extras: [EMPLOYER_JOBS, SHOWN_SCORE],
      sources: [{ label: "Reactive-Resume-Startseite" }],
    },
  };
}
