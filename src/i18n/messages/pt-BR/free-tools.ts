import type { Messages } from "..";
import type { Translation } from "../../types";

// The free tools hub, in Brazilian Portuguese; button names in Claude and ChatGPT stay as those apps show them.
export default {
  meta: {
    title: "Ferramentas grátis para procurar emprego, sem conta",
    description:
      "Ferramentas grátis para sua busca de emprego, sem conta: verifique seu currículo e suas linhas, compare com uma vaga e use modelos e exemplos grátis.",
    baseDescription:
      "Ferramentas grátis para sua busca de emprego, sem conta: compare seu currículo com uma vaga e use modelos e exemplos de currículo grátis por cargo.",
  },
  crumb: "Ferramentas grátis",
  eyebrow: "Sem conta, sem cartão",
  title: "Ferramentas grátis para",
  titleEm: "sua busca de emprego",
  intro:
    "Verifique seu currículo, teste as linhas dele e compare com uma vaga. As ferramentas desta página funcionam sem conta e sem cartão.",
  baseIntro:
    "Compare seu currículo com uma vaga e use modelos e exemplos grátis. As ferramentas desta página funcionam sem conta e sem cartão.",
  seekersTitle: "Para quem procura emprego",
  hiringTitle: "Para fundadores e times de recrutamento",
  comesWith: "Incluído no {pro}",
  tools: {
    resumeChecker: {
      name: "Verificador de currículo",
      text: "Envie seu currículo para ver o texto que o software de recrutamento lê dele, com um motivo claro para cada problema.",
    },
    bulletChecker: {
      name: "Verificador de linhas do currículo",
      text: "Cole as linhas do seu currículo para ver quais começam fracas, não têm número ou resultado, ou são longas demais.",
    },
    aiResumeCheck: {
      name: "Meu currículo parece feito por IA?",
      text: "Cole seu currículo para ver as palavras e os hábitos que fazem ele parecer escrito por um chatbot, com o motivo de cada um.",
    },
    jobMatch: {
      name: "Verificação de compatibilidade",
      text: "Cole seu currículo e uma vaga, ou o link dela, para ver quais habilidades da vaga seu currículo mostra.",
    },
    resumeTemplates: {
      name: "Modelos de currículo",
      text: "{freeFormats} baixam grátis em PDF, sem conta. Os outros {proCount} formatos vêm com o {pro}.",
    },
    resumeExamples: {
      name: "Exemplos de currículo",
      text: "{count} exemplos completos de currículo por cargo, cada um com linhas mais fortes, habilidades e erros comuns.",
    },
    salaryCalculator: {
      name: "Calculadora de salário por hora",
      text: "Converta um salário anual em valor por hora, semana ou mês, ou um valor por hora em salário, com as suas horas.",
    },
    resignationLetter: {
      name: "Gerador de carta de demissão",
      text: "Informe o seu cargo, a empresa e o último dia, escolha um tom e copie uma carta de pedido de demissão curta e educada.",
    },
    twoWeeksNotice: {
      name: "Carta de demissão com aviso prévio",
      text: "O último dia já vem preenchido: escolha um tom e copie uma carta de pedido de demissão com aviso prévio, curta e educada.",
    },
    noticePeriod: {
      name: "Calculadora de aviso prévio",
      text: "Informe o dia do pedido de demissão e o aviso prévio para ver seu último dia de trabalho e os dias úteis restantes.",
    },
    interviewEmail: {
      name: "E-mails depois da entrevista",
      text: "Escreva um agradecimento depois da entrevista, um follow-up quando não respondem ou uma consulta sobre sua candidatura.",
    },
    scamCheck: {
      name: "Essa vaga é golpe?",
      text: "Cole uma vaga ou mensagem de recrutador para ver os sinais de alerta de vagas falsas e o que conferir antes de responder.",
    },
    jobPostChecker: {
      name: "Verificador de vagas",
      text: "Cole uma vaga para ver como a experiência e as habilidades que ela pede se comparam com vagas abertas parecidas.",
    },
    hiringSignals: {
      name: "Sinais de contratação",
      text: "Veja quais empresas estão contratando agora para um cargo ou uma habilidade, contado nas próprias páginas de carreira delas.",
    },
  },
  chrome: {
    title: "Otto para Chrome",
    intro: "O Otto compara as vagas com seu currículo, na mesma página onde você as lê.",
    free: "Grátis: o selo do Otto em cada vaga, a compatibilidade de habilidades e Salvar no seu quadro.",
    pro: "Com {pro} e {max}: a checagem da permissão de trabalho, Preencher com o Otto, que preenche formulários de candidatura com seu currículo, e Escrever com o Otto, que escreve respostas às perguntas dos formulários.",
    submit: "O Otto nunca aperta Enviar. Você confere cada formulário e envia.",
    account: "Precisa de uma conta grátis do {brand}.",
    cta: "Adicionar ao Chrome",
    soon: "Em breve na Chrome Web Store.",
    newTab: "(abre em uma nova aba)",
    summary:
      "Uma extensão do Chrome que compara as vagas com seu currículo, na própria página. O selo, a compatibilidade e Salvar são grátis; a checagem da permissão de trabalho, Preencher com o Otto e Escrever com o Otto vêm com {pro} e {max}.",
  },
  mcp: {
    title: "Otto Jobs no Claude e no ChatGPT",
    intro:
      "O Otto Jobs é um conector grátis e só de leitura para assistentes de IA. Peça vagas abertas com suas palavras, e cada resposta leva à vaga original. Sem login.",
    url: "URL do servidor",
    claude: {
      one: "Abra Configurações, depois Connectors, e escolha “Add custom connector”.",
      two: "Cole a URL do servidor e deixe a autenticação vazia.",
      three: "Em um chat, ative pelo menu +, em Connectors.",
      team: "Nos planos Team ou Enterprise, quem adiciona é um Owner.",
    },
    claudeCode: "No Claude Code, rode:",
    chatgpt: {
      one: "Abra chatgpt.com/plugins, escolha + e depois “Add custom MCP server”.",
      two: "Cole a URL do servidor e escolha sem autenticação.",
      three: "Escolha “Create as a plugin”.",
      plans: "O ChatGPT não diz quais planos permitem servidores próprios.",
    },
    never:
      "Ele nunca mostra descrições de vagas: cada resultado cita a fonte e leva à vaga original.",
    listed: "Listado em",
  },
  faqTitle: "Perguntas",
  faq: {
    account: {
      question: "Preciso de conta para usar essas ferramentas?",
      answer:
        "Não. As ferramentas desta página funcionam sem conta e sem cartão, exceto as marcadas com {pro}. O Otto para Chrome precisa de uma conta grátis.",
    },
    score: {
      question: "As ferramentas dão uma nota ao meu currículo?",
      answer:
        "Não. Cada verificação dá um motivo claro em vez de uma nota de 0 a 100, e nenhuma pode prometer uma entrevista.",
    },
    mcp: {
      question: "O que o Otto Jobs faz no Claude ou no ChatGPT?",
      answer:
        "Ele busca as vagas abertas no Otto por cargo, habilidade, empresa ou lugar, e traz as mais novas com links para as vagas originais. É só de leitura e não precisa de login.",
    },
  },
} satisfies Translation<Messages["freeTools"]>;
