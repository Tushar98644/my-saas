import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cta: {
    check: "Lebenslauf hinzufügen",
    continueWith: "Weiter mit {title}",
  },
  footer: {
    tagline: "Deine ganze Jobsuche an einem Ort. Otto entwirft. Du entscheidest.",
    groups: {
      explore: "Entdecken",
      company: "Unternehmen",
    },
    links: {
      chrome: "Otto für Chrome",
      resumeChecker: "Lebenslauf-Checker",
      connector: "Otto Jobs Connector",
      about: "Über uns",
      contact: "Kontakt",
    },
  },
} satisfies Translation<Messages["homeClose"]>;
