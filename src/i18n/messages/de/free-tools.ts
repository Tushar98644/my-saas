import type { Messages } from "..";
import type { Translation } from "../../types";

// The free tools hub, in German; button names in Claude and ChatGPT stay as those apps show them.
export default {
  meta: {
    title: "Kostenlose Tools für die Jobsuche, ohne Konto",
    description:
      "Kostenlose Tools für deine Jobsuche, ohne Konto: Prüfe deinen Lebenslauf und seine Zeilen, gleiche ihn mit einer Stellenanzeige ab und nutze Vorlagen und Beispiele.",
    baseDescription:
      "Kostenlose Tools für deine Jobsuche, ohne Konto: Gleiche deinen Lebenslauf mit einer Stellenanzeige ab und nutze kostenlose Vorlagen und Beispiele nach Beruf.",
  },
  crumb: "Kostenlose Tools",
  eyebrow: "Kein Konto, keine Karte",
  title: "Kostenlose Tools für",
  titleEm: "deine Jobsuche",
  intro:
    "Prüfe deinen Lebenslauf, teste seine Zeilen und gleiche ihn mit einer Stellenanzeige ab. Die Tools auf dieser Seite funktionieren ohne Konto und ohne Karte.",
  baseIntro:
    "Gleiche deinen Lebenslauf mit einer Stellenanzeige ab und nutze kostenlose Vorlagen und Beispiele. Die Tools auf dieser Seite funktionieren ohne Konto und ohne Karte.",
  seekersTitle: "Für Jobsuchende",
  hiringTitle: "Für Gründer und Recruiting-Teams",
  comesWith: "Gehört zu {pro}",
  tools: {
    resumeChecker: {
      name: "Lebenslauf-Check",
      text: "Lade deinen Lebenslauf hoch und sieh den Text, den Bewerbungssoftware daraus liest, mit einem klaren Grund für jedes Problem.",
    },
    bulletChecker: {
      name: "Zeilen-Check für den Lebenslauf",
      text: "Füge deine Lebenslaufzeilen ein und sieh, welche schwach beginnen, keine Zahl oder kein Ergebnis haben oder zu lang sind.",
    },
    aiResumeCheck: {
      name: "Klingt mein Lebenslauf nach KI?",
      text: "Füge deinen Lebenslauf ein und finde die Wörter und Muster, die nach Chatbot klingen, jeweils mit Begründung.",
    },
    jobMatch: {
      name: "Job-Abgleich",
      text: "Füge deinen Lebenslauf und eine Stellenanzeige oder ihren Link ein und sieh, welche Fähigkeiten der Anzeige dein Lebenslauf zeigt.",
    },
    resumeTemplates: {
      name: "Lebenslauf-Vorlagen",
      text: "{freeFormats} lädst du kostenlos als PDF herunter, ohne Konto. Die anderen {proCount} Formate gehören zu {pro}.",
    },
    resumeExamples: {
      name: "Lebenslauf-Beispiele",
      text: "{count} vollständige Lebenslauf-Beispiele nach Beruf, jedes mit stärkeren Zeilen, Fähigkeiten und typischen Fehlern.",
    },
    salaryCalculator: {
      name: "Gehalt-in-Stundenlohn-Rechner",
      text: "Rechne ein Jahresgehalt in Stunden-, Wochen- oder Monatslohn um, oder einen Stundenlohn in ein Gehalt, mit deinen eigenen Stunden.",
    },
    resignationLetter: {
      name: "Kündigungsschreiben-Generator",
      text: "Gib Stelle, Firma und letzten Arbeitstag ein, wähle einen Ton und kopiere ein kurzes, höfliches Kündigungsschreiben.",
    },
    twoWeeksNotice: {
      name: "Kündigungsschreiben mit Frist",
      text: "Der letzte Tag steht schon zwei Wochen voraus: wähle einen Ton und kopiere ein kurzes, höfliches Kündigungsschreiben.",
    },
    noticePeriod: {
      name: "Kündigungsfrist-Rechner",
      text: "Gib den Tag deiner Kündigung und deine Frist ein und sieh deinen letzten Arbeitstag und die verbleibenden Arbeitstage.",
    },
    interviewEmail: {
      name: "E-Mails nach dem Vorstellungsgespräch",
      text: "Schreib ein Dankeschön nach dem Gespräch, eine Nachfrage, wenn nichts kommt, oder eine Statusanfrage zu deiner Bewerbung.",
    },
    scamCheck: {
      name: "Ist dieser Job ein Betrug?",
      text: "Füge eine Stellenanzeige oder Recruiter-Nachricht ein und sieh die Warnzeichen falscher Jobs und was du vor einer Antwort prüfen solltest.",
    },
    jobPostChecker: {
      name: "Stellenanzeigen-Check",
      text: "Füge eine Stellenanzeige ein und sieh, wie die verlangte Erfahrung und die Fähigkeiten im Vergleich zu ähnlichen offenen Stellen abschneiden.",
    },
    hiringSignals: {
      name: "Einstellungssignale",
      text: "Sieh, welche Firmen gerade für eine Rolle oder Fähigkeit einstellen, gezählt auf ihren eigenen Karriereseiten.",
    },
  },
  chrome: {
    title: "Otto für Chrome",
    intro:
      "Otto prüft Stellenanzeigen gegen deinen Lebenslauf, direkt auf der Seite, auf der du sie liest.",
    free: "Kostenlos: das Otto-Abzeichen auf jeder Stellenanzeige, der Abgleich der Fähigkeiten und Speichern auf deinem Board.",
    pro: "Mit {pro} und {max}: der Check der Arbeitserlaubnis, Mit Otto ausfüllen, das Bewerbungsformulare aus deinem Lebenslauf ausfüllt, und Mit Otto entwerfen, das Antworten auf ihre Fragen schreibt.",
    submit: "Otto drückt nie auf Absenden. Du prüfst jedes Formular und schickst es selbst ab.",
    account: "Braucht ein kostenloses {brand}-Konto.",
    cta: "Zu Chrome hinzufügen",
    soon: "Bald im Chrome Web Store.",
    newTab: "(öffnet in einem neuen Tab)",
    summary:
      "Eine Chrome-Erweiterung, die Stellenanzeigen direkt auf der Seite gegen deinen Lebenslauf prüft. Abzeichen, Abgleich und Speichern sind kostenlos; der Check der Arbeitserlaubnis, Mit Otto ausfüllen und Mit Otto entwerfen gehören zu {pro} und {max}.",
  },
  mcp: {
    title: "Otto Jobs in Claude und ChatGPT",
    intro:
      "Otto Jobs ist ein kostenloser Connector für KI-Assistenten, der nur liest. Frag in einfachen Worten nach offenen Stellen, und jede Antwort verlinkt die Original-Anzeige. Ohne Anmeldung.",
    url: "Server-URL",
    claude: {
      one: "Öffne die Einstellungen, dann Connectors, und wähle „Add custom connector“.",
      two: "Füge die Server-URL ein und lass die Authentifizierung leer.",
      three: "Schalte ihn in einem Chat über das Menü + unter Connectors ein.",
      team: "Bei einem Team- oder Enterprise-Plan fügt ihn ein Owner hinzu.",
    },
    claudeCode: "Führe in Claude Code aus:",
    chatgpt: {
      one: "Öffne chatgpt.com/plugins, wähle + und dann „Add custom MCP server“.",
      two: "Füge die Server-URL ein und wähle keine Authentifizierung.",
      three: "Wähle „Create as a plugin“.",
      plans: "ChatGPT sagt nicht, welche Pläne eigene Server erlauben.",
    },
    never:
      "Es zeigt nie Stellenbeschreibungen: Jedes Ergebnis nennt seine Quelle und verlinkt die Original-Anzeige.",
    listed: "Gelistet bei",
  },
  faqTitle: "Fragen",
  faq: {
    account: {
      question: "Brauche ich für diese Tools ein Konto?",
      answer:
        "Nein. Die Tools auf dieser Seite funktionieren ohne Konto und ohne Karte, außer den mit {pro} markierten. Otto für Chrome braucht ein kostenloses Konto.",
    },
    score: {
      question: "Geben die Tools meinem Lebenslauf eine Punktzahl?",
      answer:
        "Nein. Jeder Check nennt einen klaren Grund statt einer Zahl von 100, und keiner kann ein Vorstellungsgespräch versprechen.",
    },
    mcp: {
      question: "Was macht Otto Jobs in Claude oder ChatGPT?",
      answer:
        "Es durchsucht die offenen Stellen auf Otto nach Titel, Fähigkeit, Firma oder Ort und liefert die neuesten Treffer mit Links zu den Original-Anzeigen. Es liest nur und braucht keine Anmeldung.",
    },
  },
} satisfies Translation<Messages["freeTools"]>;
