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
  dashboard: {
    setup: {
      title: "A seguir",
      none: "O que fazer agora, do mais importante para o menos. Cada linha some quando você termina.",
      steps: {
        one: "Currículo, cargo e lugar, a extensão e suas vagas compatíveis. Sua {count} etapa se marca sozinha.",
        other:
          "Currículo, cargo e lugar, a extensão e suas vagas compatíveis. Suas {count} etapas se marcam sozinhas.",
      },
    },
    matches: {
      title: "Suas novas vagas compatíveis",
      body: "Vagas que combinam com seu currículo, as melhores primeiro. O Otto busca novas todos os dias.",
    },
    extension: {
      title: "A extensão do Chrome",
      body: "Ela mostra sua compatibilidade em qualquer vaga. Depois o Preencher com o Otto completa a candidatura.",
    },
    jobs: {
      title: "Vagas para você",
      body: "Vagas abertas dos sites das empresas, ordenadas pelo quanto cada uma combina com seu currículo.",
    },
    applications: {
      title: "Candidaturas",
      body: "Seu quadro se preenche sozinho a partir de Vagas e da extensão. Avance cada vaga conforme você recebe respostas.",
    },
    ask: {
      title: "Pergunte ao Otto",
      body: "Seu assistente pessoal. Pergunte ao Otto o que quiser sobre vagas, seu currículo ou suas candidaturas.",
    },
  },
} satisfies Translation<Messages["onboarding"]>;
