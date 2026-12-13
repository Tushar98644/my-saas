import type { Messages } from "..";
import type { Translation } from "../../types";

// The blog's words around the articles, in Brazilian Portuguese. They publish nothing until articles are translated
// (docs/blog-translation.md).
export default {
  crumb: "Blog",
  meta: {
    title: "Guias para procurar emprego: currículo, entrevistas e modelos",
    description:
      "Guias práticos sobre currículo, candidaturas e entrevistas da equipe {brand}. Cada um começa com um modelo, uma checklist ou uma ferramenta para usar hoje.",
  },
  index: {
    eyebrow: "Blog",
    title: "Guias para procurar emprego",
    titleEm: "com algo para usar hoje.",
    intro:
      "Guias claros e práticos sobre currículo, candidaturas e entrevistas. Cada um começa com um modelo, uma checklist ou uma ferramenta que você pode usar na hora.",
    latest: "Mais recente",
    read: "Ler o guia",
    allTitle: "Todos os artigos",
    moreTitle: "Mais guias",
    feed: "Feed RSS",
  },
  article: {
    byline: "Pela equipe {brand}",
    updated: "Atualizado em {date}",
    readTime: "{minutes} min de leitura",
    contents: "Nesta página",
    top: "Modelo",
    checklist: "Checklist",
    copy: "Copiar modelo",
    copied: "Copiado",
    copyWhat: "modelo",
    copyFailed: "Não foi possível copiar",
    copyFailedHint: "Selecione o texto na caixa e copie de lá.",
    example: "Exemplo",
    why: "Por que funciona",
    toolsTitle: "Teste com o Otto",
    faqTitle: "Perguntas frequentes",
    relatedTitle: "Continue lendo",
  },
  tools: {
    resumeChecker: {
      title: "Verificador de currículo",
      text: "Envie seu currículo em PDF ou Word para ver o texto que o software de recrutamento extrai e quais verificações do arquivo ele passa. Sem conta.",
    },
    jobMatch: {
      title: "Compatibilidade com a vaga",
      text: "Cole seu currículo e uma vaga para ver quais habilidades a vaga pede e quais o seu currículo mostra.",
    },
    bulletChecker: {
      title: "Verificador de tópicos do currículo",
      text: "Cole as linhas do seu currículo para ver quais começam fracas, não mostram um resultado ou usam frases prontas.",
    },
    aiResumeCheck: {
      title: "Seu currículo parece IA?",
      text: "Cole seu currículo para ver quais linhas soam como texto genérico de IA e como deixá-las com a sua cara.",
    },
    scamCheck: {
      title: "Detector de vagas falsas",
      text: "Cole uma vaga ou mensagem para ver os sinais de uma vaga falsa antes de responder.",
    },
  },
  freeTools: {
    title: "Do blog",
    text: "Guias práticos da equipe {brand}, cada um com um modelo ou uma checklist que você pode copiar.",
    all: "Todos os artigos",
  },
} satisfies Translation<Messages["blog"]>;
