import type { Messages } from "..";
import type { Translation } from "../../types";

// The Companies page and its filters, in German.
export default {
  h1: "Unternehmen, die gerade einstellen",
  lede: "Jedes Unternehmen hier hat heute offene Jobs, übernommen von der eigenen Karriereseite. Öffne eines und sieh alle seine Jobs, wo es einstellt und wie schnell.",
  find: "Unternehmen nach Namen suchen",
  label: "Unternehmen",
  sort: {
    jobs: "Meiste offene Jobs",
    new: "Meiste neue diese Woche",
    pay: "Höchstes übliches Gehalt",
    name: "A bis Z",
  },
  startup: "Start-up",
  countries: {
    one: "{count} Land",
    other: "{count} Länder",
  },
  none: "Keine",
  unitNew: "diese Woche",
  unitRemote: "remote",
  head: {
    company: "Unternehmen",
    mostly: "Stellt vor allem ein für",
    matching: "Passende Jobs",
    open: "Offene Jobs",
    pay: "Übliches Gehalt",
  },
  count: {
    one: "<b>{count}</b> Unternehmen",
    other: "<b>{count}</b> Unternehmen",
  },
  failed:
    "Die Unternehmen wurden nicht geladen. Lad die Seite neu, um es noch einmal zu versuchen.",
  noName: "Heute gibt es hier kein Unternehmen mit diesem Namen.",
  noFilters: "Heute erfüllt kein Unternehmen all diese Filter.",
  every: "Alle Unternehmen zeigen",
  showing: "{shown} von {total} angezeigt",
  more: "Mehr Unternehmen zeigen",
  show: {
    one: "{count} Unternehmen zeigen",
    other: "{count} Unternehmen zeigen",
  },
  showAny: "Unternehmen zeigen",
  hiringFor: "Stellt ein für",
  week: "Neue Jobs diese Woche",
  visa: "Visa-Sponsoring",
  size: {
    "1-10": "1 bis 10",
    "11-50": "11 bis 50",
    "51-200": "51 bis 200",
    "201": "Mehr als 200",
  },
  sizeJobs: "{size} offene Jobs",
} satisfies Translation<Messages["boardCompanies"]>;
