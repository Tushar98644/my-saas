import { blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "questions-to-ask-a-startup-before-joining",
  title: "Perguntas para fazer a uma startup antes de entrar",
  crumb: "Perguntas para uma startup",
  description:
    "O que perguntar a uma startup antes de aceitar a proposta: runway, investimento, equipe, a vaga e as stock options. Lista para copiar e sinais de alerta.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Antes de entrar em uma startup, pergunte quanto tempo o dinheiro dura, como ela se financia, com quem você vai trabalhar, o que vai fazer de verdade e quais são exatamente as suas ações ou opções. Bons fundadores esperam essas perguntas e respondem com clareza. Copie a lista abaixo nas suas anotações para as últimas entrevistas.",
  top: {
    kind: "checklist",
    title: "A lista",
    intro:
      "Você não precisa de todas as respostas na primeira conversa. Faça as perguntas sobre dinheiro e sobre a vaga antes da etapa final, e as de ações quando já tiver uma proposta.",
    items: [
      "Quantos meses de runway (caixa) vocês têm no ritmo de gasto atual?",
      "Quando foi a última rodada, de quanto e com quem? Quando pretendem captar a próxima?",
      "Vocês têm receita? Ela cresce, e de quantos clientes vem?",
      "Por que esta vaga está aberta agora, e o que acontece se a contratação não der certo?",
      "Para quem vou reportar e com quem vou trabalhar no dia a dia?",
      "Como seria o sucesso nos meus primeiros 90 dias e no primeiro ano?",
      "Quantas pessoas saíram no último ano, e por quê?",
      "Quantas opções vocês me oferecem e quantas ações existem no total?",
      "Qual é o preço de exercício e quando foi a última avaliação 409A (se a empresa for dos EUA)?",
      "Qual é o cronograma de vesting e o cliff, e quanto tempo tenho para exercer se eu sair?",
      "O que acontece com as minhas ações se a empresa for vendida?",
    ],
  },
  sections: [
    {
      id: "money",
      title: "Dinheiro: runway, investimento e receita",
      blocks: [
        {
          type: "p",
          text: "Runway são os meses que restam a uma startup antes de o dinheiro acabar. Ryan Choi, da Y Combinator, recomenda perguntar sobre o runway, o burn rate (quanto custa manter a empresa a cada mês) e os planos de captação, e escolher uma startup com runway suficiente para atravessar uma fase ruim ([Y Combinator](https://www.ycombinator.com/blog/how-to-pick-the-right-startup-to-work-for)).",
        },
        {
          type: "ul",
          items: [
            "**“Quantos meses de runway vocês têm?”** Um número claro é bom sinal. “Estamos bem” não é resposta.",
            "**“Quando vocês captaram a última rodada e quando vem a próxima?”** Uma empresa que captou há pouco tempo tem mais folga; uma que está prestes a captar depende de essa rodada dar certo.",
            "**“De onde vem a receita?”** Quantos clientes existem e se um só pesa mais que todos os outros.",
            "**“O que vocês cortariam se a próxima rodada demorasse mais?”** Assim você vê como os fundadores pensam sobre risco.",
          ],
        },
        {
          type: "p",
          text: "Parte disso você mesmo pode conferir. Por exemplo, nos EUA muitas startups registram um Form D público na SEC depois de uma rodada privada ([SEC](https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/form-d)), que dá para buscar no [EDGAR](https://www.sec.gov/edgar/search/). No Brasil, procure a rodada na imprensa de negócios e os dados da empresa na Junta Comercial ou na consulta de CNPJ.",
        },
      ],
    },
    {
      id: "team",
      title: "Equipe: os fundadores e seus colegas",
      blocks: [
        {
          type: "ul",
          items: [
            "**“Como os fundadores se conheceram e como dividem as decisões?”**",
            "**“Por que esta vaga está aberta?”** Vaga nova, substituição ou uma lacuna que até agora outra pessoa cobria.",
            "**“Quem saiu no último ano, e por quê?”** Alguma rotatividade é normal; um padrão, não.",
            "**“Posso conversar com alguém que seria meu colega?”** Uma boa startup diz que sim.",
          ],
        },
        {
          type: "p",
          text: "O conselho de Ryan Choi é julgar os fundadores pela qualidade das respostas: procure respostas “thoughtful and balanced” (pensadas e equilibradas), que contem o lado bom e o ruim ([Y Combinator](https://www.ycombinator.com/blog/how-to-pick-the-right-startup-to-work-for)).",
        },
      ],
    },
    {
      id: "role",
      title: "Sua vaga: o que você vai fazer de verdade",
      blocks: [
        {
          type: "ul",
          items: [
            "**“No que vou trabalhar no primeiro mês?”** Uma resposta concreta significa que pensaram na contratação.",
            "**“Como é o sucesso em 90 dias e em um ano?”** Você vai ser avaliado por isso, então tenha por escrito.",
            "**“Pelo que serei responsável e o que vou dividir com outras pessoas?”** Em uma empresa pequena, você vai fazer vários trabalhos. Saiba quais.",
            "**“Como as prioridades são definidas e com que frequência mudam?”**",
            "**“Como é a rotina em uma semana normal e em uma semana de lançamento?”**",
            "**“A contratação é CLT ou PJ?”** No Brasil, muitas startups contratam como PJ. Isso muda férias, 13º, FGTS e aviso prévio, então compare as propostas pelo total, não só pelo valor mensal.",
          ],
        },
      ],
    },
    {
      id: "equity",
      title: "Ações: as condições que você precisa ter por escrito",
      blocks: [
        {
          type: "note",
          text: "Isto é informação geral, não aconselhamento financeiro, jurídico ou tributário. Leia os seus próprios documentos e fale com um contador antes de exercer qualquer coisa. Os termos da tabela (409A, ISO, opções não qualificadas) são dos EUA; se a startup for brasileira, pergunte que tipo de plano é (stock options, phantom shares, partnership) e como ele é tributado no Brasil.",
        },
        {
          type: "table",
          caption: "Perguntas sobre ações e por que cada uma importa",
          head: ["Pergunta", "Por que importa"],
          rows: [
            [
              "Quantas opções, e quantas ações existem no total (totalmente diluídas)?",
              "O número de opções sozinho não diz nada; você precisa dos dois números para saber que parte da empresa teria.",
            ],
            [
              "Qual é o preço de exercício e quando foi a última avaliação 409A?",
              "O preço de exercício é o que você pagaria por ação. Nas empresas privadas dos EUA, ele é definido igual ou acima do valor de mercado segundo uma avaliação 409A.",
            ],
            [
              "Qual é o cronograma de vesting e o cliff?",
              "Um cronograma comum é de quatro anos com cliff de um ano: se você sair antes de completar o primeiro ano, não leva nada.",
            ],
            [
              "Quanto tempo tenho para exercer se eu sair?",
              "A Carta diz que o prazo costuma ser de 90 dias; depois disso, as opções não exercidas expiram. Algumas empresas dão mais tempo.",
            ],
            [
              "São ISOs ou opções não qualificadas?",
              "Nos EUA, o IRS tributa os dois tipos de forma diferente, inclusive em quando os impostos são pagos.",
            ],
            [
              "O que acontece se a empresa for vendida?",
              "Alguns planos aceleram o vesting em uma venda (aceleração); muitos não.",
            ],
            [
              "Posso exercer antes do prazo (early exercise)?",
              "Algumas empresas deixam você comprar ações antes do vesting, o que pode mudar como elas são tributadas.",
            ],
          ],
        },
        {
          type: "p",
          text: "Fontes (em inglês): [Carta sobre stock options](https://carta.com/learn/equity/stock-options/), [Carta sobre o prazo de exercício](https://carta.com/learn/equity/leaving-company/post-termination-exercise-period/), [IRS Topic 427](https://www.irs.gov/taxtopics/tc427).",
        },
        {
          type: "p",
          text: "Pergunte também quanto dinheiro os investidores recuperariam primeiro em uma venda. Os investidores costumam ter ações preferenciais, que recebem antes das ações ordinárias dos funcionários, então um preço de venda que parece alto pode deixar pouco para quem tem ações ordinárias.",
        },
      ],
    },
    {
      id: "how-to-ask",
      title: "Como e quando perguntar",
      blocks: [
        {
          type: "ol",
          items: [
            "**Primeiras conversas:** pergunte sobre a vaga e a equipe. Mostra interesse pelo trabalho.",
            "**Antes da etapa final:** pergunte sobre runway, investimento e receita. Nessa altura, é normal.",
            "**Depois da proposta:** faça todas as perguntas sobre ações e peça as respostas por escrito. É quando você tem mais poder de negociação.",
            "**Anote.** Guarde as respostas junto com a proposta para poder comparar duas propostas de forma justa.",
          ],
        },
        {
          type: "example",
          title: "Perguntar sobre runway sem parecer nervoso",
          context: "Inventado; dito em uma entrevista final",
          text: "Estou muito animado com a vaga e quero entrar sabendo onde estou me metendo. Quantos meses de runway vocês têm no ritmo de gasto atual, e qual é o plano para a próxima rodada?",
          why: "Liga a pergunta ao compromisso, não à dúvida, e pede um número e um plano de uma vez.",
        },
      ],
    },
    {
      id: "red-flags",
      title: "Sinais de alerta",
      blocks: [
        {
          type: "ul",
          items: [
            "Os fundadores não dão um número de runway, nem aproximado.",
            "Dizem quantas opções você terá, mas não o total de ações, ou dizem que o preço de exercício “não é importante”.",
            "Não há proposta por escrito, ou pressionam você a aceitar em um dia.",
            "Ninguém sabe descrever no que você trabalharia no primeiro mês.",
            "Várias pessoas na sua função saíram no último ano.",
            "As respostas mudam conforme a pessoa a quem você pergunta.",
          ],
        },
        {
          type: "p",
          text: "Um único sinal de alerta nem sempre é motivo para dizer não. Pergunte sobre ele diretamente; o jeito como respondem diz muito.",
        },
      ],
    },
    {
      id: "next-steps",
      title: "Próximos passos",
      blocks: [
        {
          type: "p",
          text: `Ainda em dúvida se uma startup é para você? Leia [startup ou empresa grande](${blogPath("startup-vs-big-company")}). Ainda procurando a certa? Veja [como encontrar vagas em startups](${blogPath("how-to-find-startup-jobs")}) e [como conseguir emprego em uma startup da YC](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
        {
          type: "tool",
          tool: "scamCheck",
          text: "Recebeu uma proposta de uma startup de que nunca ouviu falar, só por chat, que logo pede dinheiro ou dados bancários? Cole a mensagem no detector gratuito de golpes de emprego antes de responder.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "É falta de educação perguntar a uma startup sobre o runway?",
      answer:
        "Não. Os investidores perguntam isso aos fundadores o tempo todo, e bons fundadores também esperam isso dos candidatos. Pergunte antes da etapa final, como alguém que quer entrar sabendo onde está se metendo.",
    },
    {
      question: "Que perguntas sobre ações devo fazer antes de aceitar?",
      answer:
        "Quantas opções e quantas ações existem no total, o preço de exercício e a data da última avaliação 409A (nos EUA), o cronograma de vesting e o cliff, quanto tempo você tem para exercer se sair, de que tipo são as opções e o que acontece se a empresa for vendida.",
    },
    {
      question: "Como calculo quanto valem as minhas ações em uma startup?",
      answer:
        "Divida as suas opções pelo total de ações totalmente diluídas para ver a sua parte, e lembre que elas só valem algo se a empresa for vendida ou abrir capital a um bom preço. Trate como um possível extra, não como salário.",
    },
    {
      question: "Quanto runway deveria ter uma startup em que vou entrar?",
      answer:
        "Não existe um número único. O conselho da YC é procurar runway suficiente para atravessar uma fase ruim e captar a próxima rodada. Peça o número e o plano caso a próxima rodada demore mais.",
    },
    {
      question: "Devo fazer essas perguntas na primeira entrevista?",
      answer:
        "Pergunte sobre a vaga e a equipe no começo. Deixe runway e investimento para as etapas seguintes, e as ações para quando tiver uma proposta, que é quando você tem mais poder de negociação.",
    },
  ],
  tools: ["scamCheck", "jobMatch"],
  related: [
    "startup-vs-big-company",
    "how-to-get-a-job-at-a-yc-startup",
    "how-to-find-startup-jobs",
  ],
};

export default article;
