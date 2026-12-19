import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  tip: {
    position: "{position} de {total}",
    skip: "Pular dicas",
    back: "Voltar",
    next: "Próxima",
    done: "Entendi",
  },
  studio: {
    "read-text": {
      title: "O que o software de recrutamento lê",
      body: "Este é seu arquivo do jeito que o software de recrutamento lê. O que falta aqui também falta para os recrutadores.",
    },
    "fix-with-otto": {
      title: "Ajuste uma linha com o Otto",
      body: "As etiquetas mostram as linhas que precisam melhorar. Eu peço os fatos e reescrevo. Nunca invento números.",
    },
    tailor: {
      title: "Personalize para uma vaga",
      body: "Cole o link de uma vaga. Eu mostro o que ela pede e ajudo a adicionar o que você realmente tem.",
    },
    download: {
      title: "Baixe grátis",
      body: "Seu PDF é grátis, sempre. Depois eu confiro de novo para mostrar o que mudou.",
    },
  },
} satisfies Translation<Messages["onboarding"]>;
