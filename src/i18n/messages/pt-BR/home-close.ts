import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cta: {
    check: "Adicionar meu currículo",
    continueWith: "Continuar com {title}",
  },
  pricing: {
    eyebrow: "Preços",
    title: "Comece grátis.",
    dim: "Pague quando a busca apertar.",
    lead: "<b>O {free} inclui a revisão do currículo e as suas {matches} vagas mais compatíveis.</b> O {pro} adiciona todas as vagas compatíveis, Preencher com o Otto e Escrever com o Otto no Chrome, e mais personalização.",
    trialLead: "Teste o {pro} por {days} dias por {price}.",
    compare: "Comparar todos os planos",
    audience: {
      free: "Para uma primeira olhada.",
      pro: "Para uma busca ativa.",
      max: "Para uma busca intensa.",
    },
    noCard: "Sem cartão",
    perMonth: "/ mês",
    perMonthSpoken: "por mês",
    perYear: "/ ano",
    perYearSpoken: "por ano",
    yearly: "ou {price} por ano",
    trialTag: "{price} por {days} dias",
    tryFor: "Testar o {plan} por {price}",
    choose: "Escolher o {plan}",
    eachMonth: "Todo mês",
    features: {
      check: "<b>Revisão do currículo</b>, como o software de recrutamento lê",
      fixes: { one: "<b>{count}</b> ajuste de linha", other: "<b>{count}</b> ajustes de linha" },
      matches: "Suas <b>{count} vagas</b> mais compatíveis",
      freeFiles: "{resumes}, {templates}, em PDF",
      tailored: {
        one: "<b>{count}</b> currículo personalizado",
        other: "<b>{count}</b> currículos personalizados",
      },
      fill: "<b>Preencher com o Otto</b> e <b>Escrever com o Otto</b> nos formulários de candidatura",
      everyMatch: "<b>Todas</b> as vagas compatíveis, com filtros",
      proFiles: "{resumes} e arquivos Word",
      everything: "Tudo do {plan}, e mais:",
      resumes: { one: "{count} currículo", other: "{count} currículos" },
      templates: { one: "{count} modelo", other: "{count} modelos" },
      tracked: { one: "{count} vaga acompanhada", other: "{count} vagas acompanhadas" },
    },
    notes: {
      dollars: "Preços em dólares americanos",
      trial: {
        one: "O teste de {price} inclui {count} currículo personalizado",
        other: "O teste de {price} inclui {count} currículos personalizados",
      },
      cancel: "Cancele quando quiser",
    },
  },
  closing: {
    otterAlt: "Otto, a lontra",
    title: "Deixe o Otto encontrar seu próximo emprego.",
    lead: "Adicione seu currículo uma vez e depois instale a extensão. <b>Sem cartão.</b>",
    add: "Adicionar meu currículo",
    extension: "Instalar a extensão do Chrome",
  },
  footer: {
    tagline: "Toda a sua busca de emprego em um só lugar. O Otto rascunha. Você decide.",
    groups: {
      explore: "Explorar",
      company: "Empresa",
    },
    links: {
      resumeCheck: "Revisão do currículo",
      jobs: "Vagas e mapa",
      chrome: "Otto para Chrome",
      resumeChecker: "Verificador de currículo",
      connector: "Conector Otto Jobs",
      contact: "Contato",
    },
  },
} satisfies Translation<Messages["homeClose"]>;
