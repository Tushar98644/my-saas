import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cta: {
    check: "Adicionar meu currículo",
    continueWith: "Continuar com {title}",
  },
  footer: {
    tagline: "Toda a sua busca de emprego em um só lugar. O Otto rascunha. Você decide.",
    groups: {
      explore: "Explorar",
      company: "Empresa",
    },
    links: {
      chrome: "Otto para Chrome",
      resumeChecker: "Verificador de currículo",
      connector: "Conector Otto Jobs",
      about: "Sobre",
      contact: "Contato",
    },
  },
} satisfies Translation<Messages["homeClose"]>;
