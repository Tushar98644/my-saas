import type { Messages } from "..";
import type { Translation } from "../../types";

// The home page's hero, product window, open-jobs strip and Works-with marquee, in Brazilian Portuguese.
export default {
  announce: {
    tag: "Novo",
    text: "<b>Arraste</b> suas vagas compatíveis",
  },
  title: { line1: "Achar vaga,", line2: "agora é divertido." },
  sub: "Arraste para a direita as vagas que combinam com seu currículo. O Otto adapta seu currículo e sua carta de apresentação para cada sim e preenche a candidatura. <b>Você decide cada vaga em segundos.</b>",
  cta: {
    add: "Adicionar meu currículo",
    continueWith: "Continuar com {title}",
    extension: "Instalar a extensão do Chrome",
  },
  assure: {
    card: "Sem cartão",
    direct: "Vagas direto dos sites de carreira das empresas",
    submit: "Quem clica em Enviar é sempre você",
    mcp: "Funciona no Claude e no ChatGPT (MCP)",
  },
  tabs: {
    label: "Veja o Otto trabalhando",
    long: { jobs: "Vagas para você", chrome: "Otto para Chrome" },
    short: { jobs: "Vagas", chrome: "Chrome" },
  },
  sample: {
    data: "Dados de exemplo",
    tag: "Exemplo",
    site: "Site de exemplo",
    form: "Formulário de exemplo",
  },
  // The app's own sidebar words (dashboard nav), so the sample screens match the app.
  app: {
    newResume: "Novo currículo",
    nav: {
      home: "Início",
      resumes: "Currículos",
      jobs: "Vagas",
      applications: "Candidaturas",
    },
  },
  jobs: {
    northwind: {
      title: "Designer de produto sênior",
      place: "Londres · Híbrido",
      why: "Pede design systems, como seu último cargo.",
    },
    fabrikam: {
      title: "Designer de produto, Pagamentos",
      place: "Remoto (Reino Unido)",
      why: "O mesmo tipo de cargo que o seu.",
    },
    tailspin: {
      title: "Designer de UX, Crescimento",
      place: "Londres · Presencial",
      why: "Procura pesquisa com usuários, que seu currículo mostra.",
    },
  },
  match: {
    strong: "Muito compatível",
    good: "Boa compatibilidade",
  },
  jobsView: {
    sr: "Exemplo da página de vagas do Otto: vagas ranqueadas para o currículo, cada uma com o motivo de combinar, em uma lista ao lado de um mapa.",
    eyebrow: "Suas vagas compatíveis",
    open: "{count} vagas abertas",
    updated: "atualizado em {date}",
    ranked: "Ranqueadas para o seu currículo",
    title: "Vagas",
    lede: "Vagas abertas das páginas de carreira das empresas, ordenadas pelo quanto cada uma combina com seu currículo.",
    cards: "Cartões",
    swipe: {
      sr: "Cartões de exemplo: três vagas de exemplo para passar ou salvar, uma por vez.",
      hint: "Arraste o cartão ou toque num botão.",
      pass: "Passar",
      save: "Salvar",
      stampYes: "QUERO",
      stampNo: "PASSO",
      picks: "Suas escolhas",
      picksEmpty: "Arraste para a direita e a vaga vem para cá, pronta para adaptar.",
      done: "Esse é o exemplo. Envie seu currículo para arrastar suas vagas reais.",
      again: "Recomeçar",
      left: "Faltam {count}",
    },
    map: "Mapa",
    found: "<b>Encontrei 6 vagas que combinam com seu currículo.</b> 6 são novas hoje.",
    looking: "Você procura:",
    chips: {
      level: "Sênior",
      field: "Designer de produto",
      place: "Londres ou remoto",
    },
    tailor: "Personalizar meu currículo",
    save: "Salvar",
  },
  chrome: {
    sr: "Exemplo de formulário de vaga em {site}, preenchido pelo Otto para Chrome com um currículo ajustado e respostas salvas. A pergunta do visto espera por você, e o Otto nunca clica em Enviar.",
    nav: { careers: "Carreiras", teams: "Equipes", life: "A vida na {company}" },
    kicker: "Design · Londres · Híbrido",
    apply: "Candidate-se",
    fields: {
      name: "Nome completo",
      email: "E-mail",
      resume: "Currículo",
      visa: "Você precisa de visto para trabalhar no Reino Unido?",
      select: "Selecione…",
      why: "Por que você quer trabalhar aqui?",
    },
    needs: "Precisa de você",
    answer:
      "Meu trabalho no checkout da {before} foi sobre sistemas de design que escalam, e é exatamente para isso que a {company} está contratando",
    fromSaved: "Das suas respostas salvas",
    submit: "Enviar candidatura",
    onlyYou: "Só você clica aqui",
    filling: "<b>Preenchendo este formulário.</b> Confira cada resposta antes de enviar.",
    steps: {
      contact: "Dados de contato",
      resume: "Currículo ajustado",
      links: "Links",
      answers: "Respostas salvas",
      visa: "Pergunta do visto",
      review: "Sua revisão",
    },
    never: "<b>O Otto nunca clica em Enviar.</b> Ele para aqui e espera por você.",
  },
  phone: {
    jobs: {
      sr: "Exemplo da página de vagas do Otto: vagas ranqueadas para o currículo, cada uma com o motivo de combinar.",
    },
    chrome: {
      sr: "Exemplo de formulário de vaga em {site}, preenchido pelo Otto para Chrome. A pergunta do visto espera por você, e só você clica em Enviar.",
      lede: "<b>Preenchido pelo Otto.</b> Só você clica em Enviar.",
      why: "Por que a {company}",
      saved: "Resposta salva",
    },
  },
  proof: {
    region: "Vagas abertas e onde o Otto funciona",
    label: "Vagas abertas que o Otto pode ranquear para você",
    count: "{count} vagas abertas",
    source: "Da nossa lista de vagas",
    updated: "· atualizada em {date}",
    worksWith: "Funciona com",
    fillsOn: "Preenche formulários em",
    findFrom: "Encontra vagas pelo",
  },
  promises: {
    submit: {
      title: "Você clica em Enviar.",
      text: "O Otto preenche formulários e escreve mensagens. Nada sai até você enviar.",
    },
    deleted: {
      title: "Lido e depois apagado.",
      text: "A revisão grátis lê seu arquivo e depois o apaga.",
    },
    numbers: {
      title: "Nenhum número inventado.",
      text: "Quando uma linha precisa de um número, o Otto pede o número real.",
    },
  },
  marquee: {
    lead: {
      sites: "O Otto funciona nos <b>sites de vagas que você já usa</b>",
      apps: "e dentro dos <b>apps de IA com que você conversa</b>.",
    },
    label: "Sites e apps com que o Otto funciona",
    kinds: {
      fills: "Preenche formulários",
      inside: "Funciona dentro",
      matches: "Mostra vagas",
      source: "Fonte de vagas",
    },
  },
} satisfies Translation<Messages["homeHero"]>;
