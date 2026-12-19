import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  meta: { title: "Konto" },
  heading: "Dein Konto",
  skeleton: {
    loading: "Dein Konto wird geladen…",
    stillLoading: "Lädt immer noch?",
    reload: "Seite neu laden",
  },
  tryAgain: "Erneut versuchen",
  checkConnection: "Prüf deine Verbindung und versuch es noch einmal.",
  saveFailed: "Konnte nicht gespeichert werden",
  copied: "Kopiert",
  view: {
    loadFailed: "Dein Konto konnte nicht geladen werden",
    settingUp: "Dein {plan}-Tarif wird eingerichtet",
    settingUpNew: "Dein neuer Tarif wird eingerichtet",
    checkout: "Weiter zur Zahlung für {plan}",
    signIn: "Anmelden",
  },
  arrival: {
    thanks: "Danke fürs Upgrade!",
    thanksDetail: "Dein Upgrade kann eine Minute brauchen, bis es erscheint.",
    cancelled: "Zahlung abgebrochen",
    nothingCharged: "Es wurde nichts berechnet.",
    credit: "Danke! Dein Guthaben ist unterwegs.",
    creditDetail: "Es kann eine Minute dauern, bis es hier erscheint.",
    goBack: "Zurück",
    testMode: "Testmodus: Du bist wieder bei Free.",
  },
  tabs: {
    label: "Konto",
    plan: "Tarif & Zahlung",
    preferences: "Einstellungen",
    profile: "Profil",
    // Under each tab's name in the side menu, from lg up.
    about: {
      plan: "Dein Tarif, Nutzung und Zahlungen",
      preferences: "Jobsuche und E-Mails",
      profile: "Deine Angaben und Daten",
    },
  },
  plan: {
    eyebrow: "Dein Tarif",
    srTitle: "Dein Tarif: ",
    pills: {
      current: "Aktueller Tarif",
      failed: "Zahlung fehlgeschlagen",
      ends: "Endet am {day}",
      trialLeft: "Testphase · {left}",
      trial: "Testphase",
      active: "Aktiv",
      setToEnd: "Endet bald",
    },
    endsToday: "endet heute",
    daysLeft: { one: "noch {count} Tag", other: "noch {count} Tage" },
    per: { "2week": "/2 Wochen", month: "/Monat", "3month": "/3 Monate" },
    nothingMore: "Nichts mehr zu zahlen",
    from: "ab {day}",
    until: "bis {day}",
    renews: "verlängert sich am {day}",
    heldTitle: "Deine letzte Zahlung ist nicht durchgegangen",
    heldDetail:
      "Du bist vorerst bei Free. Aktualisier deine Karte, um deinen Tarif zurückzubekommen.",
    held: "{title}. {detail}",
    free: "Free hat {fixes} Zeilenkorrekturen und {tailors} angepasste Versionen im Monat.",
    tryPro: "Teste {pro}: {trial}",
    trialSentence: {
      month: "{price} für {days} Tage, danach {plan} pro Monat.",
    },
    trialEnding:
      "Deine Testphase endet am {day} und {name} startet nicht, du zahlst also nichts mehr.",
    trialStarts: {
      "2week":
        "Du hast {trial} für die Testphase bezahlt. Am {day} startet {name} für {price} alle 2 Wochen. Wir erinnern dich am Tag davor.",
      month:
        "Du hast {trial} für die Testphase bezahlt. Am {day} startet {name} für {price} pro Monat. Wir erinnern dich am Tag davor.",
      "3month":
        "Du hast {trial} für die Testphase bezahlt. Am {day} startet {name} für {price} alle 3 Monate. Wir erinnern dich am Tag davor.",
    },
    endsOn:
      "Dein Tarif endet am {day}, dann wechselt dein Konto zu Free. Dir wird nichts mehr berechnet.",
    setToEnd:
      "Dein Tarif ist zur Beendigung vorgemerkt, dann wechselt dein Konto zu Free. Dir wird nichts mehr berechnet.",
    renewsOn: {
      "2week":
        "Dein Tarif verlängert sich am {day} für {price} alle 2 Wochen. Du kannst bis dahin jederzeit kündigen.",
      month:
        "Dein Tarif verlängert sich am {day} für {price} pro Monat. Du kannst bis dahin jederzeit kündigen.",
      "3month":
        "Dein Tarif verlängert sich am {day} für {price} alle 3 Monate. Du kannst bis dahin jederzeit kündigen.",
    },
    renewsEach: {
      "2week": "Dein Tarif verlängert sich alle 2 Wochen für {price}. Jederzeit kündbar.",
      month: "Dein Tarif verlängert sich jeden Monat für {price} pro Monat. Jederzeit kündbar.",
      "3month": "Dein Tarif verlängert sich alle 3 Monate für {price}. Jederzeit kündbar.",
    },
    longer: "Alle 3 Monate zahlen: {price} für 3 Monate.",
    longerSaves: "Alle 3 Monate zahlen: {price}, {saved} weniger als monatlich.",
    how: {
      trial:
        "Ein Tarif kann seine Laufzeit nicht mitten im Zeitraum ändern. Kündige deine Testphase und wähl nach ihrem Ende auf der Preisseite 3 Monate.",
      trialBefore:
        "Ein Tarif kann seine Laufzeit nicht mitten im Zeitraum ändern. Kündige deine Testphase vor dem {day} und wähl nach ihrem Ende auf der Preisseite 3 Monate.",
      paid: "Ein Tarif kann seine Laufzeit nicht mitten im Zeitraum ändern. Kündige und wähl nach dem Ende deines aktuellen Zeitraums auf der Preisseite 3 Monate.",
      paidBefore:
        "Ein Tarif kann seine Laufzeit nicht mitten im Zeitraum ändern. Kündige vor dem {day} und wähl nach dem Ende deines aktuellen Zeitraums auf der Preisseite 3 Monate.",
    },
    updateCard: "Karte aktualisieren",
    howToSwitch: "So wechselst du",
    testMode: "Testmodus",
    testModeLine: "Kündigen oder Karte aktualisieren bringt dich zurück zu Free.",
    compare: "Tarife vergleichen",
    tryFor: "{plan} für {price} testen",
    upgradeTo: "Upgrade auf {plan}",
    resumeTrial: "Testphase fortsetzen",
    resumePlan: "Tarif fortsetzen",
    change: "Tarif ändern",
    cancelTrial: "Testphase kündigen",
    cancelPlan: "Tarif kündigen",
  },
  usage: {
    title: "Nutzung",
    meters: {
      tailor: "Angepasste Versionen",
      letter: "Anschreiben und Antworten",
      fix: "Zeilenkorrekturen",
      import: "KI-Lebenslaufanalysen",
      draft: "Entwürfe mit Otto",
    },
    trialEnds: "Diese Testphase · endet am {day}",
    trial: "Diese Testphase",
    monthResets: "Dieser Monat · zurückgesetzt am {day}",
    month: "Dieser Monat",
    allUsed: "Vorerst alles aufgebraucht.",
    allUsedTrial: "Alles aufgebraucht. Mehr gibt es nach dem Ende der Testphase am {day}.",
    allUsedOn: "Alles aufgebraucht. Mehr gibt es am {day}.",
    used: "{used} von {limit} genutzt",
    of: "von {limit}",
    proOnly: "Anschreiben, KI-Lebenslaufanalysen und mehr Anpassungen gibt es mit {pro}.",
    hideRest: "Andere Limits ausblenden",
    showRest: "Alle Limits zeigen",
    basicReader:
      "Uploads funktionieren auch nach den KI-Analysen weiter, gelesen vom einfachen Leser.",
  },
  credit: {
    title: "Guthaben",
    neverExpires: "Verfällt nie",
    about: {
      one: "etwa {count} angepasste Version",
      other: "etwa {count} angepasste Versionen",
    },
    none: "Noch kein Guthaben",
    usable: "Wird nur genutzt, wenn das Kontingent dieses Monats aufgebraucht ist.",
    waits:
      "Guthaben funktioniert mit {pro}, sobald eine Testphase vorbei ist. Dein Guthaben wartet bis dahin.",
    add: "Guthaben aufladen",
    buys: "{price} = {list}",
    or: "{list} oder {last}",
    from: "{buys}. Ab {min}, in ganzen Dollar.",
    hideHistory: "Guthabenverlauf ausblenden",
    showHistory: "Guthabenverlauf zeigen",
    historyFailed: "Dein Guthabenverlauf konnte nicht geladen werden",
    nothing: "Noch nichts.",
    added: "Guthaben aufgeladen",
    takenBack: "Guthaben nach einer Erstattung zurückgebucht",
    aiHelp: "KI-Hilfe",
    labels: {
      tailor: { one: "{count} angepasste Version", other: "{count} angepasste Versionen" },
      letter: { one: "{count} Anschreiben", other: "{count} Anschreiben" },
      fix: { one: "{count} Zeilenkorrektur", other: "{count} Zeilenkorrekturen" },
      import: { one: "{count} KI-Lebenslaufanalyse", other: "{count} KI-Lebenslaufanalysen" },
      draft: { one: "{count} Entwurf mit Otto", other: "{count} Entwürfe mit Otto" },
    },
  },
  payment: {
    title: "Zahlungsmethode",
    ending: "{brand} mit Endziffern {last4}",
    expires: "Gültig bis {date}",
    lastCard: "Die Karte deiner letzten Zahlung",
    keptBy: "Deine Karte wird bei Dodo Payments gespeichert.",
    merchant:
      "Abgerechnet von Dodo Payments, unserem Merchant of Record. Abbuchungen erscheinen auf deinem Kontoauszug als DODOPAY.",
  },
  history: {
    title: "Rechnungsverlauf",
    loadFailed: "Deine Zahlungen konnten nicht geladen werden",
    none: "Noch keine Zahlungen.",
    date: "Datum",
    item: "Posten",
    amount: "Betrag",
    status: "Status",
    invoice: "Rechnung",
    plusTax: "zzgl. etwaiger Steuern",
    invoiceFailed: "Die Rechnung konnte nicht heruntergeladen werden",
    download: "Rechnung für {item}, {date} herunterladen",
    statuses: {
      paid: "Bezahlt",
      processing: "In Bearbeitung",
      failed: "Fehlgeschlagen",
      refunded: "Erstattet",
      upcoming: "Anstehend",
    },
  },
  status: {
    pickUp: "Da weitermachen, wo du warst",
    dashboard: "Zu deiner Übersicht",
    stillShowing: "Steht da noch {plan}?",
    checkAgain: "Erneut prüfen",
    slowFree:
      "Zahlungen können ein paar Minuten brauchen, bis sie bei uns ankommen. Prüf es gleich noch einmal oder schreib an <link>{email}</link>.",
    slowPaid:
      "Zahlungen können ein paar Minuten brauchen, bis sie bei uns ankommen, also prüf es gleich noch einmal. Wurde deine Karte abgelehnt, bleibst du bei {plan}: Aktualisier unten deine Karte und versuch es noch einmal, oder schreib an <link>{email}</link>.",
    finishing: "Dein Upgrade wird abgeschlossen",
    finishingDetail:
      "Dein Upgrade kann eine Minute brauchen, bis es erscheint. Diese Seite prüft selbst noch einmal.",
  },
  preferences: {
    jobSearch: "Jobsuche",
    jobSearchIntro:
      "Wo du arbeiten kannst und was du suchst, damit Jobs die passenden Stellenanzeigen zuerst zeigt.",
  },
  work: {
    title: "Wo du arbeiten kannst",
    intro:
      "Wo du wohnst, deine Zeitzone und ob du ein Visum brauchst. Jobs markiert Stellenanzeigen, die dich laut eigener Angabe nicht einstellen können, und kann sie ausblenden. Nur du siehst das.",
    loadFailed: "Dein Arbeitsprofil konnte nicht geladen werden",
  },
  lookingFor: {
    title: "Wonach du suchst",
    intro:
      "Die Rolle, das Level und der Ort, die Jobs zuerst zeigt. Aus deinem Lebenslauf geschätzt, bis du wählst.",
    loadFailed: "Deine Suche konnte nicht geladen werden",
    change: "Tipp auf einen Teil, um ihn zu ändern. Wird automatisch gespeichert.",
    pick: "Tipp auf einen Teil, um Rolle und Level zu wählen. Wird automatisch gespeichert.",
  },
  // The switch for optional emails, in the Reminders group (components/notifications/email-updates.tsx).
  emailUpdates: {
    label: "Schick mir jede Woche neue Treffer",
    hint: "Neue Treffer montags und selten ein Tipp, etwa im Januar. Abbestellen geht hier oder in jeder E-Mail.",
    on: "E-Mails mit Treffern sind an.",
    off: "E-Mails mit Treffern sind aus.",
  },
  profile: {
    title: "E-Mail und Anmeldung",
    google:
      "Du meldest dich mit Google oder einem 6-stelligen Code an, der an diese E-Mail geschickt wird. Kein Passwort.",
    code: "Du meldest dich mit einem 6-stelligen Code an, der an diese E-Mail geschickt wird. Kein Passwort.",
    signOut: "Abmelden",
    signOutFailed: "Abmelden hat nicht geklappt",
    signedOut: "Du bist abgemeldet.",
  },
  data: {
    title: "Deine Daten",
    intro:
      "Eine ZIP-Datei mit den Lebensläufen in deinem Konto, deinen Anschreiben, Antworten und Nachrichten und den Jobs, die du verfolgst.",
    download: "Meine Daten herunterladen",
    failed: "Deine Daten konnten nicht heruntergeladen werden",
  },
  deleteAccount: {
    title: "Konto löschen",
    intro:
      "Löscht dein Konto und alles, was darin gespeichert ist. Das lässt sich nicht rückgängig machen.",
    alsoCancels: "Dein Tarif wird damit auch gekündigt.",
    downloadFirst: "Lad deine Daten vorher herunter, wenn du sie behalten willst.",
    failed: "Dein Konto konnte nicht gelöscht werden",
    dialogTitle: "Dein Konto löschen?",
    dialogIntro:
      "Damit werden dein Konto, die darin gesicherten Lebensläufe und dein Nutzungsverlauf gelöscht. Das lässt sich nicht rückgängig machen.",
    cancel: "Abbrechen",
    cancelsPlan: "Dein Tarif wird damit auch gekündigt",
    endsNow: "Dein bezahlter Tarif endet sofort, und dir wird nichts mehr berechnet.",
    credit: "Dein Guthaben von {credit} wird mit entfernt und kann nicht mehr genutzt werden.",
    browser: "In diesem Browser gespeicherte Lebensläufe werden ebenfalls gelöscht.",
    word: "LÖSCHEN",
    type: "Gib <b>{word}</b> ein, um zu bestätigen",
  },
  extension: {
    title: "Chrome-Erweiterung",
    connected:
      "Verbunden seit {date}. Sie gleicht Stellenanzeigen direkt auf der Seite mit deinem Lebenslauf ab und speichert sie auf deinem Board.",
    connectedIn:
      "In {count} Browsern verbunden seit {date}. Sie gleicht Stellenanzeigen direkt auf der Seite mit deinem Lebenslauf ab und speichert sie auf deinem Board.",
    pitch:
      "Sieh, wie gut dein Lebenslauf zu jeder Stellenanzeige passt, speichere Jobs auf deinem Board und füll Bewerbungen mit einem Klick aus.",
    disconnected: "Otto für Chrome ist getrennt",
    everyBrowser: "In jedem Browser, in dem es war.",
    disconnectFailed: "Trennen hat nicht geklappt",
    disconnect: "Trennen",
    soon: "Bald verfügbar",
    soonStore: "Bald im Chrome Web Store.",
    add: "Zu Chrome hinzufügen",
    connect: {
      meta: "Otto-Erweiterung verbinden",
      title: "Otto-Erweiterung verbinden",
      doneTitle: "Otto ist bei deiner Jobsuche dabei",
      intro:
        "Ein Tippen verbindet die Erweiterung mit deinem Konto, damit das Abzeichen Stellenanzeigen mit deinem Lebenslauf abgleichen kann.",
      doneIntro:
        "Öffne eine beliebige Stellenanzeige. Ottos Abzeichen zeigt, wie gut dein Lebenslauf passt und ob du den Job annehmen kannst, bevor du ein Wort liest.",
      checkingAccount: "Dein Konto wird geprüft",
      looking: "Suche nach der Erweiterung",
      connecting: "Wird verbunden",
      missing: "Die Otto-Erweiterung ist noch nicht in diesem Browser",
      added: "Hab ich hinzugefügt",
      missingStore:
        "Füg die Erweiterung zu Chrome hinzu und komm dann zu diesem Tab zurück. Wenn du sie gerade hinzugefügt hast, lad diese Seite neu.",
      missingSoon:
        "Otto für Chrome kommt bald in den Chrome Web Store. Wenn du es schon hast, lad diese Seite neu.",
      failed: "Das hat nicht geklappt",
      tryAgain: "Erneut versuchen",
      connectedAs: "Verbunden als {email}",
      steps: {
        open: {
          title: "Öffne eine Stellenanzeige",
          text: "Ottos Badge zeigt deinen Match von selbst.",
        },
        fill: {
          title: "Starte die Bewerbung",
          text: "Drück auf Mit Otto ausfüllen (Pro). Deine Daten und dein Lebenslauf landen im Formular.",
        },
        send: {
          title: "Prüfen und senden",
          text: "Lies jede Antwort und klick selbst auf Absenden.",
        },
      },
      allSites: {
        title: "Lass Otto auf jeder Jobseite von selbst aufgehen",
        text: "Ein Klick in einem kleinen Otto-Fenster. Danach erscheint Otto bei Stellenanzeigen auf jeder Website und bleibt sonst still.",
        button: "Einschalten",
        on: "Otto geht auf jeder Jobseite von selbst auf.",
      },
      matches: "Deine Job-Matches",
      close: "Diesen Tab schließen",
    },
  },
} satisfies Translation<Messages["account"]>;
