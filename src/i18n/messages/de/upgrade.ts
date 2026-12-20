import type { Messages } from "..";
import type { Translation } from "../../types";

// The upgrade and add-credit dialogs, in German.
export default {
  otto: {
    pitch:
      "Alle passenden Jobs, „Mit Otto ausfüllen“ für Formulare und jeden Monat mehr Hilfe von Otto.",
    billingOff:
      "Zahlungen sind noch nicht aktiv, aber du kannst uns trotzdem wegen eines Tarifs schreiben.",
    biggest: "Du hast {plan}, den größten Tarif hier. Schreib uns, wenn du mehr brauchst.",
    hasMore: "{line} {plan} hat mehr.",
  },
  title: {
    reached: {
      month: "Limit für diesen Monat erreicht",
      trial: "Limit für diese Testphase erreicht",
    },
    onPlan: "Du hast {plan}",
    updateCard: "Karte aktualisieren",
    upgradeTo: "Upgrade auf {plan}",
    trial: "Teste {plan} {days} Tage lang",
  },
  resets: "Es wird {when} zurückgesetzt. Brauchst du vorher mehr? Schreib uns.",
  resetsCredit:
    "Es wird {when} zurückgesetzt. Brauchst du vorher mehr? Lade Guthaben auf oder schreib uns.",
  inPlace: "Dein Abo ändert sich direkt: Du zahlst nur die Differenz, nie doppelt.",
  creditFrom: "Oder lade Guthaben ab {min} auf: {buys}.",
  balance: "Dein Guthaben: {balance}.",
  replace:
    "Oder ersetze „{title}“ durch den neuen. Der alte bleibt {days} Tage unter Zuletzt gelöscht, nur in diesem Browser.",
  buttons: {
    addCredit: "Guthaben aufladen",
    replace: "Ersetzen",
    notNow: "Nicht jetzt",
    close: "Schließen",
    emailUs: "Schreib uns",
    back: "Zurück",
    manageBilling: "Zahlung verwalten",
  },
  toast: {
    alreadyOn: "Du hast schon {plan}.",
    backOn: "Du hast {plan}. Machen wir da weiter, wo du warst.",
  },
  trial: {
    notice: "{plan} startet jetzt und deine {trialPlan}-Testphase endet. {charge}",
    charge:
      "Du zahlst sofort {price} (plus ggf. Steuern) mit deiner hinterlegten Karte. Die {trial} für die Testphase werden nicht angerechnet.",
    paymentIssue:
      "Deine letzte Zahlung ist nicht durchgegangen, darum hast du vorerst Free. Aktualisiere deine Karte unter Zahlung verwalten, um deinen Tarif zurückzubekommen.",
    resumeTrial:
      "Deine Testphase ist zur Beendigung vorgemerkt. Setz sie unter Zahlung verwalten fort und starte dann {plan}.",
    resumePlan:
      "Dein Tarif ist zur Beendigung vorgemerkt. Setz ihn unter Zahlung verwalten fort, um den Tarif zu wechseln.",
  },
  offer: {
    howLong: "Wie lange brauchst du es?",
    perWeek: "Etwa {price} pro Woche",
    suggested: "Empfohlen",
    intervals: { "2week": "2 Wochen", month: "1 Monat", "3month": "3 Monate" },
    per: { "2week": "/2 Wochen", month: "/Monat", "3month": "/3 Monate" },
    save: "{amount} gespart",
    // Under the plan picker's button.
    noCommitment: {
      trial: "Keine Bindung. Jederzeit vor Ende der Testphase kündbar.",
      plan: "Keine Bindung. Jederzeit in deinem Konto kündbar.",
    },
    highlight: {
      month: "{count} {label} pro Monat",
      trial: "{count} {label} in der Testphase",
    },
    labels: {
      fix: "Zeilenkorrekturen",
      tailor: "angepasste Versionen",
      letter: "Anschreiben und Antworten",
      import: "KI-Lesungen eines hochgeladenen Lebenslaufs",
      draft: "Entwürfe mit Otto",
    },
    // What the plan gives, above the lengths.
    gets: "Das bekommst du mit {plan}",
    proPoints: {
      tailor: "Otto passt deinen Lebenslauf an jeden Job an und schreibt Anschreiben",
      apply:
        "„Mit Otto ausfüllen“ füllt Bewerbungsformulare aus, und „Mit Otto entwerfen“ schreibt die Antworten",
      jobs: "Offene Jobs passend zu deinem Lebenslauf, mit Filtern und gespeicherten Jobs",
      links: "Der Bewerbungslink zu jedem Job",
    },
    tryPlan: "Teste {plan} {days} Tage lang für {price}",
    upgradeTo: "Upgrade auf {plan}",
    startNow: "{plan} jetzt starten",
    trialThen: "Danach {planPrice} {perInterval}.",
    perInterval: { "2week": "alle 2 Wochen", month: "pro Monat", "3month": "alle 3 Monate" },
    endsTrial: "Beendet heute deine {trialPlan}-Testphase und startet {plan} für {priceLabel}.",
  },
  billing: {
    testMode: "Testmodus",
    mockPlan: "Keine echte Zahlung. Dein Tarif wechselt sofort.",
    offTitle: "Zahlungen sind noch nicht aktiv",
    off: "Du willst jetzt einen bezahlten Tarif? Schreib an <link>{email}</link>, dann richten wir ihn ein.",
  },
  credit: {
    title: "Guthaben aufladen",
    description:
      "Wird nur genutzt, wenn das Kontingent eines Monats aufgebraucht ist. Es verfällt nie, solange dein Konto besteht.",
    amount: "Betrag",
    other: "Anderer",
    amountLabel: "Betrag in Dollar",
    hint: "Ganze Dollar, {min} bis {max}.",
    add: "{amount} aufladen",
    pick: "Wähl einen Betrag in ganzen Dollar von {min} bis {max}.",
    room: "Dein Guthaben fasst bis zu {cap}, du kannst also jetzt bis zu {room} aufladen.",
    full: "Dein Guthaben fasst bis zu {cap}. Nutze erst etwas davon, dann lade mehr auf.",
    failed: "Guthaben konnte nicht aufgeladen werden",
    balanceNow: "Dein Guthaben jetzt: {balance}.",
    mock: "Keine echte Zahlung. Das Guthaben wird sofort gutgeschrieben.",
    tax: "Zzgl. ggf. Steuern an der Kasse. Im Voraus bezahlt und nach Nutzung nicht erstattbar.",
    buys: "{usd} = {list}",
    item: "{count} {label}",
    labels: {
      tailor: "angepasste Versionen",
      letter: "Anschreiben",
      fix: "Zeilenkorrekturen",
      import: "KI-Lebenslauf-Lesungen",
      draft: "Entwürfe mit Otto",
    },
  },
} satisfies Translation<Messages["upgrade"]>;
