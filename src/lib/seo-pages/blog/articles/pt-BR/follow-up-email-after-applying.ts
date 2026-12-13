import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const MONSTER_FOLLOW_UP =
  "https://www.monster.com/career-advice/article/job-application-process-following-up";
const GREENHOUSE_AFTER_APPLY =
  "https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job";
const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";

const article: BlogArticle = {
  slug: "follow-up-email-after-applying",
  title: "E-mail de follow-up após a candidatura: 3 modelos",
  crumb: "E-mail de follow-up",
  description:
    "Três modelos de e-mail de follow-up para uma candidatura sem resposta, mais uma mensagem no LinkedIn: quando mandar cada um, a quem e o que não escrever.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Se você não teve retorno, espere umas duas semanas depois de uma candidatura sem indicação (uma semana se alguém te indicou) e mande um e-mail curto para o recrutador ou para quem está contratando. Abaixo estão três e-mails, para o primeiro lembrete, o segundo e o encerramento, e uma mensagem para o LinkedIn.",
  top: {
    kind: "template",
    title: "Três e-mails de follow-up e uma mensagem no LinkedIn",
    intro:
      "Copie o que servir, preencha os colchetes e mantenha curto assim. Mande cada um uma vez só.",
    parts: [
      {
        label: "Assunto do e-mail 1",
        hint: "De 1 a 2 semanas depois de se candidatar",
        text: "Follow-up: candidatura para [vaga], [seu nome]",
      },
      {
        label: "E-mail 1",
        hint: "O primeiro lembrete",
        text: "Olá, [nome], tudo bem? No dia [data] enviei minha candidatura para a vaga de [vaga] e queria saber como está o andamento do processo. Continuo muito interessado(a), principalmente por [algo específico do anúncio ou da equipe]. No meu emprego atual, [um resultado ligado ao principal requisito da vaga]. Se precisar de mais alguma informação, envio com prazer. Obrigado(a), [seu nome] [telefone]",
      },
      {
        label: "Assunto do e-mail 2",
        hint: "De 2 a 3 semanas depois do primeiro",
        text: "Re: candidatura para [vaga]",
      },
      {
        label: "E-mail 2",
        hint: "Responda na mesma conversa e traga algo novo",
        text: "Olá, [nome]. Um breve follow-up da minha candidatura para [vaga]. Desde o meu último e-mail, [algo novo e relevante: um projeto concluído, um certificado, um link para o seu trabalho]. Se a vaga ainda estiver aberta, eu adoraria ter uma conversa rápida. Obrigado(a) de novo, [seu nome]",
      },
      {
        label: "Assunto do e-mail 3",
        hint: "Sua última mensagem sobre esta vaga",
        text: "Encerramento: candidatura para [vaga]",
      },
      {
        label: "E-mail 3",
        hint: "Educado, e deixa a porta aberta",
        text: "Olá, [nome]. Não tive retorno sobre a vaga de [vaga], então entendo que o processo seguiu sem mim. Gostaria de continuar sendo considerado(a) para vagas parecidas em [equipe ou empresa] e vou acompanhar a página de carreiras. Um abraço, [seu nome]",
      },
      {
        label: "Mensagem no LinkedIn",
        hint: "Curta, junto com o pedido de conexão",
        text: "Olá, [nome]! Me candidatei há pouco para a vaga de [vaga] na sua equipe. Trabalho há [tempo] com [a principal habilidade da vaga] e recentemente [um resultado]. Vou gostar de me conectar. [seu nome]",
      },
    ],
  },
  sections: [
    {
      id: "when-to-send",
      title: "Quando mandar cada um",
      blocks: [
        {
          type: "p",
          text: `Os sites de emprego concordam bastante sobre os prazos. O Monster recomenda fazer o follow-up uma semana depois de se candidatar com uma indicação e umas duas semanas depois de uma candidatura sem indicação por um site de vagas, e então esperar mais uma ou duas semanas antes de escrever de novo ([Monster](${MONSTER_FOLLOW_UP}), em inglês). Se o anúncio ou o e-mail de confirmação dão um prazo, espere ele passar.`,
        },
        {
          type: "table",
          caption: "Um calendário simples de follow-up",
          head: ["Quando", "O que mandar", "Por quê"],
          rows: [
            [
              "Dia 0",
              "Nada, ou uma nota curta para quem está contratando, se você encontrar a pessoa",
              "Se candidatar cedo importa mais do que fazer follow-up cedo",
            ],
            ["Entre o dia 7 e o 14", "E-mail 1", "Tempo suficiente para uma primeira triagem"],
            [
              "Entre o dia 21 e o 30",
              "E-mail 2, na mesma conversa",
              "Traga algo novo em vez de se repetir",
            ],
            ["Depois", "E-mail 3, uma vez", "Encerre com educação; depois siga em frente"],
          ],
        },
        {
          type: "p",
          text: `Por que não antes? O Greenhouse diz que a maioria dos recrutadores analisa as candidaturas na ordem em que chegam ([blog do Greenhouse](${GREENHOUSE_AFTER_APPLY}), em inglês), então na primeira semana a sua candidatura provavelmente ainda está na fila.`,
        },
      ],
    },
    {
      id: "who-to-send-it-to",
      title: "Para quem mandar",
      blocks: [
        {
          type: "ol",
          items: [
            "**O recrutador que aparece no anúncio** ou no seu e-mail de confirmação. É a melhor opção quando existe.",
            "**A pessoa que lidera a equipe**, se o anúncio cita a equipe e você consegue descobrir quem a lidera no site da empresa ou no LinkedIn.",
            "**Um e-mail geral de RH ou de vagas**, como último recurso. Coloque a vaga e o código do anúncio, se houver, no assunto.",
          ],
        },
        {
          type: "p",
          text: "Escreva para uma pessoa de cada vez. O mesmo e-mail para cinco pessoas da empresa parece ruído, e elas podem comentar entre si. Se você se candidatou por um site de vagas que não mostra nenhum contato, uma mensagem curta no LinkedIn para quem recruta para aquela equipe costuma ser o único caminho.",
        },
      ],
    },
    {
      id: "what-never-to-write",
      title: "O que nunca escrever",
      blocks: [
        {
          type: "ul",
          items: [
            "**“Só queria saber se vocês receberam minha candidatura”.** Receberam. Diga por que você combina com a vaga.",
            "**Culpa ou pressão:** “Estou esperando há três semanas” ou “Preciso de uma resposta até sexta”. Se você tem um prazo real, como outra proposta, diga com clareza e gentileza.",
            "**O currículo inteiro de novo.** Basta um resultado que combine com a vaga.",
            "**Uma mensagem longa.** Se é preciso rolar a tela do celular para ler, corte.",
            "**Follow-ups diários ou semanais.** Dois follow-ups e um encerramento são mais do que suficientes.",
          ],
        },
      ],
    },
    {
      id: "why-silence-is-normal",
      title: "Por que o silêncio é normal",
      blocks: [
        {
          type: "p",
          text: `O silêncio raramente é pessoal. O Indeed lista motivos comuns para as empresas pararem de responder: candidaturas demais, cronogramas de contratação que atrasam, orçamentos adiados e planos que mudam ([Indeed](${INDEED_GHOST_JOBS}), em inglês). Algumas vagas nem vão ser preenchidas; veja [como saber se é uma vaga fantasma](${blogPath("is-it-a-ghost-job")}).`,
        },
        {
          type: "p",
          text: "As reprovações também podem chegar tarde ou nunca chegar. Alguns sistemas de recrutamento permitem atrasar em vários dias os e-mails de reprovação, e muitas empresas nunca os mandam.",
        },
      ],
    },
    {
      id: "check-the-status-first",
      title: "Olhe primeiro a página de status",
      blocks: [
        {
          type: "p",
          text: `Antes de escrever, confira o portal de candidatos da empresa, se ela tiver um. Um status que mudou para Inactive ou Not selected te poupa um e-mail. Para saber o que cada etiqueta quer dizer, veja [os status de candidatura no Greenhouse, no iCIMS e no Taleo](${blogPath("greenhouse-icims-taleo-application-status")}) ou [os status de candidatura no Workday](${blogPath("workday-application-status")}).`,
        },
      ],
    },
    {
      id: "after-an-interview",
      title: "Depois de uma entrevista, o e-mail é outro",
      blocks: [
        {
          type: "p",
          text: `Estes modelos são para candidaturas sem resposta. Depois de uma entrevista, mande um e-mail de agradecimento em menos de um dia e faça o follow-up se o prazo que te deram passar. A ferramenta gratuita de [e-mail depois da entrevista](${SEO_PATHS.interviewEmail}) ajuda a escrever o primeiro.`,
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Mantenha seus follow-ups em uma lista só",
      blocks: [
        {
          type: "p",
          text: `Follow-up só funciona se você lembrar de fazer. Anote cada candidatura com a data, o contato e o dia do próximo follow-up. Um [modelo de controle de candidaturas no Google Sheets](${blogPath("job-application-tracker-google-sheets")}) já resolve.`,
        },
        {
          type: "p",
          text: `O [controle de candidaturas](${SEO_PATHS.applicationTracker}) do Otto acompanha ${TRACKER_LIMITS.free} candidatura com lembrete de follow-up em uma conta gratuita. O ${PLANS.pro.name} acompanha até ${TRACKER_LIMITS.pro.toLocaleString("pt-BR")} e atualiza cada uma a partir dos e-mails dos seus processos seletivos, para você ver quais ainda precisam de um lembrete.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Quanto tempo esperar para fazer follow-up de uma candidatura?",
      answer:
        "Umas duas semanas depois de uma candidatura sem indicação e uma semana se alguém te indicou, a menos que o anúncio ou o e-mail de confirmação deem um prazo. Depois, espere mais uma ou duas semanas antes de um segundo follow-up.",
    },
    {
      question: "Posso fazer follow-up se o anúncio diz “não ligar nem escrever”?",
      answer:
        "Respeite. Siga a orientação para ligações e para o e-mail geral; no máximo, mande uma mensagem curta no LinkedIn para o recrutador.",
    },
    {
      question: "Faço o follow-up por e-mail ou por telefone?",
      answer:
        "Por e-mail. É fácil de responder quando a pessoa tem um tempo e deixa registrado o seu nome e a vaga. Ligue só se o anúncio convidar.",
    },
    {
      question: "Quantas vezes devo fazer follow-up?",
      answer:
        "Dois follow-ups e um encerramento educado, no máximo. Depois disso, invista o seu tempo em vagas mais recentes.",
    },
    {
      question: "Que assunto devo usar?",
      answer:
        "Algo que um recrutador consiga arquivar em um segundo: “Follow-up: candidatura para [vaga], [seu nome]”. Inclua o código da vaga, se houver.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "greenhouse-icims-taleo-application-status",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
