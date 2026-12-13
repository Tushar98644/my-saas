import { SEO_PATHS, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "startup-vs-big-company",
  title: "Trabalhar em startup ou em empresa grande?",
  crumb: "Startup ou empresa grande",
  description:
    "Startup ou empresa grande? Compare salário, ações, aprendizado, risco e ritmo, entenda o básico das stock options e decida com seis perguntas claras.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Uma empresa grande costuma trocar um pouco de liberdade por um salário mais estável, benefícios e estrutura. Uma startup costuma trocar um pouco de segurança por mais escopo, mais velocidade e ações que talvez valham algo um dia, ou talvez não. Nenhuma é melhor; a certa depende da sua situação financeira, do risco que você aceita e do que quer aprender agora.",
  top: {
    kind: "checklist",
    title: "Seis perguntas para decidir",
    intro:
      "Responda com sinceridade. Se quase todas as suas respostas apontam para um lado, essa é a sua direção; a tabela abaixo explica por quê.",
    items: [
      "Eu conseguiria pagar as minhas contas por vários meses se este emprego acabasse de repente?",
      "Quero aprender muitas coisas rápido, ou me aprofundar em uma com bons mentores?",
      "Fico à vontade com prioridades pouco claras que mudam todo mês?",
      "Aceitaria um salário menor agora em troca de ações que podem não valer nada?",
      "Quero um nome conhecido no currículo ou uma história sobre o que eu construí?",
      "Preciso de carteira assinada (CLT), patrocínio de visto, horário fixo ou benefícios que uma empresa pequena talvez não ofereça?",
    ],
  },
  sections: [
    {
      id: "side-by-side",
      title: "Startup ou empresa grande, lado a lado",
      blocks: [
        {
          type: "table",
          caption: "Como elas normalmente se comparam (cada empresa é diferente)",
          head: ["", "Startup", "Empresa grande"],
          rows: [
            [
              "Salário",
              "Muitas vezes mais baixo nas fases iniciais; se aproxima do mercado quando a empresa cresce",
              "Normalmente estável, com faixas salariais definidas e reajustes periódicos",
            ],
            [
              "Ações",
              "Stock options são comuns; só valem algo se a empresa for vendida ou abrir capital",
              "Muitas vezes ações (RSUs) de uma empresa listada em bolsa, que você pode vender depois do vesting",
            ],
            [
              "Benefícios",
              "Variam muito; podem ser básicos nas fases iniciais, e muitas contratam como PJ",
              "Normalmente mais completos, com políticas definidas",
            ],
            [
              "Escopo",
              "Amplo: você vai fazer partes de vários trabalhos",
              "Mais estreito e profundo, com uma descrição de cargo clara",
            ],
            [
              "Aprendizado",
              "Rápido e autodidata, fazendo",
              "Estruturado, com treinamento e mentores",
            ],
            [
              "Ritmo",
              "Rápido; os planos mudam com frequência",
              "Mais lento; mais processos e aprovações",
            ],
            [
              "Risco",
              "A empresa pode ficar sem dinheiro ou mudar de rumo",
              "Também há demissões, mas a empresa em si raramente desaparece",
            ],
            [
              "O que o seu currículo diz",
              "O que você construiu e liderou",
              "Um nome conhecido e um nível claro",
            ],
          ],
        },
        {
          type: "p",
          text: "O tamanho não é a única coisa que importa. Um bom gestor e uma boa equipe, em qualquer uma das duas, costumam importar mais que o tipo de empresa.",
        },
      ],
    },
    {
      id: "pay-and-equity",
      title: "Salário e ações: o básico, em palavras simples",
      blocks: [
        {
          type: "note",
          text: "Isto é informação geral, não aconselhamento financeiro ou tributário. As condições das ações mudam conforme a empresa e o país; leia os seus próprios documentos e fale com um contador antes de decidir.",
        },
        {
          type: "ul",
          items: [
            "As **stock options** (opções de compra de ações) dão a você o direito de comprar ações da empresa mais tarde por um preço fixo, o **preço de exercício**. Você paga esse preço para **exercê-las**.",
            "O **vesting** é como você vai conquistando as opções ao longo do tempo. Um cronograma comum é de quatro anos com **cliff de um ano**: nada é liberado até o seu primeiro aniversário na empresa, e depois o resto é liberado em parcelas regulares ([Carta](https://carta.com/learn/equity/stock-options/)).",
            "O **prazo de exercício** é o tempo que você tem para comprar as opções já liberadas depois de sair. A Carta diz que costuma ser de 90 dias, e que depois disso as opções não exercidas expiram ([Carta](https://carta.com/learn/equity/leaving-company/post-termination-exercise-period/)).",
            "Os **impostos** dependem do tipo. Por exemplo, nos EUA o IRS diferencia as ISOs (incentive stock options) das opções não qualificadas, e conforme o tipo você pode ter que pagar ao receber, ao exercer ou ao vender ([IRS](https://www.irs.gov/taxtopics/tc427)). No Brasil as regras são outras: pergunte como o seu plano é tributado aqui.",
            "A **diluição:** quando uma startup capta mais dinheiro, ela emite ações novas, então cada ação que já existia passa a ser uma parte menor da empresa.",
          ],
        },
        {
          type: "p",
          text: "O jeito honesto de comparar propostas: avalie o salário como salário e trate as ações de uma startup como um possível extra com que você não pode contar. Se você só aceitaria a startup por causa das ações, pense de novo. E se uma proposta for CLT e a outra PJ, compare o total do ano, com férias, 13º e FGTS, não só o valor mensal.",
        },
      ],
    },
    {
      id: "learning",
      title: "Aprendizado: amplo ou profundo",
      blocks: [
        {
          type: "p",
          text: "Em uma startup, você aprende fazendo o que for preciso: o engenheiro que também fala com clientes, a pessoa de marketing que monta o analytics. Muitas vezes você vai trabalhar em coisas antes de se sentir pronto. É um aprendizado rápido, mas talvez ninguém revise o seu trabalho com cuidado.",
        },
        {
          type: "p",
          text: "Em uma empresa grande, você aprende bem uma área, com gente que faz isso há anos, com revisões de código, guias de estilo e treinamentos. É mais lento, mas os hábitos que você adquire costumam servir em qualquer lugar.",
        },
        {
          type: "p",
          text: "No começo da carreira, muita gente valoriza a mentoria de uma empresa grande; outros querem a variedade que uma startup oferece. Pergunte a si mesmo qual lacuna das suas habilidades você quer preencher primeiro.",
        },
      ],
    },
    {
      id: "risk",
      title: "Risco: o que pode dar errado",
      blocks: [
        {
          type: "ul",
          items: [
            "**Em uma startup:** o dinheiro acaba, o produto muda de rumo ou o seu cargo desaparece quando as prioridades mudam. Pergunte quantos meses de dinheiro restam à empresa (o runway) antes de entrar.",
            "**Em uma empresa grande:** demissões, reestruturações e congelamentos de contratação, muitas vezes decididos longe da sua equipe. O seu trabalho pode ser cancelado por motivos que você nunca vai saber.",
          ],
        },
        {
          type: "p",
          text: `Nos dois casos, tenha alguns meses de reserva se puder e mantenha o seu currículo atualizado. Para as perguntas que mostram quanto risco uma startup tem, veja [perguntas para fazer a uma startup antes de entrar](${blogPath("questions-to-ask-a-startup-before-joining")}).`,
        },
      ],
    },
    {
      id: "pace-and-structure",
      title: "Ritmo e estrutura",
      blocks: [
        {
          type: "p",
          text: "As startups andam rápido porque não têm escolha: uma decisão que numa empresa grande leva um mês de reuniões pode ser tomada em uma tarde. O preço é menos clareza: as prioridades mudam, os processos são mínimos e muitas vezes você mesmo vai ter que decidir.",
        },
        {
          type: "p",
          text: "As empresas grandes têm mais estrutura: níveis claros, ciclos de avaliação, horários fixos em muitas equipes e alguém cujo trabalho é ajudar você a crescer. Para algumas pessoas isso traz tranquilidade; para outras, parece lento.",
        },
      ],
    },
    {
      id: "who-each-fits",
      title: "Para quem cada uma costuma servir",
      blocks: [
        {
          type: "table",
          caption: "Um veredito rápido",
          head: ["Escolha uma startup se", "Escolha uma empresa grande se"],
          rows: [
            [
              "Você tem reserva e consegue viver um tempo com renda incerta",
              "Você precisa de salário estável, benefícios completos, carteira assinada ou patrocínio de visto",
            ],
            [
              "Você aprende melhor fazendo muitas coisas ao mesmo tempo",
              "Você quer habilidades profundas e mentores em uma área",
            ],
            [
              "Você quer ser dono de uma área inteira cedo",
              "Você quer um nível claro e um caminho para o próximo",
            ],
            [
              "Você acredita neste produto e nesta equipe em particular",
              "Você quer um nome conhecido no currículo para o próximo passo",
            ],
          ],
        },
        {
          type: "p",
          text: "Também existe um caminho do meio: uma startup em fase avançada, com receita real, costuma pagar mais perto do mercado e continua se movendo rápido.",
        },
      ],
    },
    {
      id: "next-steps",
      title: "Próximos passos",
      blocks: [
        {
          type: "p",
          text: `Pendendo para uma startup? Veja as [vagas mais recentes em startups](${SEO_PATHS.startupJobs}) e depois leia [como encontrar vagas em startups](${blogPath("how-to-find-startup-jobs")}) e [como conseguir emprego em uma startup da YC](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Seja qual for a sua escolha, cole um anúncio de vaga e o seu currículo na análise de compatibilidade gratuita para ver quais habilidades do anúncio o seu currículo já mostra.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "É melhor trabalhar em uma startup ou em uma empresa grande?",
      answer:
        "Nenhuma é melhor para todo mundo. Uma startup combina com quem tolera risco e quer escopo e velocidade; uma empresa grande, com quem quer salário estável, estrutura e habilidades profundas. A equipe e o gestor específicos costumam importar mais que o tamanho da empresa.",
    },
    {
      question: "As startups pagam menos que as empresas grandes?",
      answer:
        "Em salário, muitas vezes sim nas fases iniciais, e menos nas fases avançadas. As startups costumam acrescentar stock options, que só valem algo se a empresa for vendida ou abrir capital, então compare salário com salário.",
    },
    {
      question: "As ações de uma startup valem alguma coisa?",
      answer:
        "Podem valer, mas só se a empresa for vendida ou abrir capital a um bom preço, e muitas startups nunca chegam lá. Trate como um possível extra, leia as condições de vesting e de exercício e fale com um contador antes de exercer.",
    },
    {
      question: "Um recém-formado deveria entrar em uma startup?",
      answer:
        "Pode ser um ótimo lugar para aprender rápido, mas você vai ter menos mentoria. Se encontrar uma startup com gente experiente na sua equipe, você tem um pouco das duas coisas.",
    },
    {
      question: "Trabalhar em uma startup é mais arriscado que em uma empresa grande?",
      answer:
        "Normalmente sim, porque a própria empresa pode ficar sem dinheiro. Mas as empresas grandes também demitem. Pergunte à startup sobre o runway e a última rodada de investimento antes de entrar.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "questions-to-ask-a-startup-before-joining",
    "how-to-find-startup-jobs",
    "how-to-get-a-job-at-a-yc-startup",
  ],
};

export default article;
