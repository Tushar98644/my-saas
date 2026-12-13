import { FREE_JOB_MATCHES, PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const article: BlogArticle = {
  slug: "how-to-find-startup-jobs",
  title: "Vagas em startups: onde procurar além do LinkedIn",
  crumb: "Vagas em startups",
  description:
    "Onde as startups publicam vagas: páginas no Ashby, Greenhouse e Lever, Work at a Startup da YC, Hacker News e sites de fundos. E como avaliar cada startup.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "As startups costumam publicar uma vaga primeiro na própria página de carreiras, e muitas nunca pagam para anunciar em outro lugar. Para encontrar essas vagas, procure no software de recrutamento que elas usam (Ashby, Greenhouse, Lever), no Work at a Startup da YC, na thread mensal de contratação do Hacker News e nos quadros de vagas dos investidores, e filtre por estágio antes de se candidatar.",
  top: {
    kind: "checklist",
    title: "Sete lugares onde as startups publicam vagas",
    intro:
      "Percorra a lista na ordem. Os dois primeiros cobrem mais startups; o resto encontra as que nunca chegam aos grandes sites de vagas.",
    items: [
      "As próprias páginas de carreiras no Ashby, Greenhouse e Lever, encontradas com uma busca site: no Google",
      "Work at a Startup, da YC, para vagas em empresas investidas pela Y Combinator",
      "A thread “Who is hiring?” do Hacker News, publicada no primeiro dia útil de cada mês",
      "Os quadros de vagas dos investidores, onde os fundos de venture capital publicam vagas das empresas do portfólio",
      "Sites de vagas focados em startups, como Wellfound e Built In",
      "Notícias de rodadas de investimento e formulários Form D da SEC, para empresas que acabaram de captar",
      "Fundadores e primeiros funcionários, com uma mensagem direta e curta",
    ],
  },
  sections: [
    {
      id: "their-own-job-boards",
      title: "1. Procure nas páginas de carreiras das próprias startups",
      blocks: [
        {
          type: "p",
          text: "A maioria das startups com venture capital monta a página de carreiras em cima de um software de recrutamento, e as vagas ficam no endereço desse software. Você pode buscar nesses endereços com o operador site: do Google, que permite pedir resultados de um domínio, de uma URL ou de um prefixo de URL específico ([Google Search Central](https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site), em inglês).",
        },
        {
          type: "table",
          caption: "Onde ficam as vagas das startups, e uma busca para testar",
          head: ["Software de recrutamento", "As vagas ficam em", "Busca de exemplo"],
          rows: [
            ["Ashby", "jobs.ashbyhq.com", "site:jobs.ashbyhq.com “founding engineer”"],
            [
              "Greenhouse",
              "job-boards.greenhouse.io",
              "site:job-boards.greenhouse.io “product designer” remoto",
            ],
            ["Lever", "jobs.lever.co", "site:jobs.lever.co “account executive” “Series A”"],
          ],
        },
        {
          type: "p",
          text: "Acrescente uma cidade, “remote” ou “remoto”, ou uma palavra de estágio para afunilar. Muitas startups publicam as vagas em inglês mesmo contratando no Brasil, então teste nos dois idiomas. Os resultados vêm direto da página da empresa, então estão atualizados e você se candidata no sistema da própria empresa, não por uma cópia.",
        },
        {
          type: "p",
          text: `É ali também que o Otto procura: ele lê as vagas abertas nas páginas de carreiras das próprias empresas, lista as de startups na [página de vagas em startups](${SEO_PATHS.startupJobs}) por cargo, cidade e remoto, e as ordena de acordo com o seu currículo. Uma conta gratuita mostra as suas ${FREE_JOB_MATCHES} vagas mais compatíveis, e o ${PLANS.pro.name} mostra todas. Com o ${PLANS.pro.name}, a extensão do Otto para Chrome preenche os formulários do Greenhouse, Lever, Ashby e Workday com o seu currículo e as suas respostas salvas, e é você quem clica em Enviar. Veja os [preços](/pricing).`,
        },
        {
          type: "p",
          text: `Para ver quais empresas têm vagas abertas, navegue pelas [páginas de empresas](${SEO_PATHS.companies}) do Otto: cada uma lista as vagas atuais, lidas da página de carreiras da própria empresa.`,
        },
      ],
    },
    {
      id: "yc-work-at-a-startup",
      title: "2. Work at a Startup, da YC",
      blocks: [
        {
          type: "p",
          text: "A Y Combinator tem o próprio quadro de vagas para as empresas em que investiu. A YC diz que você pode se candidatar a milhares de vagas em startups com um único perfil e deixar que os fundadores entrem em contato, ou ver empresas de forma privada ([Y Combinator](https://www.ycombinator.com/jobs), em inglês). As vagas vão muito além de engenharia: design, produto, vendas, marketing, suporte, operações, recrutamento e ciência.",
        },
        {
          type: "p",
          text: "O diretório público de empresas da YC também tem um filtro para as que estão contratando ([blog da YC](https://www.ycombinator.com/blog/the-yc-directory), em inglês), útil para encontrar primeiro uma empresa e depois olhar as vagas dela.",
        },
        {
          type: "p",
          text: `Para entender como as empresas da YC contratam e como se destacar, leia [como conseguir emprego em uma startup da YC](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
      ],
    },
    {
      id: "hacker-news-who-is-hiring",
      title: "3. A thread “Who is hiring?” do Hacker News",
      blocks: [
        {
          type: "p",
          text: "No primeiro dia útil de cada mês, uma conta chamada whoishiring publica uma thread “Ask HN: Who is hiring?”, e cada empresa responde com uma publicação ([perguntas frequentes do Hacker News](https://news.ycombinator.com/newsfaq.html), em inglês). As regras pedem que só publique quem trabalha na empresa que está contratando, não agências de recrutamento nem sites de vagas, e que cada publicação diga o local, com REMOTE ou ONSITE. A thread é em inglês.",
        },
        {
          type: "ul",
          items: [
            "Encontre a thread mais recente no [perfil whoishiring](https://news.ycombinator.com/submitted?id=whoishiring).",
            "Use a busca do navegador (Ctrl+F ou Cmd+F) para o seu cargo e para REMOTE ou a sua cidade.",
            "Muitas publicações trazem o e-mail de um fundador ou de um engenheiro. Escreva direto, em poucas linhas, e cite a thread.",
            "O Hacker News também mostra anúncios de vagas de startups investidas pela YC na sua [página de vagas](https://news.ycombinator.com/jobs).",
          ],
        },
      ],
    },
    {
      id: "investor-job-boards",
      title: "4. Quadros de vagas de investidores",
      blocks: [
        {
          type: "p",
          text: "Muitos fundos de venture capital têm um quadro de vagas para as empresas em que investiram. O da Andreessen Horowitz, por exemplo, reúne vagas das empresas do portfólio ([a16z jobs](https://jobs.a16z.com/jobs)). Procure “[nome do fundo] portfolio jobs” ou “[nome do fundo] vagas” para os fundos que você conhece, inclusive os brasileiros.",
        },
        {
          type: "p",
          text: "Esses quadros já vêm com um filtro embutido: você sabe quem está por trás da empresa. Isso ajuda a adivinhar o estágio dela e quando ela captou dinheiro pela última vez.",
        },
      ],
    },
    {
      id: "startup-job-boards",
      title: "5. Sites de vagas focados em startups",
      blocks: [
        {
          type: "p",
          text: "Os sites especializados em startups, como o [Wellfound](https://wellfound.com) (antigo AngelList Talent) e o [Built In](https://builtin.com), reúnem vagas de muitas empresas jovens em um só lugar. Servem para explorar uma cidade ou um cargo. Antes de se candidatar, abra a página de carreiras da própria empresa para confirmar que a vaga continua publicada.",
        },
      ],
    },
    {
      id: "follow-the-funding",
      title: "6. Siga o dinheiro",
      blocks: [
        {
          type: "p",
          text: "Uma startup que acabou de fechar uma rodada de investimento costuma contratar logo em seguida, às vezes antes de publicar as vagas. Dois jeitos de identificar isso:",
        },
        {
          type: "ul",
          items: [
            "**Notícias de investimento:** os sites de tecnologia e os anúncios dos investidores trazem o nome da empresa, a rodada e os investidores.",
            "**Form D da SEC (só Estados Unidos):** muitas empresas americanas registram um aviso Form D até 15 dias depois da primeira venda de ações em uma rodada privada, e os registros são públicos ([SEC](https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/form-d), em inglês). Procure o nome de uma empresa no [EDGAR](https://www.sec.gov/edgar/search/) para ver quando ela registrou o último. Nem toda rodada aparece ali.",
          ],
        },
        {
          type: "p",
          text: `A página gratuita de [sinais de contratação](${SEO_PATHS.hiringSignals}) do Otto mostra quais empresas publicaram vagas para um cargo ou uma habilidade nas últimas semanas, contadas a partir das páginas de carreiras das próprias empresas.`,
        },
      ],
    },
    {
      id: "reach-people-directly",
      title: "7. Escreva direto para fundadores e primeiros funcionários",
      blocks: [
        {
          type: "p",
          text: "Em uma startup pequena, quem lê as candidaturas costuma ser um fundador. Harj Taggar, da YC, diz que a rede de contatos pessoal é, de longe, a fonte mais importante das primeiras contratações de uma startup ([Y Combinator](https://www.ycombinator.com/blog/how-to-hire-your-first-engineer), em inglês). Você não tem como fingir uma rede de contatos, mas pode entrar em uma: uma mensagem curta e específica para um fundador sobre o produto dele já te coloca nela.",
        },
        {
          type: "example",
          title: "Uma mensagem para uma fundadora",
          context: "Inventada; enviada depois de usar o produto",
          text: "Oi, Luciana! Uso o Ledgerly há dois meses para as notas fiscais da nossa padaria, e a conexão com o banco foi a mais simples que já testei. Trabalho com atendimento ao cliente há quatro anos, em uma empresa de pagamentos, e vi que vocês procuram a primeira pessoa de suporte. Topa uma conversa de 15 minutos? Obrigado, André",
          why: "Mostra interesse real pelo produto, traz um fato relevante sobre quem escreve e pede algo pequeno.",
        },
      ],
    },
    {
      id: "filter-by-stage",
      title: "Filtre por estágio antes de se candidatar",
      blocks: [
        {
          type: "p",
          text: "“Startup” vai de uma empresa de três pessoas até uma prestes a abrir capital. Decida qual estágio combina com você e confira antes de investir tempo em uma candidatura.",
        },
        {
          type: "table",
          caption: "Os estágios de uma startup, em palavras simples",
          head: ["Estágio", "Como costuma ser", "Combina se você busca"],
          rows: [
            [
              "Pré-seed e seed",
              "Fundadores e uma equipe pequena, um produto que ainda muda, dinheiro dos primeiros investidores",
              "A função mais ampla e o maior risco",
            ],
            [
              "Série A",
              "Um produto pelo qual alguns clientes pagam, as primeiras equipes de verdade se formando",
              "Ser dono de uma área, com um pouco mais de estabilidade",
            ],
            [
              "Série B em diante",
              "Crescimento rápido, mais gestores e processos, equipes maiores",
              "Ritmo de startup com funções e salários mais claros",
            ],
          ],
        },
        {
          type: "p",
          text: "Você encontra o estágio nas notícias de investimento, nos quadros de vagas dos investidores, nos anúncios da própria empresa ou perguntando. O tamanho das rodadas varia muito, então use as etiquetas como um guia aproximado.",
        },
      ],
    },
    {
      id: "judge-the-startup",
      title: "Como avaliar uma startup em dez minutos",
      blocks: [
        {
          type: "ul",
          items: [
            "**O produto está no ar?** Crie uma conta ou assista a uma demo. Alguém usa?",
            "**Quem investe, e desde quando?** Uma rodada recente com investidores conhecidos é um sinal melhor do que uma de três anos atrás.",
            "**A equipe está crescendo?** Veja as pessoas da empresa no LinkedIn e quanto tempo elas ficam.",
            "**Quem são os fundadores?** Eles já trabalharam com esse problema antes?",
            "**A vaga é específica?** Um primeiro projeto claro é melhor do que uma lista com todas as habilidades imagináveis.",
          ],
        },
        {
          type: "p",
          text: `Quando chegar à entrevista, use as nossas [perguntas para fazer a uma startup antes de entrar](${blogPath("questions-to-ask-a-startup-before-joining")}). Ainda não sabe se startup é para você? Leia [startup ou empresa grande](${blogPath("startup-vs-big-company")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Onde as startups publicam as vagas?",
      answer:
        "Principalmente na própria página de carreiras, que costuma rodar em um software de recrutamento como Ashby, Greenhouse ou Lever. Muitas também publicam no Work at a Startup da YC (se a YC investiu nelas), na thread “Who is hiring?” do Hacker News, nos quadros de vagas dos investidores e em sites focados em startups.",
    },
    {
      question: "Como encontrar vagas remotas em startups?",
      answer:
        "Acrescente “remote” a uma busca site: em jobs.ashbyhq.com, job-boards.greenhouse.io ou jobs.lever.co, procure REMOTE na thread do Hacker News e explore a seção de remoto do quadro de vagas da YC. Confira se o “remoto” vale só para um país.",
    },
    {
      question: "As startups publicam vagas no LinkedIn?",
      answer:
        "Algumas sim, mas muitas startups em estágio inicial publicam só na própria página de carreiras ou em redes de fundadores. Buscar direto no software de recrutamento delas encontra vagas que nunca chegam ao LinkedIn.",
    },
    {
      question: "Como saber em que estágio uma startup está?",
      answer:
        "Procure a última rodada de investimento nas notícias ou nos anúncios da empresa, veja quem investe nos quadros de vagas dos investidores, procure um Form D no EDGAR da SEC se for uma empresa dos Estados Unidos, ou pergunte direto ao recrutador.",
    },
    {
      question: "Posso escrever direto para o fundador de uma startup?",
      answer:
        "Sim, se a mensagem for curta e específica. Diga o que você gosta no produto, um fato que mostre que você pode ajudar e peça algo pequeno. Mensagens curtas são mais fáceis de responder.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "scamCheck"],
  related: [
    "how-to-get-a-job-at-a-yc-startup",
    "questions-to-ask-a-startup-before-joining",
    "startup-vs-big-company",
  ],
};

export default article;
