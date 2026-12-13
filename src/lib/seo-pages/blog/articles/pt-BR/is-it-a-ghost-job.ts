import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";
const FTC_JOB_SCAMS = "https://consumer.ftc.gov/articles/job-scams";
const ONTARIO_POSTINGS =
  "https://www.ontario.ca/document/your-guide-employment-standards-act-0/requirements-related-publicly-advertised-job";
const LITTLER_ONTARIO =
  "https://www.littler.com/news-analysis/asap/canada-new-ontario-job-posting-requirements-force-january-1-2026";

const article: BlogArticle = {
  slug: "is-it-a-ghost-job",
  title: "É uma vaga fantasma? Como saber se estão contratando",
  crumb: "Vagas fantasma",
  description:
    "Como identificar uma vaga fantasma: seis verificações antes de se candidatar, da página de carreiras da empresa até as contratações recentes dela.",
  topic: "Busca de emprego",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Uma vaga fantasma é um anúncio para uma vaga que a empresa não está preenchendo de verdade, ou que não pretende preencher tão cedo. De fora, você não tem como provar, mas seis verificações rápidas dizem se a vaga merece o seu melhor esforço ou uma candidatura de dois minutos.",
  top: {
    kind: "checklist",
    title: "Seis sinais de que a vaga é real",
    intro:
      "Quanto mais verificações uma vaga passa, mais provável é que alguém esteja contratando agora. Uma vaga que falha na maioria merece menos do seu tempo, não nenhum.",
    items: [
      "A mesma vaga aparece na página de carreiras da própria empresa.",
      "Foi publicada há pouco tempo, e não vem sendo republicada várias vezes há meses.",
      "A empresa publicou outras vagas nas últimas semanas.",
      "O anúncio cita uma equipe, um gestor, um local ou um projeto real, não só atividades genéricas.",
      "Ela pede mais ou menos os mesmos anos e habilidades que vagas parecidas abertas.",
      "Há um recrutador ou um gestor com nome a quem você pode perguntar.",
    ],
  },
  sections: [
    {
      id: "ghost-job-vs-scam",
      title: "Vaga fantasma ou golpe? Riscos diferentes",
      blocks: [
        {
          type: "p",
          text: `O Indeed descreve as vagas fantasma como anúncios de emprego online para vagas que não existem, incluindo as que a empresa não pretende preencher tão cedo ([Indeed](${INDEED_GHOST_JOBS}), em inglês). Uma vaga fantasma te faz perder tempo. Um golpe é pior: ele é feito para ficar com o seu dinheiro ou os seus dados pessoais.`,
        },
        {
          type: "table",
          caption: "Como elas se diferenciam",
          head: ["", "Vaga fantasma", "Vaga falsa (golpe)"],
          rows: [
            ["Quem publica", "Uma empresa real", "Alguém fingindo contratar"],
            ["O que você perde", "Tempo e expectativa", "Dinheiro, identidade ou dados bancários"],
            [
              "Sinais típicos",
              "Antiga, republicada, vaga, ninguém responde",
              "Pagar (por Pix, por exemplo) para começar, entrevistas só por chat ou WhatsApp, cheques para depositar, pedem CPF e documentos muito cedo",
            ],
            [
              "O que fazer",
              "Se candidate com pouco esforço ou deixe passar",
              "Não responda; denuncie",
            ],
          ],
        },
        {
          type: "p",
          text: `Se uma mensagem ou uma vaga parecer estranha, cole no detector gratuito [Essa vaga é golpe?](${SEO_PATHS.scamCheck}) para ver os sinais de alerta antes de responder. Nos Estados Unidos, a Comissão Federal de Comércio (FTC) tem um guia sobre [golpes de emprego](${FTC_JOB_SCAMS}) (em inglês); no Brasil, você pode registrar um boletim de ocorrência na polícia e denunciar o anúncio ao site de vagas onde o encontrou.`,
        },
        {
          type: "p",
          text: "Nem toda vaga sem resposta é fantasma. O Indeed lista motivos comuns para você não ter retorno: candidaturas demais, cronogramas que atrasam, orçamentos adiados e planos que mudam. Algumas empresas, além disso, mantêm vagas abertas o ano todo de propósito, para contratar de forma contínua (o chamado banco de talentos).",
        },
      ],
    },
    {
      id: "check-the-careers-page",
      title: "Verificação 1: a vaga está na página de carreiras da própria empresa?",
      blocks: [
        {
          type: "p",
          text: "Os sites de vagas copiam anúncios uns dos outros, e as cópias podem continuar no ar quando a empresa já encerrou a vaga. Entre no site da empresa, procure a seção Carreiras, Trabalhe conosco ou Careers, e procure a vaga. Se ela estiver lá, a empresa pelo menos continua anunciando. Se só estiver em um site de vagas, se candidate pela página da empresa se encontrar a vaga ali, ou desconfie da cópia.",
        },
        {
          type: "p",
          text: "As vagas do Otto vêm das páginas de carreiras das próprias empresas (como as páginas no Greenhouse, Lever, Ashby e Workday), então uma vaga que você encontra no Otto leva ao anúncio da própria empresa.",
        },
      ],
    },
    {
      id: "check-the-date",
      title: "Verificação 2: qual a idade da vaga, e ela foi republicada?",
      blocks: [
        {
          type: "p",
          text: "Procure a data de publicação na página da empresa, não só o “publicada há 2 dias” do site de vagas, que pode contar a partir de quando o site copiou o anúncio. Uma vaga aberta há meses, ou que reaparece com data nova a cada poucas semanas, ou é difícil de preencher ou não está sendo preenchida. Vale saber as duas coisas antes de gastar uma tarde em uma candidatura personalizada.",
        },
      ],
    },
    {
      id: "check-recent-hiring",
      title: "Verificação 3: a empresa está contratando alguma coisa agora?",
      blocks: [
        {
          type: "p",
          text: "Uma empresa com as contratações congeladas pode continuar com vagas antigas publicadas. Uma empresa que publicou várias vagas novas neste mês tem mais chance de estar preenchendo essas vagas.",
        },
        {
          type: "p",
          text: `A página gratuita de [sinais de contratação](${SEO_PATHS.hiringSignals}) do Otto mostra quais empresas publicaram vagas para um cargo ou uma habilidade nas últimas semanas, contadas a partir das páginas de carreiras das próprias empresas. Procure o cargo que você quer e veja se a empresa aparece. Também vale procurar notícias recentes sobre demissões ou uma rodada de investimento.`,
        },
      ],
    },
    {
      id: "check-the-post",
      title: "Verificação 4: o anúncio é específico e pede coisas normais?",
      blocks: [
        {
          type: "p",
          text: "Vagas reais costumam citar algo concreto: a equipe, para quem a vaga se reporta, uma cidade ou fuso horário, as ferramentas, um projeto. Um anúncio que poderia descrever a vaga em qualquer empresa pode ter sido escrito para juntar currículos, mais do que para preencher uma posição.",
        },
        {
          type: "p",
          text: `Confira também se ela pede mais ou menos o mesmo que vagas parecidas. O [verificador de vagas](${SEO_PATHS.jobPostChecker}), gratuito, mostra quantos anos e quais habilidades as vagas abertas parecidas do mesmo nível pedem. Uma vaga júnior que pede oito anos de experiência é sinal de que o anúncio não foi escrito com cuidado.`,
        },
      ],
    },
    {
      id: "ask-a-person",
      title: "Verificação 5: há alguém a quem perguntar?",
      blocks: [
        {
          type: "p",
          text: "Se o anúncio ou a página de carreiras da empresa citam um recrutador, pergunte direto. Uma linha basta:",
        },
        {
          type: "example",
          title: "Uma pergunta para o recrutador",
          context: "Inventada; enviada antes de se candidatar",
          text: "Oi, Paula! Tenho interesse na vaga de analista de operações publicada na página de carreiras da empresa. Antes de me candidatar, a equipe ainda está entrevistando para ela? Obrigado, Alex",
          why: "É educada, se responde em uma linha, e um recrutador real com uma vaga ativa costuma dizer que sim e contar o que procura.",
        },
      ],
    },
    {
      id: "rules-on-ghost-jobs",
      title: "Vaga fantasma é ilegal?",
      blocks: [
        {
          type: "p",
          text: `Na maioria dos lugares, não existe nenhuma norma que proíba. Uma exceção que verificamos: em Ontário (Canadá), empresas com 25 funcionários ou mais precisam informar, nos anúncios públicos publicados a partir de 1º de janeiro de 2026, se a vaga corresponde a uma posição existente, e precisam dizer a quem entrevistaram se uma decisão foi tomada em até 45 dias depois da última entrevista ([Governo de Ontário](${ONTARIO_POSTINGS}), [Littler](${LITTLER_ONTARIO}), em inglês).`,
        },
        {
          type: "p",
          text: "Propostas em outros lugares vão e vêm, então consulte o Ministério do Trabalho ou a autoridade trabalhista do seu país antes de considerar qualquer uma como certa.",
        },
      ],
    },
    {
      id: "apply-anyway",
      title: "Vale se candidatar mesmo assim?",
      blocks: [
        {
          type: "p",
          text: "Muitas vezes sim, mas com menos esforço. Se uma vaga falha na maioria das verificações, mande o seu bom currículo padrão e siga em frente; guarde as candidaturas personalizadas e as mensagens pessoais para as vagas que passam. Assim uma vaga fantasma te custa minutos, não uma tarde.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Para as vagas que passam, cole o anúncio e o seu currículo na verificação de compatibilidade gratuita para ver quais habilidades da vaga aparecem no seu currículo antes de adaptar qualquer coisa.",
        },
        {
          type: "p",
          text: `Se você também não tem retorno de vagas reais, o problema pode ser o currículo, não o mercado: faça o [diagnóstico do currículo em 10 minutos](${blogPath("why-am-i-not-getting-interviews")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "O que é uma vaga fantasma?",
      answer:
        "Um anúncio de emprego para uma vaga que a empresa não está preenchendo ativamente, ou que não pretende preencher tão cedo. Pode ser um anúncio antigo que ninguém tirou do ar, um mantido para juntar currículos ou uma vaga congelada depois de publicada.",
    },
    {
      question: "Como saber se uma empresa está contratando de verdade?",
      answer:
        "Confira se a vaga está na página de carreiras da própria empresa, se foi publicada há pouco tempo e se a empresa publicou outras vagas recentemente. A página gratuita de sinais de contratação do Otto mostra quais empresas publicaram vagas para um cargo nas últimas semanas.",
    },
    {
      question: "Existem vagas fantasma no LinkedIn, na Catho ou na Vagas.com?",
      answer:
        "Qualquer site de vagas pode ter, porque os sites copiam anúncios e podem mantê-los no ar depois que a empresa encerra a vaga. Olhar a página de carreiras da própria empresa é o jeito mais rápido de saber.",
    },
    {
      question: "Vaga fantasma é o mesmo que vaga falsa?",
      answer:
        "Não. Uma vaga fantasma vem de uma empresa real que não está preenchendo a vaga. Uma vaga falsa é um golpe feito para ficar com o seu dinheiro ou os seus dados pessoais. Se alguém pedir para você pagar, depositar um cheque ou passar os seus dados bancários logo de cara, pare e confira.",
    },
    {
      question: "Vaga fantasma é ilegal?",
      answer:
        "Normalmente não. Ontário (Canadá) agora exige que empresas com 25 funcionários ou mais informem se um anúncio público corresponde a uma posição existente. Consulte as regras do seu país, porque elas mudam.",
    },
  ],
  tools: ["scamCheck", "jobMatch", "resumeChecker"],
  related: [
    "entry-level-jobs-requiring-experience",
    "why-am-i-not-getting-interviews",
    "follow-up-email-after-applying",
  ],
};

export default article;
