import type { Messages } from "..";
import type { Translation } from "../../types";

// One company's page, and the facts about a company shown beside its jobs, in German.
export default {
  allCompanies: "Alle Unternehmen",
  breadcrumb: "Seitenpfad",
  thisCompany: "diesem Unternehmen",
  showOnly: "Nur {name} zeigen",
  openJobs: {
    one: "Offener Job",
    other: "Offene Jobs",
  },
  newMonth: "Neu in 30 Tagen",
  usualPay: "Übliches Gehalt",
  speed: {
    title: "Wie schnell sie einstellen",
    none: "Keine neuen Jobs in den letzten 30 Tagen.",
    one: "1 neuer Job, diese Woche veröffentlicht.",
    month: {
      one: "<b>{count}</b> neuer Job in den letzten 30 Tagen.",
      other: "<b>{count}</b> neue Jobs in den letzten 30 Tagen.",
    },
    week: {
      one: "<b>{count}</b> neuer Job in den letzten 30 Tagen, davon <b>{week}</b> diese Woche.",
      other: "<b>{count}</b> neue Jobs in den letzten 30 Tagen, davon <b>{week}</b> diese Woche.",
    },
    start: "Vor 30 Tagen",
    today: "Heute",
  },
  workplaces: "Remote oder vor Ort",
  pay: {
    title: "Was sie zahlen",
    few: "Zu wenige dieser Jobs nennen das Gehalt, um eine verlässliche Zahl zu nennen.",
    middle: "pro Jahr, der Median ihrer Stellen",
    half: "Die Hälfte zahlt zwischen <b>{low}</b> und <b>{high}</b>.",
    from: {
      one: "Aus {count} Job mit Gehaltsangabe in {currency}.",
      other: "Aus {count} Jobs mit Gehaltsangabe in {currency}.",
    },
    fromAll: {
      one: "Aus {count} Job, in {currency}.",
      other: "Aus allen {count} Jobs, in {currency}.",
    },
  },
  website: "Website",
  founders: {
    title: "Gründungsteam",
    know: {
      one: "Wir kennen {count} Person, die {company} gegründet hat. Vielleicht gibt es weitere.",
      other:
        "Wir kennen {count} Personen, die {company} gegründet haben. Vielleicht gibt es weitere.",
    },
    see: {
      one: "Ansehen, wer gegründet hat",
      other: "Ansehen, wer gegründet hat",
    },
    pro: "Angaben zum Gründungsteam gehören zu Pro.",
    loading: "Wird geladen…",
    on: "{name} auf {site}",
    profile: "Profil",
  },
  hires: {
    city: "Stellt in {place} ein.",
    country: "Land, in dem eingestellt wird: {place}.",
    countries: {
      one: "Stellt in {count} Land ein: {place}.",
      other: "Stellt in {count} Ländern ein, vor allem: {place}.",
    },
    two: "Stellt in {first} und {second} ein.",
    more: "Stellt in {first}, {second} und anderen Städten ein.",
    remote: "Jeder Job ist remote.",
    onsite: "Jeder Job ist vor Ort.",
  },
  similar: "Unternehmen mit ähnlichen Jobs",
  hireFor: "Wofür sie einstellen",
  hireWhere: "Wo sie einstellen",
  levels: "Stufen",
  gone: {
    title: "Hier gibt es gerade keine offenen Jobs",
    text: "Dieses Unternehmen hat heute keine offenen Jobs bei Otto, oder die Adresse hat sich geändert. Andere stellen für die gleiche Art von Arbeit ein.",
    companies: "Sehen, wer einstellt",
  },
  browse: "Alle Jobs ansehen",
  ofAll: {
    one: "<b>{shown}</b> von {count} Job",
    other: "<b>{shown}</b> von {count} Jobs",
  },
  findLabel: "Jobs bei {company} durchsuchen",
  find: "Diese Jobs durchsuchen",
  failed: "Die Jobs wurden nicht geladen. Lad die Seite neu, um es noch einmal zu versuchen.",
  none: {
    words: "Kein Job bei {company} passt zu „{words}“.",
    both: "Kein Job bei {company} passt mit diesen Filtern zu „{words}“.",
    filters: "Kein Job bei {company} passt zu diesen Filtern.",
    all: {
      one: "{count} Job zeigen",
      other: "Alle {count} Jobs zeigen",
    },
  },
} satisfies Translation<Messages["boardCompany"]>;
