import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath, startupFacetPath } from "../../../paths";

const article: BlogArticle = {
  slug: "how-to-get-a-job-at-a-yc-startup",
  title: "Como conseguir emprego em uma startup da Y Combinator",
  crumb: "Emprego em startup da YC",
  description:
    "Como as startups da Y Combinator contratam, como usar o Work at a Startup, o que os fundadores buscam nos primeiros funcionários e que mensagem mandar.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "A maioria das startups da YC é pequena, e os fundadores contratam pessoalmente. Os caminhos mais diretos são o quadro de vagas da YC, o Work at a Startup, onde os fundadores podem te encontrar, e uma mensagem curta e específica para um fundador sobre o produto dele. Mostre que você já construiu ou fez o que eles precisam, e que seria fácil trabalhar com você.",
  top: {
    kind: "template",
    title: "Uma mensagem para um fundador da YC",
    intro:
      "Use o produto primeiro e depois mande isto por e-mail ou pelo LinkedIn. Não passe de umas 100 palavras.",
    parts: [
      {
        label: "Gancho",
        hint: "Mostre que você conhece o produto",
        text: "Oi, [nome]! Faz [quanto tempo ou para quê] que eu [uso / testo / acompanho] o [produto], e [algo específico que você notou: uma função de que gostou, um problema que ele resolve, um detalhe que você melhoraria].",
      },
      {
        label: "Prova",
        hint: "Um fato que mostra que você pode ajudar",
        text: "Sou [seu cargo] e [a coisa mais relevante que você construiu, lançou, vendeu ou consertou, com um número se tiver]. Vi que vocês procuram [vaga] [no Work at a Startup / na página de carreiras].",
      },
      {
        label: "Pedido",
        hint: "Pequeno e fácil de aceitar",
        text: "Topa uma conversa de 15 minutos nesta semana ou na próxima? Aqui está [um link para o seu trabalho, portfólio ou GitHub]. Obrigado(a), [seu nome]",
      },
    ],
  },
  sections: [
    {
      id: "how-yc-startups-hire",
      title: "Como as startups da YC contratam",
      blocks: [
        {
          type: "p",
          text: "Em uma empresa de poucas pessoas, não existe equipe de recrutamento. Os fundadores escrevem a vaga, leem as candidaturas e fazem as entrevistas. O conselho da YC aos fundadores, de Harj Taggar, coloca a rede de contatos pessoal em primeiro lugar: ele a chama de, de longe, a fonte mais importante, e diz que contratar alguém com quem você já trabalhou é a sua melhor opção ([Y Combinator](https://www.ycombinator.com/blog/how-to-hire-your-first-engineer), em inglês).",
        },
        {
          type: "p",
          text: "O mesmo texto descreve um processo curto: uma primeira triagem, entrevistas presenciais e depois uma proposta, com a rapidez como prioridade em cada etapa. Ele também lembra que entrar como um dos primeiros funcionários é um compromisso muito maior do que entrar em uma empresa grande, então os fundadores se esforçam para convencer. Conte com eles tentando te vender a empresa tanto quanto te avaliam.",
        },
        {
          type: "p",
          text: "O que isso quer dizer para você: entre no radar dos fundadores, pelo quadro de vagas da YC, por um contato em comum ou por uma mensagem direta, e facilite para eles dizerem sim rápido.",
        },
      ],
    },
    {
      id: "work-at-a-startup",
      title: "Aproveite o Work at a Startup",
      blocks: [
        {
          type: "p",
          text: "O Work at a Startup é o quadro de vagas da YC e só inclui empresas da YC. A YC diz que você pode se candidatar a milhares de vagas em startups com um único perfil e deixar que os fundadores entrem em contato, ou ver empresas de forma privada ([Y Combinator](https://www.ycombinator.com/jobs), em inglês). Há vagas de engenharia, design, produto, vendas, marketing, suporte, operações, recrutamento e ciência, com uma seção de remoto. A plataforma e a maioria das vagas são em inglês.",
        },
        {
          type: "ol",
          items: [
            "**Escreva o perfil para um fundador que lê rápido, à noite.** Comece pelo que você construiu, vendeu ou liderou, em uma ou duas linhas com números.",
            "**Diga o que você procura.** Cargo, estágio, local ou remoto, e se você precisa de patrocínio de visto. Perfis vagos recebem menos mensagens.",
            "**Coloque links com provas.** Um GitHub, um portfólio, um produto lançado, uma apresentação de vendas que você escreveu. Os fundadores costumam clicar antes de ler.",
            "**Se candidate a uma lista curta.** Leia o site de cada empresa e escolha aquelas cujo problema você gostaria de resolver por anos.",
            "**Responda rápido.** Quando um fundador te escrever, responda no mesmo dia, se puder.",
          ],
        },
        {
          type: "p",
          text: "O diretório público de empresas da YC também tem um filtro para as que estão contratando ([blog da YC](https://www.ycombinator.com/blog/the-yc-directory), em inglês). Use para pesquisar uma empresa antes de se candidatar.",
        },
      ],
    },
    {
      id: "what-founders-look-for",
      title: "O que os fundadores buscam",
      blocks: [
        {
          type: "p",
          text: "A YC aconselha os fundadores a anotar os critérios da sua “contratação ideal” em dois grupos, com perguntas como “é um bom engenheiro?” e “eu trabalharia bem com essa pessoa?”, e a pesar pontos fortes e fracos em vez de exigir tudo ([Y Combinator](https://www.ycombinator.com/blog/how-to-hire-your-first-engineer), em inglês). Na prática, isso costuma significar:",
        },
        {
          type: "ul",
          items: [
            "**Provas de que você trabalha bem com pouca direção.** Coisas que você lançou, fechou ou consertou, não só o que a sua equipe fez.",
            "**Versatilidade.** Em uma empresa pequena, você vai fazer partes de três trabalhos. Mostre as bordas: a engenheira que falava com clientes, o profissional de marketing que escrevia SQL.",
            "**Interesse real pelo problema deles.** Ter usado o produto, ou ter trabalhado no setor, conta muito.",
            "**Facilidade de trabalhar com você.** Escrever com clareza, responder rápido e responder sem rodeios na entrevista fazem parte da avaliação.",
          ],
        },
        {
          type: "note",
          text: "Esta lista é a nossa leitura dos conselhos da YC aos fundadores, não uma lista publicada por alguma empresa da YC. Cada fundador contrata do seu jeito.",
        },
      ],
    },
    {
      id: "outreach-that-works",
      title: "Mensagens diretas que funcionam",
      blocks: [
        {
          type: "ol",
          items: [
            "**Use o produto primeiro,** ou leia a documentação e os anúncios de lançamento. A sua primeira linha precisa mostrar isso.",
            "**Encontre o fundador certo.** O CTO para vagas de engenharia, o CEO para quase todo o resto. Os nomes estão na página da empresa no diretório da YC e no site dela.",
            "**Mande a mensagem nas três partes de cima.** Um gancho, uma prova, um pedido pequeno.",
            "**Faça follow-up uma vez,** mais ou menos uma semana depois, com algo novo: uma ideia rápida, um bug que você encontrou, um pequeno trabalho.",
            "**Se candidate também pelo caminho normal.** A mensagem não substitui a candidatura; ela faz alguém ler a candidatura.",
          ],
        },
        {
          type: "example",
          title: "Uma mensagem já preenchida",
          context: "Inventada; um designer escreve para uma fundadora da YC",
          text: "Oi, Sara! Uso o Tidepool há um mês para planejar as sprints da minha equipe, e a visão de arrastar e reagendar é a melhor que já vi; só que a tela vazia dos projetos novos confundiu dois colegas. Sou designer de produto e redesenhei o onboarding em uma empresa SaaS de 40 pessoas, o que cortou mais ou menos pela metade as dúvidas de configuração. Vi no Work at a Startup que vocês procuram o primeiro designer. Uma conversa de 15 minutos na semana que vem? Portfólio: [link]. Obrigado, Léo",
          why: "Mostra uso real, traz uma observação pequena e útil, dá um resultado relevante e pede muito pouco.",
        },
      ],
    },
    {
      id: "hacker-news",
      title: "Não pule o Hacker News",
      blocks: [
        {
          type: "p",
          text: "A Y Combinator mantém o Hacker News, onde aparecem anúncios de vagas de startups investidas pela YC, com o resto na [página de vagas](https://news.ycombinator.com/jobs) ([perguntas frequentes do Hacker News](https://news.ycombinator.com/newsfaq.html), em inglês). A thread mensal “Who is hiring?” também traz muitas empresas da YC, muitas vezes com o e-mail de um fundador na publicação.",
        },
        {
          type: "p",
          text: `Para outros lugares onde as startups publicam vagas, veja [como encontrar vagas em startups](${blogPath("how-to-find-startup-jobs")}).`,
        },
      ],
    },
    {
      id: "the-application",
      title: "Deixe a sua candidatura fácil de aceitar",
      blocks: [
        {
          type: "p",
          text: `Muitas empresas da YC recebem candidaturas nas próprias páginas de carreiras, em um software de recrutamento; o Otto reúne as vagas abertas delas em uma página de [vagas em startups da Y Combinator](${startupFacetPath("yc")}). Mantenha o currículo curto e focado na vaga, com o seu melhor resultado no começo de cada emprego. Para uma startup dos Estados Unidos, mande o currículo em inglês e sem foto nem dados pessoais como CPF ou estado civil: lá eles não são esperados.`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Cole a vaga e o seu currículo na verificação de compatibilidade gratuita para ver quais habilidades a vaga cita e quais aparecem no seu currículo.",
        },
        {
          type: "p",
          text: `Com o ${PLANS.pro.name}, a extensão do Otto para Chrome preenche os formulários do Greenhouse, Lever, Ashby e Workday com o seu currículo e as suas respostas salvas; você revisa cada resposta e clica em Enviar. Veja os [preços](/pricing). Quer revisar o arquivo antes? O [verificador de currículo](${SEO_PATHS.resumeChecker}) gratuito mostra o que o software de recrutamento lê dele.`,
        },
      ],
    },
    {
      id: "before-you-say-yes",
      title: "Antes de dizer sim",
      blocks: [
        {
          type: "p",
          text: `Ser uma empresa da YC diz que ela entrou em um programa seletivo; não diz quanto dinheiro ainda resta nem como funcionam as suas ações ou stock options. Pergunte sobre o caixa (runway), a última rodada, a equipe e as condições das ações antes de aceitar. As nossas [perguntas para fazer a uma startup antes de entrar](${blogPath("questions-to-ask-a-startup-before-joining")}) cobrem isso, e [startup ou empresa grande](${blogPath("startup-vs-big-company")}) ajuda se você está comparando propostas das duas.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Como me candidatar a startups da YC?",
      answer:
        "Crie um perfil no Work at a Startup da YC, onde você pode se candidatar a vagas de empresas da YC e deixar que os fundadores entrem em contato. Você também pode se candidatar na página de carreiras de cada empresa e pelas threads de contratação do Hacker News.",
    },
    {
      question: "Startups da YC contratam quem nunca trabalhou em startup?",
      answer:
        "Sim. O que importa é mostrar que você trabalha bem com pouca direção e que seria bom trabalhar com você. Mostre coisas que você construiu, vendeu ou liderou, e por que o problema deles te interessa.",
    },
    {
      question: "O Work at a Startup é gratuito para quem procura emprego?",
      answer:
        "Não encontramos nenhuma taxa para candidatos nas páginas de vagas da YC; você se cadastra com uma conta da YC e se candidata. Confira o próprio site para ver as condições atuais.",
    },
    {
      question: "Devo escrever direto para um fundador da YC?",
      answer:
        "Sim, em poucas linhas. Mostre que você usou o produto, dê um fato que prove que você pode ajudar e peça uma conversa curta. Depois se candidate também pelo caminho normal, para a sua candidatura ficar registrada.",
    },
    {
      question: "Startups da YC patrocinam visto?",
      answer:
        "Algumas sim e outras não; depende da empresa e da vaga. Diga no seu perfil se você precisa de patrocínio e pergunte cedo, na primeira conversa. Se você mora no Brasil e busca uma vaga remota, pergunte também se eles contratam no Brasil e de que forma, por exemplo como PJ ou por uma empresa de contratação internacional.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "bulletChecker"],
  related: [
    "how-to-find-startup-jobs",
    "questions-to-ask-a-startup-before-joining",
    "startup-vs-big-company",
  ],
};

export default article;
