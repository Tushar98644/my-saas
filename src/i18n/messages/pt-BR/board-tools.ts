import type { Messages } from "..";
import type { Translation } from "../../types";

// The Tools page, in Brazilian Portuguese.
export default {
  h1: "Ferramentas grátis para buscar emprego",
  lede: "Com o que você precisa de ajuda? Estas {count} ferramentas funcionam sem conta, salvo quando uma diz o contrário.",
  find: "Encontre uma ferramenta",
  findHint: "Encontre uma ferramenta, como golpe ou salário",
  kinds: "Tipos de ferramentas",
  all: "Todas",
  found: {
    one: "{count} ferramenta encontrada",
    other: "{count} ferramentas encontradas",
  },
  start: "Comece com uma destas",
  add: "Você envia",
  get: "Você recebe",
  none: "Nenhuma ferramenta combina com “{words}”.",
  noneIn: "Nenhuma ferramenta combina com “{words}” em {kind}.",
  lookAll: "Buscar em todas",
  tryThese: "Tente uma destas palavras:",
  try: {
    resume: "currículo",
    pay: "salário",
    letter: "carta",
    scam: "golpe",
  },
  showAll: "Ver as {count} ferramentas",
  note: {
    account: "Conta grátis",
    accountPro: "Conta grátis, mais com o Pro",
    pro: "Grátis, mais com o Pro",
  },
  group: {
    resume: {
      short: "Meu currículo",
      title: "Prepare seu currículo",
    },
    job: {
      short: "Uma vaga",
      title: "Confira uma vaga ou uma empresa",
    },
    pay: {
      short: "Meu salário",
      title: "Entenda seu salário",
    },
    apply: {
      short: "Me candidatar",
      title: "Candidate-se e acompanhe",
    },
    leave: {
      short: "Sair do emprego",
      title: "Saia bem do seu emprego",
    },
  },
  tools: {
    resumeChecker: {
      name: "Verificador de currículo",
      text: "Envie seu currículo. Veja o texto que o software de recrutamento lê e o que corrigir.",
      find: "ats cv nota analisar revisar",
    },
    lineChecker: {
      name: "Verificador de linhas do currículo",
      text: "Cole suas linhas. Veja quais são fracas, vagas ou longas demais.",
      find: "tópicos cv frase gramática",
    },
    aiCheck: {
      name: "Meu currículo parece feito por IA?",
      text: "Cole seu currículo. Veja o que parece escrito por um chatbot.",
      find: "chatgpt detector cv robô",
    },
    resumeBuilder: {
      name: "Criador de currículo",
      text: "Comece com um arquivo ou uma página em branco. Baixe um PDF limpo.",
      find: "cv fazer criar escrever novo",
    },
    resumeTemplates: {
      name: "Modelos de currículo",
      text: "Escolha um formato. Coloque seu currículo nele e baixe um PDF.",
      find: "cv design layout formato",
    },
    resumeExamples: {
      name: "Exemplos de currículo",
      text: "Escolha seu tipo de trabalho. Leia um currículo completo e comece a partir dele.",
      find: "cv amostra ideias",
    },
    jobMatch: {
      name: "Verificação de compatibilidade",
      text: "Cole seu currículo e uma vaga. Veja quais habilidades combinam.",
      find: "palavras-chave ats nota cv",
    },
    scamCheck: {
      name: "Essa vaga é golpe?",
      text: "Cole uma vaga ou uma mensagem. Veja os sinais de alerta de vagas falsas.",
      find: "falsa fraude recrutador telegram whatsapp segura",
    },
    jobPostChecker: {
      name: "Verificador de vagas",
      text: "Cole uma vaga. Veja como ela se compara com vagas abertas parecidas.",
      find: "requisitos experiência descrição",
    },
    whoIsHiring: {
      name: "Quem está contratando",
      text: "Diga um cargo ou uma habilidade no Claude ou no ChatGPT. Veja quem está contratando.",
      find: "empresas empregadores",
    },
    salaries: {
      name: "Salários por cargo",
      text: "Escolha cargo, nível e país. Veja quanto pagam as vagas abertas.",
      find: "pagamento comparar dinheiro",
    },
    salaryCalculator: {
      name: "Calculadora de salário por hora",
      text: "Digite seu salário. Veja por hora, dia, semana, mês e ano.",
      find: "semanal mensal converter dinheiro",
    },
    extension: {
      name: "Otto para Chrome",
      text: "Abra uma vaga. Veja ali sua compatibilidade. Com o Pro, ele preenche o formulário.",
      find: "extensão navegador preencher formulário",
    },
    tracker: {
      name: "Controle de candidaturas",
      text: "Adicione as vagas a que você se candidatou. Veja todas em um quadro.",
      find: "planilha status lista organizar",
    },
    interviewEmails: {
      name: "E-mails depois da entrevista",
      text: "Preencha alguns dados. Copie um agradecimento, um retorno ou uma pergunta.",
      find: "carta mensagem recrutador agradecer",
    },
    aiApps: {
      name: "Buscar vagas no Claude e no ChatGPT",
      text: "Adicione o Otto Jobs ao seu app de IA. Peça vagas abertas.",
      find: "mcp conector assistente",
    },
    resignationLetter: {
      name: "Carta de demissão",
      text: "Preencha alguns dados. Copie uma carta curta e educada.",
      find: "sair pedir demissão e-mail",
    },
    twoWeeksNotice: {
      name: "Carta de demissão com aviso prévio",
      text: "Preencha alguns dados. Copie uma carta que avisa com duas semanas.",
      find: "sair pedir e-mail",
    },
    noticePeriod: {
      name: "Calculadora de aviso prévio",
      text: "Digite o dia da sua demissão. Veja seu último dia de trabalho.",
      find: "sair demissão data",
    },
  },
  lead: {
    resumeChecker: {
      add: "Seu currículo, em PDF ou Word",
      get: "13 verificações, o que corrigir e o texto que o software de recrutamento lê",
      action: "Verificar meu currículo",
    },
    jobMatch: {
      add: "Seu currículo e uma vaga",
      get: "Uma nota de 0 a 100 e as habilidades para incluir",
      action: "Ver minha compatibilidade",
    },
    scamCheck: {
      add: "Uma vaga, uma proposta ou uma mensagem",
      get: "Os sinais de alerta e o que conferir depois",
      action: "Conferir se é golpe",
    },
  },
  preview: {
    resume: {
      readable: "O texto pode ser lido",
      email: "E-mail encontrado",
      column: "Uma só coluna",
      short: "Muito pouco texto",
    },
    match: {
      score: "<b>{score}</b> de 100",
      must: "Essenciais",
      found: "{count} de {total}",
      add: "Inclua Copywriting, se já usou",
    },
    scam: {
      text: "Você foi contratado, <b>sem entrevista</b>. Fale com nosso gerente de RH <b>pelo Telegram</b>. Vamos <b>enviar um cheque</b> para você comprar o equipamento.",
      flags: "3 sinais de alerta",
    },
  },
  ai: {
    pick: "Seu app",
    copy: "Copiar",
    copied: "Copiado",
    cantCopy: "Não foi possível copiar",
    selectText: "Selecione o texto da caixa e copie de lá.",
    example: "Um exemplo",
    ask: "Encontre vagas remotas de enfermagem no Brasil",
    answer: "Aqui estão 3 vagas abertas.",
    place: "Remoto, Brasil",
    open: "Abrir a vaga",
    jobs: {
      one: "Enfermeira",
      two: "Enfermeira de telessaúde",
      three: "Gestora de casos",
    },
  },
} satisfies Translation<Messages["boardTools"]>;
