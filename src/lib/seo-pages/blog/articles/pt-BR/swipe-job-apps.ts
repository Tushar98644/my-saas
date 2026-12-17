import { FREE_JOB_MATCHES } from "@/config/plans";
import { planPrice } from "@/lib/billing/prices";
import { ROUTES } from "@/components/site/routes";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { blogPath } from "../../../paths";

// Each app's own page, read 2026-12-17. Prices change; the article says when they were read.
const SORCE_APP = "https://apps.apple.com/us/app/sorce-ai-job-search/id6504584959";
const SORCE_YC = "https://www.ycombinator.com/companies/sorce";
const IRIS_SITE = "https://irisjobs.live";
const IRIS_APP = "https://apps.apple.com/app/id6761863089";
const JOBSWIPE_APP = "https://apps.apple.com/us/app/-/id949875493";

const PRO = planPrice("pro", "month");

const article: BlogArticle = {
  slug: "swipe-job-apps",
  title: "Tinder de vagas: apps de swipe comparados (2026)",
  crumb: "Apps de vagas com swipe",
  description:
    "Tinder de vagas: comparamos Sorce, Iris, JobSwipe e Otto Sensei. Quais se candidatam por você, quais só salvam a vaga e quanto cada um custa em 2026.",
  topic: "Busca de emprego",
  published: "2026-12-17",
  updated: "2026-12-17",
  author: BLOG_AUTHOR,
  lead: "Sim, existem apps de vagas que funcionam como o Tinder: você vê uma vaga por vez e desliza para a direita ou para a esquerda. A grande diferença entre eles é o que o deslize para a direita faz. No Sorce e no Iris, ele envia uma candidatura por você. No JobSwipe e no Otto Sensei, ele salva a vaga, e você mesmo se candidata. Veja como os quatro se comparam, com os preços publicados em 17 de dezembro de 2026.",
  top: {
    kind: "checklist",
    title: "Escolha um em 30 segundos",
    intro: "Responda a estas perguntas e vá direto ao app que combina com você.",
    items: [
      "Quer que um app envie as candidaturas por você? Veja o Sorce (iPhone) ou o Iris (iPhone, Android, web).",
      "Quer uma lista de vagas grátis e se candidatar você mesmo? JobSwipe (iPhone).",
      "Quer vagas compatíveis com o seu currículo todo dia, salvas com um swipe, e se candidatar você mesmo? Otto Sensei (qualquer navegador).",
      "Na dúvida? Comece por um app que salva, não por um que envia, para que nada saia sem você ter lido.",
    ],
  },
  sections: [
    {
      id: "compared",
      title: "Os quatro apps lado a lado",
      blocks: [
        {
          type: "table",
          caption:
            "O que o swipe para a direita faz em cada app, segundo a página de cada um (lida em 17 de dezembro de 2026; preços em dólares americanos)",
          head: ["App", "Onde", "Swipe para a direita", "Preço"],
          rows: [
            [
              `[Sorce](${SORCE_APP})`,
              "iPhone",
              "A IA dele se candidata no site da empresa",
              "Download grátis; passes dentro do app, como $14.99 por semana ou $39.99 por mês",
            ],
            [
              `[Iris](${IRIS_SITE})`,
              "iPhone, Android, web",
              "A IA dele preenche e envia a candidatura",
              "Começa grátis; um plano de teste de $9.99 cobre 30 candidaturas a cada 14 dias",
            ],
            [
              `[JobSwipe](${JOBSWIPE_APP})`,
              "iPhone",
              "Coloca a vaga na sua lista",
              "Grátis, sem compras dentro do app",
            ],
            [
              `[Otto Sensei](${ROUTES.home})`,
              "Navegador, mais uma extensão do Chrome",
              "Salva a vaga; você se candidata",
              `Grátis: ${FREE_JOB_MATCHES} vagas compatíveis por dia. Pro: ${PRO} por mês`,
            ],
          ],
        },
        {
          type: "p",
          text: "Os preços dos apps mudam com frequência, e a App Store lista cada compra dentro do app sem sempre dizer a que plano ela pertence. Confira o preço dentro do app antes de pagar.",
        },
      ],
    },
    {
      id: "apply-or-save",
      title: "Deslizar para se candidatar ou para salvar?",
      blocks: [
        {
          type: "p",
          text: "Esta é a escolha que importa. Um app que se candidata com o swipe transforma um gesto em uma candidatura enviada. É rápido, e é a principal promessa do Sorce e do Iris. O preço é o controle: você não vê o formulário, as perguntas de triagem nem as respostas antes de elas saírem.",
        },
        {
          type: "p",
          text:
            "Um app que salva com o swipe só monta uma lista. Você ainda abre cada vaga e se candidata, mas escolhe o que vai no formulário. Isso pesa mais em formulários com perguntas eliminatórias, como autorização de trabalho, anos de experiência ou um registro profissional obrigatório. Uma resposta errada ali pode encerrar a candidatura antes que uma pessoa a leia ([como funcionam as perguntas eliminatórias](" +
            blogPath("instant-rejection-knockout-questions") +
            ")).",
        },
        {
          type: "ul",
          items: [
            "**Escolha deslizar para se candidatar** se você se candidata a muitas vagas parecidas, suas respostas quase não mudam e a velocidade importa mais do que cada candidatura.",
            "**Escolha deslizar para salvar** se você se candidata a menos vagas e mais alinhadas, os formulários fazem perguntas diferentes ou você quer adaptar o currículo para cada uma.",
          ],
        },
      ],
    },
    {
      id: "sorce",
      title: "Sorce: deslize para a direita e uma IA se candidata",
      blocks: [
        {
          type: "p",
          text: `O Sorce é um app para iPhone de uma empresa da Y Combinator. A página dele na YC diz que, quando você desliza para a direita, o agente de IA se candidata em seu nome no site da empresa ([Y Combinator](${SORCE_YC})). O download é grátis. A App Store lista compras dentro do app que incluem um passe de uma semana por $14.99, um passe de um mês por $39.99 e pacotes de créditos ([App Store](${SORCE_APP})).`,
        },
        {
          type: "p",
          text: "Serve para quem quer volume e não se importa de deixar um software responder os formulários. Se você usa Android ou prefere o notebook, hoje ele não é uma opção.",
        },
      ],
    },
    {
      id: "iris",
      title: "Iris: a mesma ideia em mais aparelhos",
      blocks: [
        {
          type: "p",
          text: `O Iris se apresenta como “o Tinder das vagas com uma IA que se candidata”. No swipe para a direita, a IA dele preenche e envia a candidatura. Funciona no iPhone, no Android e na web, começa grátis sem cartão e anuncia um plano de teste de $9.99 com 30 candidaturas a cada 14 dias ([Iris](${IRIS_SITE})). A App Store mostra também planos mensais e trimestrais mais caros, de até $59.99 por mês ([App Store](${IRIS_APP})).`,
        },
      ],
    },
    {
      id: "jobswipe",
      title: "JobSwipe: uma lista de vagas grátis",
      blocks: [
        {
          type: "p",
          text: `O JobSwipe é o mais simples dos quatro: deslize para a direita para colocar a vaga na sua lista e para a esquerda para descartá-la. Ele cobre vagas de meio período, tempo integral, para estudantes, para recém-formados, remotas e de nível de entrada, e a App Store o lista como grátis e sem compras dentro do app ([App Store](${JOBSWIPE_APP})). Ele não se candidata por você, então você ainda vai à página de cada vaga.`,
        },
      ],
    },
    {
      id: "otto-sensei",
      title: "Otto Sensei: deslize vagas compatíveis com seu currículo",
      blocks: [
        {
          type: "p",
          text: "O Otto Sensei é nosso, então leia esta parte sabendo disso. O Otto lê todo dia vagas abertas nas páginas de carreira das empresas e em feeds públicos de vagas e as compara com o seu currículo. Na página Vagas, elas chegam como um baralho de cartas, uma por vez:",
        },
        {
          type: "ul",
          items: [
            "**Deslize para a direita** para salvar uma vaga. Cada carta também pergunta do que você gosta na vaga: o cargo, a empresa, o local ou as habilidades que você tem em comum com ela.",
            "**Deslize para a esquerda** para passar. O Otto pergunta o motivo (o cargo, o nível, o local, as habilidades ou outra coisa). Depois de três passes pelo mesmo nível, local ou tipo de cargo em 60 dias, o Otto tira essas vagas das suas recomendações. Ele nunca tira o seu próprio nível nem o cargo que você pediu.",
            "**Você se candidata.** O Otto nunca clica em Enviar. No Pro, a extensão do Chrome preenche a candidatura com o seu currículo no próprio formulário da vaga, e você confere e envia.",
          ],
        },
        {
          type: "p",
          text: `Funciona no navegador, então não há nada para instalar para testar. O plano grátis mostra ${FREE_JOB_MATCHES} vagas compatíveis por dia. O Pro custa ${PRO} por mês e mostra todas, com filtros, currículo adaptado para cada vaga e o preenchimento de formulários da extensão ([preços](${ROUTES.pricing})).`,
        },
        { type: "tool", tool: "jobMatch" },
      ],
    },
    {
      id: "tips",
      title: "Como aproveitar ao máximo qualquer app de vagas com swipe",
      blocks: [
        {
          type: "ol",
          items: [
            "**Atualize o currículo antes de começar.** Todos estes apps buscam vagas ou se candidatam a partir dele, então um currículo antigo traz vagas piores e candidaturas piores.",
            "**Deslize em uma sessão curta por dia.** Dez swipes com atenção valem mais que cem rápidos, porque cada swipe para a direita é uma candidatura ou uma vaga que você vai ter que acompanhar.",
            "**Quando o app perguntar, passe com um motivo.** É assim que o baralho aprende o que você não quer.",
            "**Abra as vagas salvas no mesmo dia.** Vagas fecham sem aviso, e uma vaga salva que você nunca abre é uma vaga à qual você nunca se candidatou.",
            "**Registre o que você enviou.** Anote a empresa, o cargo, a data e a versão do currículo, para que a ligação de um recrutador não te pegue chutando.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "Existe um Tinder de vagas de emprego?",
      answer:
        "Sim. Sorce, Iris, JobSwipe e Otto Sensei mostram uma vaga por vez e deixam você deslizar para a direita ou para a esquerda. Sorce e Iris se candidatam por você no swipe para a direita; JobSwipe e Otto Sensei salvam a vaga e você mesmo se candidata.",
    },
    {
      question: "Qual app de vagas com swipe é grátis?",
      answer: `O JobSwipe aparece como grátis e sem compras dentro do app. O Otto Sensei é grátis para ${FREE_JOB_MATCHES} vagas compatíveis por dia. Sorce e Iris têm download grátis, mas se candidatar a muitas vagas exige um passe ou plano pago.`,
    },
    {
      question: "É seguro deixar um app se candidatar a vagas por mim?",
      answer:
        "É uma troca: você ganha tempo, mas não vê as respostas que são enviadas. Perguntas de triagem sobre autorização de trabalho, experiência ou registros profissionais podem te eliminar em segundos, então veja como o app responde a elas antes de deixá-lo se candidatar.",
    },
    {
      question: "Os apps de vagas com swipe funcionam no Android?",
      answer:
        "O Iris aparece no iPhone, no Android e na web. O Otto Sensei funciona em qualquer navegador. Sorce e JobSwipe aparecem na App Store da Apple.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: ["how-to-get-past-ats", "instant-rejection-knockout-questions", "why-am-i-not-getting-interviews"],
};

export default article;
