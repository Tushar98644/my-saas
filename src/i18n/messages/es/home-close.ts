import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cta: {
    check: "Añadir mi currículum",
    continueWith: "Seguir con {title}",
  },
  footer: {
    tagline: "Toda tu búsqueda de empleo en un solo lugar. Otto redacta. Tú decides.",
    groups: {
      explore: "Explorar",
      company: "Empresa",
    },
    links: {
      chrome: "Otto para Chrome",
      resumeChecker: "Revisor de currículum",
      connector: "Conector Otto Jobs",
      about: "Acerca de",
      contact: "Contacto",
    },
  },
} satisfies Translation<Messages["homeClose"]>;
