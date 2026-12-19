import type { Messages } from "..";
import type { Translation } from "../../types";

// The board's nav and the Get Pro sheet, in Brazilian Portuguese.
export default {
  close: "Fechar",
  nav: {
    main: "Principal",
    jobs: "Vagas",
    myJobs: "Minhas vagas",
    resumes: "Currículos",
    companies: "Empresas",
    salaries: "Salários",
    map: "Mapa",
    tools: "Ferramentas",
    pricing: "Preços",
    signIn: "Entrar",
    addResume: "Adicionar meu currículo",
    saved: "Salvas",
    savedJobs: "Vagas salvas",
    getPro: "Assinar o Pro",
    menu: "Menu",
    closeMenu: "Fechar menu",
    account: "Conta, {email}",
    accountBilling: "Conta e cobrança",
    deleted: "Excluídos recentemente",
    feedback: "Enviar feedback",
    signOut: "Sair",
    pro: "Pro",
    free: "Plano grátis",
  },
  pro: {
    title: "Assinar o Pro",
    already: "Você já tem o Pro. Você tem acesso a tudo no site de vagas.",
    why: "O Pro encontra todas as vagas que combinam com seu currículo e ajuda você a se candidatar.",
    get1: "Todas as vagas que combinam com seu currículo, não só {count} por dia",
    get2: "{resumes} currículos personalizados e {letters} cartas de apresentação por mês",
    get3: "Formulários preenchidos no Chrome a partir do seu currículo; você confere e envia",
    get4: "O link de candidatura em todas as vagas",
    get5: "Vagas salvas, para você voltar a elas",
    howLong: "Por quanto tempo você precisa?",
    period: {
      "2week": "2 semanas",
      month: "1 mês",
      "3month": "3 meses",
    },
    renews: {
      "2week":
        "Renova a cada 2 semanas até você cancelar, quando quiser, na sua conta. Pode haver impostos.",
      month: "Renova todo mês até você cancelar, quando quiser, na sua conta. Pode haver impostos.",
      "3month":
        "Renova a cada 3 meses até você cancelar, quando quiser, na sua conta. Pode haver impostos.",
    },
    perWeek: "Cerca de {price} por semana",
    closed: "O Pro não pode ser comprado no momento. Tente mais tarde.",
    signIn: "Entrar para assinar o Pro",
    opening: "Abrindo o pagamento…",
    per: {
      "2week": "por 2 semanas",
      month: "por mês",
      "3month": "por 3 meses",
    },
    adds: "Tudo do plano grátis, e mais:",
    suggested: "Sugerido",
    save: "Economize {amount}",
    get: "Assinar o Pro por {period}",
    comeBack: "Você volta a esta página depois de entrar.",
  },
} satisfies Translation<Messages["boardFrame"]>;
