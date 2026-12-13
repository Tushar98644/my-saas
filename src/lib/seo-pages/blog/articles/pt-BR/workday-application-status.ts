import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const UW_STATUSES = "https://www.washington.edu/jobs/after-applying/";
const UW_MADISON_VIEW =
  "https://hr.wisc.edu/hr-guides/for-hr-professionals/candidate-view-by-job-application-status/";
const UW_PROCESS =
  "https://hr.uw.edu/talent/hiring-process/workday-recruiting-job-aids/job-application-business-process/";
const WORKDAY_CANDIDATE_PROFILE = "https://blog.workday.com/en-us/workday-candidate-profile.html";

const article: BlogArticle = {
  slug: "workday-application-status",
  title: "Status da candidatura no Workday: o que cada um significa",
  crumb: "Status no Workday",
  description:
    "O que significam status do Workday como Submitted, In Process ou No Longer Under Consideration, com fontes, e o que fazer enquanto espera em cada um.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Um status do Workday mostra onde a sua candidatura está dentro do processo seletivo de uma empresa. Quase nunca diz uma decisão, e cada empresa escolhe as palavras que você vê. Aqui está como lê-los, com os guias de duas empresas lado a lado. Os status aparecem em inglês e em negrito, do jeito que costumam aparecer no portal.",
  top: {
    kind: "checklist",
    title: "Leia o seu status em 30 segundos",
    intro:
      "As palavras mudam conforme a empresa, então procure a linha mais parecida com a sua. A tabela completa e as fontes estão mais abaixo.",
    items: [
      "Submitted ou Received: chegou. Ninguém mexeu nela ainda. Espere.",
      "In Process, In Progress ou Under Review: está em alguma etapa do processo da empresa, antes ou depois de uma entrevista. Espere umas duas semanas e depois faça um único follow-up.",
      "Under Consideration ou enviada à equipe da vaga: passou pela primeira triagem. Fique de olho no e-mail e nas tarefas do seu Candidate Home.",
      "Interview, Assessment ou Offer: uma pessoa agiu. Confira o e-mail e qualquer tarefa que o portal pedir.",
      "Not Selected, No Longer Under Consideration, Completed ou Process Complete: esta vaga está encerrada para você. Candidate-se a outras vagas da empresa se combinar.",
      "Withdrawn ou Withdrew: você, ou alguém em seu nome, retirou a candidatura.",
      "Sem status ou sumiu: a vaga pode ter sido cancelada ou retirada. Olhe a aba Inactive antes de concluir qualquer coisa.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "A resposta curta: o mesmo software, palavras diferentes",
      blocks: [
        {
          type: "p",
          text: "O Workday é um sistema de rastreamento de candidatos (ATS) que cada empresa configura do seu jeito. Cada uma decide por quais etapas uma vaga passa e qual rótulo você vê em cada etapa. Então **In Process** em uma empresa e **In Progress** em outra podem significar a mesma coisa, e um único rótulo pode cobrir várias etapas.",
        },
        {
          type: "p",
          text: "Duas universidades públicas dos EUA que contratam pelo Workday publicam o que os candidatos delas veem. Lado a lado, elas mostram o quanto as palavras mudam:",
        },
        {
          type: "table",
          caption: "O que os candidatos veem em duas empresas que usam o Workday",
          head: ["Onde você está", "University of Washington", "University of Wisconsin–Madison"],
          rows: [
            [
              "Acabou de se candidatar",
              "**In Progress** (o RH confere os requisitos mínimos)",
              "**Submitted** (a etapa de análise)",
            ],
            [
              "Passou pela primeira triagem",
              "**Sent to dept** (está com o gestor da vaga)",
              "**In Progress** (qualquer etapa ativa seguinte, entrevistas incluídas)",
            ],
            ["Foi reprovado", "**Not selected**", "**Completed**, vai para a aba Inactive"],
            [
              "Vaga cancelada",
              "**Recruitment Canceled**",
              "**Completed**, vai para a aba Inactive",
            ],
            ["Você desistiu", "**Withdrew**", "**Withdrew**"],
          ],
        },
        {
          type: "p",
          text: `Fontes (em inglês): a [página da University of Washington sobre o que acontece depois da candidatura](${UW_STATUSES}) e o [guia da UW–Madison sobre o que os candidatos veem](${UW_MADISON_VIEW}). Repare que **In Progress** significa “acabou de chegar” em uma e “passou pela primeira triagem” na outra.`,
        },
      ],
    },
    {
      id: "status-decoder",
      title: "O que cada status do Workday significa, um por um",
      blocks: [
        {
          type: "p",
          text: "Estes são os rótulos mais perguntados. Nesta tabela, “normalmente” importa de verdade: a configuração da sua empresa decide o significado exato.",
        },
        {
          type: "table",
          caption: "Status comuns do Workday e o que fazer",
          head: ["Status", "O que costuma significar", "O que fazer agora"],
          rows: [
            [
              "**Submitted**, **Application Received**",
              "A sua candidatura chegou e espera a primeira análise.",
              "Nada ainda. Termine qualquer tarefa que aparecer no Candidate Home.",
            ],
            [
              "**In Process**, **In Progress**",
              "Você está em uma etapa ativa. Em algumas empresas é a primeira triagem; em outras, cobre tudo até a proposta.",
              "Espere. Se passarem duas semanas sem notícias, mande um follow-up curto.",
            ],
            [
              "**Under Review**",
              "Alguém está analisando as candidaturas desta vaga, muitas vezes contra os requisitos mínimos.",
              "Espere. Confira se o telefone e o e-mail da sua conta estão certos.",
            ],
            [
              "**Under Consideration**, **Sent to dept**",
              "Você passou pela primeira triagem e a equipe da vaga pode ver a sua candidatura.",
              "Prepare-se: releia o anúncio e o seu currículo, e deixe o celular por perto.",
            ],
            [
              "**Interview**, **Screen**, **Assessment**",
              "Uma pessoa levou você para essa etapa. As entrevistas costumam ser marcadas por e-mail, fora do Workday.",
              "Confira a caixa de entrada, a pasta de spam e as tarefas do Candidate Home.",
            ],
            [
              "**Offer**, **Background Check**, **Ready for Hire**",
              "Você está no fim do processo.",
              "Fique atento à proposta ou aos formulários, e responda rápido.",
            ],
            [
              "**Not Selected**, **No Longer Under Consideration**",
              "Você está fora desta vaga. Pode acontecer em qualquer etapa.",
              "Siga em frente e candidate-se a outras vagas da empresa que combinem.",
            ],
            [
              "**Completed**, **Process Complete**",
              "O processo acabou para você: foi reprovado, ou a vaga foi encerrada ou cancelada.",
              "Considere encerrado, a menos que um e-mail diga outra coisa.",
            ],
            [
              "**Withdrawn**, **Withdrew**",
              "A candidatura foi retirada, normalmente por você.",
              "Se não foi você, fale com o recrutador.",
            ],
            [
              "Sem status ou sumiu",
              "O mais provável é que a vaga tenha sido encerrada, cancelada ou retirada.",
              "Olhe a aba Inactive e depois considere encerrado.",
            ],
          ],
        },
        {
          type: "note",
          text: "Empresas grandes costumam publicar um guia curto de status para candidatos, como os dois acima. Pesquise o nome da empresa mais “application status” ou “status da candidatura” antes de tentar adivinhar.",
        },
      ],
    },
    {
      id: "in-process-after-interview",
      title: "“In Process” antes e depois de uma entrevista",
      blocks: [
        {
          type: "p",
          text: "**Antes de uma entrevista,** **In Process** costuma significar que a sua candidatura está na pilha em análise. Nada foi decidido.",
        },
        {
          type: "p",
          text: `**Depois de uma entrevista,** o mesmo rótulo costuma continuar igual enquanto a equipe entrevista outras pessoas, pede referências ou consegue a aprovação de uma proposta. Na UW–Madison, por exemplo, todas as etapas ativas depois da primeira análise mostram ao candidato o mesmo **In Progress** ([fonte](${UW_MADISON_VIEW})). Uma entrevista, uma checagem de referências e uma proposta em preparação parecem idênticas do seu lado.`,
        },
        {
          type: "p",
          text: "Então, depois de uma entrevista de emprego, o e-mail do recrutador diz mais que o portal. Se deram uma data para responder, espere até o dia seguinte e depois faça um único follow-up.",
        },
      ],
    },
    {
      id: "why-it-sits-still",
      title: "Por que um status pode ficar parado por semanas",
      blocks: [
        {
          type: "ul",
          items: [
            "**Quem muda é uma pessoa, não um cronômetro.** O rótulo muda quando um recrutador leva você para a próxima etapa. Se ele não abriu a vaga nesta semana, nada muda.",
            `**Uma mudança nem sempre manda mensagem para você.** O guia da UW–Madison avisa a própria equipe que mudar o status de um candidato, até para reprovar ou encerrar a vaga, não envia nada a ele, a menos que escrevam uma mensagem ([fonte](${UW_MADISON_VIEW})).`,
            "**A vaga continua aberta enquanto juntam candidatos.** Muitas equipes esperam ter um grupo antes de ler qualquer candidatura, então quem se candidata primeiro pode ser quem mais espera.",
            `**As candidaturas que sobram são encerradas no fim.** Na University of Washington, os candidatos que continuam esperando nas duas primeiras etapas são reprovados automaticamente uma semana depois de alguém chegar a **Ready for hire** ([fonte](${UW_PROCESS})). É um dos motivos pelos quais um **Not selected** pode chegar semanas depois da candidatura.`,
          ],
        },
      ],
    },
    {
      id: "process-complete",
      title: "O que significa “Process Complete” ou “Completed”",
      blocks: [
        {
          type: "p",
          text: "Normalmente significa que o processo terminou para você. Na UW–Madison, **Completed** cobre todas as formas como uma candidatura pode acabar, exceto a desistência: você foi reprovado ou a vaga foi cancelada. Além disso, a vaga vai para a sua aba Inactive.",
        },
        {
          type: "p",
          text: "Se chegou um e-mail com a mudança, leia primeiro: “decidimos seguir com outros candidatos” é um não para esta vaga, enquanto “esta vaga foi cancelada” significa que ninguém ficou com ela. Nenhum dos dois impede você de se candidatar de novo à mesma empresa.",
        },
      ],
    },
    {
      id: "what-to-do-when",
      title: "O que fazer no dia 7, no 14 e no 30",
      blocks: [
        {
          type: "ol",
          items: [
            "**Dia 7:** não faça nada com esta vaga. Confira se terminou todas as tarefas do Candidate Home, como formulários ou um teste. Continue se candidatando a outras.",
            "**Dia 14:** se o status não mudou e você encontrar um recrutador ou o gestor da vaga, mande uma mensagem curta com o nome da vaga e o código de referência (costuma aparecer como R-alguma-coisa no Candidate Home ou no anúncio).",
            "**Dia 30:** conte como um não no seu planejamento, mesmo que o portal continue dizendo **In Process**. Se voltarem a falar com você, uma boa notícia continua sendo boa.",
          ],
        },
      ],
    },
    {
      id: "find-the-recruiter",
      title: "Como encontrar o recrutador de uma vaga no Workday",
      blocks: [
        {
          type: "ul",
          items: [
            "**Releia o anúncio.** Alguns colocam o nome de um recrutador ou o e-mail de uma equipe perto do fim.",
            "**Pesquise no LinkedIn** o nome da empresa mais “recruiter”, “recrutador”, “talent acquisition” ou “recrutamento e seleção”, e procure alguém que contrate para essa equipe ou essa cidade.",
            "**Confira os e-mails que você já recebeu.** O e-mail de “obrigado pela sua candidatura” às vezes é assinado por uma pessoa ou traz um endereço de resposta.",
            "**Seja breve.** Diga qual é a vaga, dê o código de referência, acrescente uma linha sobre por que você combina e pergunte se há novidades. Uma mensagem, não uma sequência.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Cada empresa é um site do Workday diferente: mantenha uma lista só",
      blocks: [
        {
          type: "p",
          text: `Cada empresa tem o próprio portal de vagas no Workday, e normalmente você entra em cada um separadamente. Não existe uma página do Workday que reúna todas as vagas a que você se candidatou em empresas diferentes. O Workday anunciou um [Candidate Profile](${WORKDAY_CANDIDATE_PROFILE}) reutilizável que espera ter no começo de 2027, mas mesmo assim você vai continuar se candidatando no portal de cada empresa.`,
        },
        {
          type: "p",
          text: `Então mantenha a sua própria lista: empresa, vaga, código de referência, a data da candidatura e a data para fazer follow-up. O nosso [modelo gratuito de controle de candidaturas no Google Sheets](${blogPath("job-application-tracker-google-sheets")}) já tem essas colunas, e o [guia do Workday](${atsPath("workday")}) reúne o que a documentação do Workday diz sobre como ele lê o seu currículo.`,
        },
        {
          type: "p",
          text: `Ou deixe o Otto cuidar disso. O [controle de candidaturas](${SEO_PATHS.applicationTracker}) guarda ${TRACKER_LIMITS.free} candidatura com lembrete de follow-up em uma conta gratuita. Com o ${PLANS.pro.name}, ele acompanha até ${TRACKER_LIMITS.pro.toLocaleString("pt-BR")} e move cada cartão quando chegam os seus e-mails sobre vagas. O ${PLANS.pro.name} também ativa o Fill with Otto no Otto para Chrome, que preenche os formulários do Workday e do Greenhouse com o seu currículo para você revisar e enviar ([ver planos](/pricing)).`,
        },
      ],
    },
    {
      id: "fast-rejections",
      title: "Foi reprovado em minutos?",
      blocks: [
        {
          type: "p",
          text: `Um **Not Selected** que chega logo depois da candidatura costuma vir de uma regra sobre as suas respostas do formulário, não de uma pessoa lendo o seu currículo. A [documentação do Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7) diz que as empresas podem criar regras que reprovam candidatos automaticamente, por exemplo quem não tem autorização para trabalhar no país da vaga. Leia [por que chegam as reprovações instantâneas](${blogPath("instant-rejection-knockout-questions")}) antes da sua próxima candidatura.`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Se o Workday preencheu o seu formulário com cargos ou datas errados, confira o seu arquivo no verificador de currículo gratuito. Ele mostra o texto que o software de recrutamento extrai do seu currículo, para você ver o que deu errado.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "O que significa “In Process” no Workday?",
      answer:
        "Significa que a sua candidatura está em uma etapa ativa do processo da empresa. Dependendo de como ela configurou o Workday, pode ser a primeira triagem ou qualquer etapa até a proposta, então não é nem um sim nem um não.",
    },
    {
      question: "Consigo ver se alguém abriu a minha candidatura no Workday?",
      answer:
        "Não. O Candidate Home mostra um status, não quem olhou a sua candidatura nem quando. Uma mudança de status é o único sinal que você recebe, e algumas empresas só mudam no fim.",
    },
    {
      question: "Uma mudança de status significa que fui reprovado?",
      answer:
        "Não por si só. Passar de Submitted para In Process costuma significar que você avançou. Rótulos como Not Selected, No Longer Under Consideration ou Completed é que significam que a vaga está encerrada para você.",
    },
    {
      question: "Quanto tempo uma candidatura do Workday fica em In Process?",
      answer:
        "Não existe um prazo fixo. Depende de quantas pessoas se candidataram e da rapidez da equipe. Se passarem duas semanas sem notícias, faça um único follow-up e continue se candidatando a outras vagas enquanto isso.",
    },
    {
      question: "Por que a minha candidatura foi para a aba Inactive?",
      answer:
        "Nas empresas que usam a visão padrão do Workday, uma vaga vai para Inactive quando a sua candidatura termina: você foi reprovado, desistiu ou a vaga foi cancelada.",
    },
    {
      question: "O Workday vai me avisar por e-mail quando o meu status mudar?",
      answer:
        "Nem sempre. Pelo menos o guia de uma empresa avisa a equipe que uma mudança de status não envia nada ao candidato, a menos que escrevam uma mensagem, então olhe o portal de vez em quando.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "workday-resume-autofill-not-working",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
