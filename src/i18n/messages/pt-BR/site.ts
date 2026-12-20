import type { Messages } from "..";
import type { Translation } from "../../types";

// Header, footer, navigation, the language hint and the 404 page, in Brazilian Portuguese.
export default {
  nav: {
    label: "Principal",
    jobs: "Vagas",
    companies: "Empresas",
    salaries: "Salários",
    map: "Mapa",
    tools: "Ferramentas",
    pricing: "Preços",
    signIn: "Entrar",
    dashboard: "Painel",
    menu: "Menu",
  },
  checkMyResume: "Adicionar meu currículo",
  // At the end of every tool's page: three more tools, then the way back to all of them.
  moreTools: { title: "Mais ferramentas", all: "Ver todas as ferramentas" },
  footer: {
    label: "Rodapé",
    groups: {
      product: "Produto",
      legal: "Jurídico",
    },
    links: {
      resumeBuilder: "Criador de currículo",
      jobMatch: "Verificação de compatibilidade",
      freeTools: "Ferramentas grátis",
      applicationTracker: "Controle de candidaturas",
      pricing: "Preços",
      resumeExamples: "Exemplos de currículo",
      resumeTemplates: "Modelos de currículo",
      atsGuides: "Guias de ATS",
      comparisons: "Comparativos",
      blog: "Blog",
      jobLists: "Vagas por cargo e lugar",
      startupJobs: "Vagas em startups",
      hiringReport: "Relatório de contratações em startups",
      students: "Para estudantes",
      privacy: "Privacidade",
      terms: "Termos",
      refunds: "Reembolsos",
      acceptableUse: "Uso aceitável",
    },
    payments: "Pagamentos via {merchant}",
    language: "Idioma",
  },
  languageHint: {
    text: "Esta página também está em português.",
    link: "Ler em português",
    dismiss: "Fechar",
  },
  notFound: {
    title: "Página não encontrada",
    otto: "Otto, a lontra, com cara de preocupação",
    text: "Procurei em todo lugar, mas esta página não está aqui. O link pode estar desatualizado ou com erro de digitação.",
    home: "Ir para a página inicial",
  },
} satisfies Translation<Messages["site"]>;
