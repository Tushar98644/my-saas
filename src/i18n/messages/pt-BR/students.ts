import type { Messages } from "..";
import type { Translation } from "../../types";

// A página para estudantes e recém-formados (/students), em português do Brasil.
export default {
  meta: {
    title: "Busca de emprego grátis para estudantes e recém-formados",
    description:
      "Ferramentas grátis para estudantes e recém-formados: análise ATS do currículo sem cadastro, {matches} vagas compatíveis por dia e {tailor} versões personalizadas por mês.",
  },
  crumb: "Estudantes",
  eyebrow: "Para estudantes e recém-formados",
  title: "Ferramentas grátis de busca de emprego para estudantes",
  titleEm: "e recém-formados",
  intro:
    "Veja como o software de recrutamento lê seu currículo, encontre vagas que combinam com ele, personalize-o para uma vaga e acompanhe o que você envia. Grátis para começar, sem cartão e sem prazo.",
  action: "Enviar meu currículo",
  actionNote: "A análise do currículo não precisa de conta. O resto precisa de uma conta grátis.",
  toolsTitle: "O que você ganha de graça",
  noAccount: "Sem conta",
  freeAccount: "Conta grátis",
  tools: {
    checker: {
      title: "Análise ATS do currículo",
      text: "Envie seu currículo em PDF ou Word para ver o texto que o software de recrutamento extrai dele e quais verificações do arquivo passam ou falham.",
    },
    jobs: {
      title: "Vagas compatíveis com seu currículo",
      text: "Suas {matches} vagas mais compatíveis todo dia, um cartão por vez. Deslize para a direita para guardar uma vaga, para a esquerda para passar, e o Otto aprende o que pular.",
    },
    tailor: {
      title: "Seu currículo, personalizado para uma vaga",
      text: "O Otto corrige linhas fracas e personaliza seu currículo para uma vaga, só com fatos que você informa: {tailor} versões personalizadas e {fix} ajustes de linha por mês.",
    },
    tracker: {
      title: "Controle de candidaturas",
      text: "Mantenha todas as candidaturas em um só quadro, com o currículo que você enviou, lembretes de follow-up e datas de entrevista.",
    },
    templates: {
      title: "Modelos de currículo",
      text: "{freeFormats} saem grátis em PDF: uma coluna de texto real que o software de recrutamento consegue ler.",
    },
    example: {
      title: "Exemplo de currículo de recém-formado",
      text: "Um currículo completo de uma página para o primeiro emprego, montado com projetos e um estágio, com os erros que vale evitar.",
    },
  },
  centres: {
    title: "Para centros de carreira",
    intro:
      "Fique à vontade para colocar o link desta página na sua página de ferramentas de carreira ou para recomendar o {brand} aos seus alunos. É grátis para começar, sem cartão e sem prazo.",
    blurbTitle: "Uma descrição curta para copiar",
    blurbHint: "Cole como está na sua página de ferramentas ou ajuste como quiser.",
    blurb:
      "O {brand} ({url}) tem ferramentas grátis de busca de emprego para estudantes e recém-formados. Veja como o software de recrutamento lê seu currículo sem criar conta; depois cadastre-se grátis para ver todo dia vagas compatíveis com seu currículo, personalizá-lo para uma vaga e acompanhar suas candidaturas.",
    contact: "Dúvidas, ou algo de que seus alunos precisem? Escreva para <link>{email}</link>.",
  },
  faqTitle: "Perguntas de estudantes",
  faq: {
    free: {
      question: "É grátis mesmo para estudantes?",
      answer:
        "Sim. O plano Free não custa nada, não pede cartão e não tem prazo. Ele inclui a análise do currículo, {matches} vagas compatíveis por dia, {tailor} versões personalizadas e {fix} ajustes de linha por mês, {resumes} currículo e o controle de candidaturas. O {pro} adiciona todas as vagas compatíveis e mais ajuda do Otto, só se você quiser.",
    },
    account: {
      question: "Preciso de uma conta?",
      answer:
        "Para a análise do currículo, não: envie seu arquivo e veja o que o software de recrutamento lê, sem conta nem e-mail. As vagas compatíveis, as versões personalizadas e o controle de candidaturas precisam de uma conta grátis, para o Otto guardar seu currículo e suas candidaturas.",
    },
    internships: {
      question: "Funciona para estágios e primeiro emprego?",
      answer:
        "Sim. O Otto lê o nível de cada vaga, estágios incluídos. Escolha Estágio ou Nível inicial em Nível, no seu cartão O que você procura, para ver essas vagas. O <link>exemplo de currículo de recém-formado</link> mostra um currículo montado com projetos e um estágio.",
    },
    data: {
      question: "O que acontece com meu currículo e meus dados?",
      answer:
        "A análise do currículo lê seu arquivo e depois o descarta. Com uma conta, seu currículo e suas candidaturas ficam guardados para você editar e acompanhar, e você pode excluir sua conta e tudo o que está salvo nela quando quiser. A <link>política de privacidade</link> tem os detalhes.",
    },
  },
  closing: {
    title: "Comece pelo seu currículo.",
    otto: "Otto lendo um currículo",
    note: "Grátis, sem cartão. A análise do currículo funciona sem conta.",
  },
} satisfies Translation<Messages["students"]>;
