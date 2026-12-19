import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  signOff: "{mascot} von {brand}",
  linkLine: "{label}: {url}",
  unsubscribe: "Abmelden",
  unsubscribeLine: "Mit einem Klick abmelden: {url}",
  emailSettings: "E-Mail-Einstellungen",
  signInCode: {
    subject: "Dein Otto-Sensei-Code: {token}",
    lead: "Dein Code für Otto Sensei lautet",
    expires: "Er läuft in 10 Minuten ab.",
    ignore: "Wenn du ihn nicht angefordert hast, kannst du diese E-Mail ignorieren.",
  },
  trialEnding: {
    subject: "Deine {plan}-Testphase endet am {day}",
    at: "{day} um {time}",
    price: {
      "2week": "{price}/2 Wochen",
      month: "{price} pro Monat",
      "3month": "{price}/3 Monate",
    },
    lead: "Kurzer Hinweis: Deine {plan}-Testphase endet am {when}.",
    charge:
      "Danach kostet {plan} {price} (in US-Dollar, zuzüglich Sales Tax oder Mehrwertsteuer an deinem Wohnort), bis du kündigst. Wenn du {plan} behalten möchtest, musst du nichts tun.",
    cancel:
      "Wenn du nicht weitermachen möchtest, kannst du jederzeit vorher auf deiner Kontoseite kündigen, und dir wird nichts weiter berechnet.",
    account: "Dein Konto",
    button: "Zu deinem Konto",
    footer:
      "Du bekommst diese E-Mail, weil deine {plan}-Testphase bald endet. Es ist ein Abrechnungshinweis, deshalb kommt er auch, wenn Erinnerungs-E-Mails aus sind.",
  },
  processorNotice: {
    subject: "Dodo Payments nimmt ab dem {day} die Zahlungen für {brand} an",
    intro:
      "Ein kurzer Hinweis zu Zahlungen: Dodo Payments übernimmt jetzt den Bezahlvorgang für {brand} anstelle von Paddle und nimmt ab dem {day} echte Zahlungen an.",
    reseller:
      "Dodo Payments ist unser Online-Wiederverkäufer und Merchant of Record. Dodo Payments nimmt die Zahlung an, wenn du einen Tarif kaufst, und kümmert sich um Belege, Sales Tax oder Mehrwertsteuer, Erstattungen und Abrechnungssupport.",
    data: "Wenn du einen Bezahlvorgang startest, senden wir Dodo Payments die E-Mail-Adresse deines Kontos, unsere zufällige ID für dein Konto und den gewählten Tarif, also dieselben Angaben, die Paddle bisher bekam. Dodo Payments verarbeitet deine Zahlungsdaten nach seiner eigenen Datenschutzerklärung.",
    nothing:
      "Du musst nichts tun. Alles, was du in {brand} erstellt hast, bleibt, wie es ist, und unsere Preise ändern sich nicht.",
    updated:
      "Wir haben unsere AGB, Datenschutzerklärung und Erstattungsseite entsprechend aktualisiert:",
    terms: "AGB",
    privacy: "Datenschutzerklärung",
    refunds: "Erstattungen",
    questions: "Fragen? Schreib an {email}.",
    footer:
      "Du bekommst diese E-Mail, weil du ein Konto bei {brand} hast. Es ist ein einmaliger Hinweis zu einer Änderung unserer AGB und Datenschutzerklärung, deshalb kommt er auch, wenn andere E-Mails aus sind.",
  },
  unsubscribePage: {
    title: "Abmelden",
    invalid: "Dieser Link ist nicht mehr gültig. Otto verschickt diese E-Mails nicht mehr.",
    failed: "Diese E-Mails konnten nicht abgeschaltet werden. Bitte versuch es noch einmal.",
    lists: {
      reminders: {
        name: "Erinnerungs-E-Mails zum Nachfassen",
        ask: "Erinnerungs-E-Mails zum Nachfassen abschalten? Deine Nachfass-Daten bleiben auf deinem Bewerbungsboard.",
        press: "Erinnerungs-E-Mails abschalten",
        done: "Erledigt. Du bekommst keine Erinnerungs-E-Mails zum Nachfassen mehr. Deine Nachfass-Daten bleiben auf deinem Bewerbungsboard.",
      },
      jobs: {
        name: "Die wöchentliche Jobs-E-Mail",
        ask: "Die wöchentliche E-Mail zu neuen Jobs, die zu deinem Lebenslauf passen, stoppen? Der Tab Jobs zeigt sie weiterhin.",
        press: "Wöchentliche E-Mail stoppen",
        done: "Erledigt. Du bekommst die wöchentliche Jobs-E-Mail nicht mehr. Neue Treffer erscheinen im Tab „Jobs“.",
      },
      tips: {
        name: "Tipps und Erinnerungen",
        ask: "Tipps- und Erinnerungs-E-Mails stoppen, etwa den Hinweis, wenn die Zeilenkorrekturen von Free zurück sind? Abrechnungshinweise zu einer Testphase kommen weiterhin.",
        press: "Tipps und Erinnerungen stoppen",
        done: "Erledigt. Du bekommst keine Tipps- und Erinnerungs-E-Mails mehr.",
      },
      views: {
        name: "Aufrufe-E-Mails",
        ask: "Aufrufe-E-Mails stoppen? Otto verschickt sie nicht mehr.",
        press: "Aufrufe-E-Mails stoppen",
        done: "Erledigt. Du bekommst keine Aufrufe-E-Mails mehr.",
      },
      career: {
        name: "E-Mails zum Karrieretagebuch",
        ask: "E-Mails zum Karrieretagebuch stoppen? Otto verschickt sie nicht mehr.",
        press: "Tagebuch-E-Mails stoppen",
        done: "Erledigt. Du bekommst keine E-Mails zum Karrieretagebuch.",
      },
      updates: {
        name: "E-Mails mit passenden Jobs",
        ask: "Die wöchentliche E-Mail mit passenden Jobs und Ottos gelegentliche Hinweise stoppen? Deine Treffer bleiben unter Jobs.",
        press: "Diese E-Mails stoppen",
        done: "Erledigt. Du bekommst diese E-Mails nicht mehr. In deinen Kontoeinstellungen kannst du sie wieder einschalten.",
      },
    },
  },
  // The optional emails, only for accounts that opted in (lib/notifications/updates-emails.ts).
  updates: {
    reason: "Du bekommst diese E-Mail, weil du {brand} gebeten hast, dir neue Treffer zu schicken.",
    trial: "Teste Pro {days} Tage für {price}",
    weekly: {
      subject: {
        one: "Ein neuer Job passt diese Woche zu dir",
        other: "{count} neue Jobs passen diese Woche zu dir",
      },
      lead: {
        one: "Ein Job, der diese Woche ausgeschrieben wurde, passt zu deinem Lebenslauf.",
        other: "{count} Jobs, die diese Woche ausgeschrieben wurden, passen zu deinem Lebenslauf.",
      },
      closest: { one: "Hier ist der beste Treffer.", other: "Hier sind die {count} besten." },
      more: {
        one: "+{count} weiterer Treffer mit Pro.",
        other: "+{count} weitere Treffer mit Pro.",
      },
      tailor: "Lebenslauf anpassen",
      post: "Zur Stellenanzeige",
      remote: "Remote",
      button: "Deine Treffer ansehen",
    },
    january: {
      subject: "Im Januar wird so viel nach Jobs gesucht wie sonst nie",
      lead: "Nach den Feiertagen wird wieder eingestellt, und in dieser Woche fangen die meisten mit der Suche an.",
      here: "Hier sind gerade deine besten Treffer.",
      none: "Öffne Jobs und sieh dir an, was heute zu deinem Lebenslauf passt.",
      button: "Deine Treffer ansehen",
    },
  },
  jobs: {
    title: {
      one: "{count} neuer Treffer diese Woche",
      other: "{count} neue Treffer diese Woche",
    },
    job: "{title} bei {company}",
    andMore: "{names} und {count} weitere.",
    pair: "{first} und {second}.",
    single: "{name}.",
    free: "Mit Free zeigt Jobs nur deine besten Treffer.",
    alert: { one: "{count} neuer Job für „{name}“", other: "{count} neue Jobs für „{name}“" },
  },
  companyAlerts: {
    confirm: {
      subject: "Bestätige deine E-Mails zu Jobs bei {company}",
      lead: "Tippe auf den Button, dann schreiben wir dir, wenn {company} neue Jobs ausschreibt, höchstens einmal am Tag.",
      ignore: "Du hast das nicht angefordert? Ignoriere diese E-Mail, dann kommt nichts mehr.",
      button: "Bestätigen",
      reason:
        "Du bekommst diese E-Mail, weil diese Adresse auf der Seite mit Jobs bei {company} von {brand} eingegeben wurde.",
    },
    digest: {
      subject: {
        one: "{count} neuer Job bei {company}",
        other: "{count} neue Jobs bei {company}",
      },
      subjectMany: {
        one: "{count} neuer Job bei Unternehmen, denen du folgst",
        other: "{count} neue Jobs bei Unternehmen, denen du folgst",
      },
      lead: "Neu seit der letzten E-Mail. Prüf vor der Bewerbung, wie gut dein Lebenslauf passt.",
      match: "Passt die Stelle zu dir?",
      post: "Zur Anzeige",
      remote: "Remote",
      button: "Alle Jobs bei {company}",
      reason:
        "Du bekommst diese E-Mail, weil du {brand} gebeten hast, dir neue Jobs bei diesen Unternehmen zu schicken.",
    },
    page: {
      confirmTitle: "Job-E-Mails bestätigen",
      confirmAsk:
        "Eine E-Mail bekommen, wenn {company} neue Jobs ausschreibt, höchstens einmal am Tag?",
      confirmPress: "Ja, schreibt mir",
      confirmDone: "Erledigt. Wir schreiben dir, wenn {company} neue Jobs ausschreibt.",
      stopTitle: "Job-E-Mails abbestellen",
      stopAsk: "Alle E-Mails zu Jobs bei Unternehmen an diese Adresse abbestellen?",
      stopPress: "Abbestellen",
      stopDone: "Erledigt. Du bekommst von uns keine E-Mails zu Jobs bei Unternehmen mehr.",
      invalid: "Dieser Link gilt nicht mehr.",
      failed: "Da ist etwas schiefgelaufen. Bitte versuch es noch einmal.",
    },
  },
} satisfies Translation<Messages["emails"]>;
