import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, examplePath } from "../../../paths";

const SHRM_2018 =
  "https://www.shrm.org/mena/topics-tools/news/talent-acquisition/entry-level-experience-requirements-hurting-hiring";
const THRIVE_2018 =
  "https://community.thriveglobal.com/survey-61-of-entry-level-jobs-require-3-years-of-experience";
const TALEO_REQUIRED =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21b/otfru/prescreening-candidates.html";

const article: BlogArticle = {
  slug: "entry-level-jobs-requiring-experience",
  title: "Vaga júnior pedindo experiência: vale se candidatar?",
  crumb: "Vaga júnior pedindo experiência",
  description:
    "Vaga júnior ou de primeiro emprego pede 2 ou 3 anos de experiência. Quando é requisito firme, quando se candidatar mesmo assim e o que pôr no currículo.",
  topic: "Busca de emprego",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "É comum uma vaga de primeiro emprego pedir dois ou três anos de experiência, e esse número nem sempre é uma regra firme. Veja como separar um requisito de um desejo, quando se candidatar mesmo assim e como mostrar a experiência que você tem.",
  top: {
    kind: "checklist",
    title: "Se candidatar ou deixar passar? Revisão de dois minutos",
    intro:
      "Faça com o anúncio da vaga aberto. Se a maioria das respostas apontar para “se candidatar”, envie a candidatura e diga com clareza o que você tem.",
    items: [
      "Os anos aparecem em “Requisitos” ou “Requisitos obrigatórios”, ou em “Diferenciais” ou “Desejável”? Se for desejável, se candidate.",
      "O formulário de candidatura pergunta quantos anos você tem? Responda a verdade. Só essa pergunta já pode te eliminar.",
      "O requisito real é um registro profissional, um diploma ou uma autorização de trabalho? Isso costuma ser firme.",
      "Você consegue mostrar a maioria das habilidades com um exemplo real de um emprego, um estágio, um projeto ou uma disciplina?",
      "Diz “ou experiência equivalente”? Então projetos, estágios e trabalhos de meio período podem contar.",
      "O título é júnior, mas as tarefas são de alguém sênior, como liderar uma equipe ou cuidar de um orçamento? A vaga está mal classificada. Deixe passar.",
      "O anúncio é recente e a empresa parece real? Confira antes de gastar uma hora no formulário.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "A resposta curta: muitas vezes, sim, se candidate",
      blocks: [
        {
          type: "p",
          text: "Os anos que uma vaga pede costumam ser um jeito rápido de pedir habilidades. Se você consegue fazer a maior parte do que o anúncio descreve, os anos aparecem como desejáveis e o formulário não pede para você confirmá-los, se candidate. Se o formulário pergunta “Você tem pelo menos dois anos de experiência?” e a resposta honesta é não, deixe passar ou conte com um não rápido.",
        },
        {
          type: "p",
          text: `Não é novidade. Em 2018, a TalentWorks analisou mais de 95 mil anúncios de vagas nos Estados Unidos e concluiu que a maioria das vagas de tempo integral “de nível de entrada” pedia pelo menos três anos de experiência, segundo [publicou a SHRM](${SHRM_2018}) (em inglês). São dados antigos e de outro mercado, mas quem olha sites de vagas hoje vê o mesmo padrão.`,
        },
        {
          type: "p",
          text: `O mesmo [artigo sobre esse levantamento](${THRIVE_2018}) cita Alison Green, do Ask a Manager, que descreve os requisitos de uma vaga mais como uma lista de desejos do que como um regulamento: “Se você acha que conseguiria fazer o trabalho, candidate-se mesmo assim”.`,
        },
      ],
    },
    {
      id: "why-they-ask",
      title: "Por que vagas de entrada pedem experiência",
      blocks: [
        {
          type: "ul",
          items: [
            "**O anúncio foi copiado.** Muitos anúncios partem de um anterior ou de um modelo, e a linha dos anos vem junto.",
            "**É um filtro de volume.** Um número reduz rápido uma pilha grande de candidaturas. Quem contrata pode muito bem querer conversar com alguém que fez um bom estágio.",
            "**“Nível de entrada” quer dizer outra coisa.** Em alguns sites, significa “sem pessoas sob gestão”, não “sem experiência”.",
            "**Eles querem alguém que comece rápido.** Os anos são uma estimativa de quanto treinamento você vai precisar. Mostre que precisa de menos e o número pesa menos.",
          ],
        },
      ],
    },
    {
      id: "must-have-or-nice-to-have",
      title: "Requisito ou desejável? Como ler o anúncio",
      blocks: [
        {
          type: "p",
          text: "A maioria dos anúncios divide a lista, mesmo sem dizer. Leia como um recrutador leria:",
        },
        {
          type: "table",
          caption: "Quão firme é cada requisito?",
          head: ["O anúncio diz", "Quão firme costuma ser", "O que fazer"],
          rows: [
            [
              "Requisitos, Requisitos obrigatórios, Imprescindível",
              "Firme, principalmente se o formulário perguntar",
              "Se candidate se você cumpre ou chega perto com experiência real",
            ],
            [
              "Diferenciais, Desejável, Será um plus",
              "Flexível",
              "Se candidate se você cumpre os requisitos",
            ],
            [
              "“2 anos ou experiência equivalente”",
              "Flexível quanto à origem da experiência",
              "Conte estágios, projetos, meio período e voluntariado",
            ],
            [
              "Um registro profissional, certificação ou diploma “obrigatório”",
              "Muitas vezes firme, às vezes exigido por lei",
              "Deixe passar, a menos que você tenha ou esteja cursando e eles aceitem",
            ],
            [
              "Autorização para trabalhar no país",
              "Firme",
              "Responda a verdade à pergunta do formulário",
            ],
          ],
        },
        {
          type: "p",
          text: `Alguns sistemas de recrutamento oficializam essa divisão. No Oracle Taleo, a empresa marca habilidades e perguntas como Required (obrigatória) ou Asset (diferencial), e o recrutador pode listar só quem cumpre todas as obrigatórias ([documentação da Oracle](${TALEO_REQUIRED}), em inglês). Um diferencial é um plus, não uma barreira. O [guia do Taleo](${atsPath("taleo")}) tem mais detalhes. Muitos sites de vagas no Brasil também mostram um campo de nível ou de experiência no anúncio: trate do mesmo jeito e veja se o formulário pergunta.`,
        },
      ],
    },
    {
      id: "the-years-question",
      title: "Atenção à pergunta dos anos no formulário",
      blocks: [
        {
          type: "p",
          text: "Uma coisa é o que o anúncio diz; outra é uma pergunta do formulário de candidatura. Quando um formulário pergunta “Quantos anos de experiência você tem com Salesforce?” ou “Você tem dois anos ou mais de experiência em marketing?”, a empresa pode ter configurado o sistema para eliminar certas respostas automaticamente. Greenhouse, Workday, Taleo e outros permitem isso.",
        },
        {
          type: "p",
          text: `Responda a verdade, sempre. Uma reprovação por uma resposta honesta custa uma vaga; uma resposta falsa que apareça em uma entrevista ou em uma checagem de referências pode custar a proposta. [Por que você é reprovado minutos depois de se candidatar](${blogPath("instant-rejection-knockout-questions")}) explica como essas perguntas eliminatórias funcionam em cada sistema.`,
        },
      ],
    },
    {
      id: "what-counts",
      title: "O que conta como experiência",
      blocks: [
        {
          type: "p",
          text: "Mais do que você imagina, desde que você consiga descrever o que fez. Tudo isto pode contar, principalmente quando o anúncio diz “ou equivalente”:",
        },
        {
          type: "ul",
          items: [
            "**Estágios e programas de trainee**, remunerados ou não.",
            "**Trabalhos de meio período**, mesmo fora da sua área, por habilidades como atendimento ao cliente, organizar escalas ou lidar com dinheiro.",
            "**Projetos**: um TCC, uma iniciação científica, uma peça de portfólio, um app que você criou, uma campanha que você tocou para uma ONG.",
            "**Trabalho freelancer ou por demanda**, incluindo pequenos trabalhos para negócios locais.",
            "**Voluntariado** em que você fez trabalho de verdade, como organizar uma arrecadação ou cuidar das redes sociais de um grupo.",
            "**Empresa júnior, monitoria, trabalho de laboratório e assistência de pesquisa.**",
            "**Serviço militar.**",
          ],
        },
        {
          type: "note",
          text: "Quando um formulário pergunta por anos, conte só o que você conseguiria explicar em uma entrevista. Se a pergunta diz “experiência profissional”, o estágio costuma contar e os trabalhos de faculdade não. Na dúvida, arredonde para baixo.",
        },
      ],
    },
    {
      id: "show-it",
      title: "Como mostrar isso no currículo",
      blocks: [
        {
          type: "p",
          text: "Coloque como um emprego: um título, onde, quando e duas ou três linhas sobre o que você fez e qual foi o resultado. Use as mesmas palavras do anúncio para as habilidades que você de fato usou.",
        },
        {
          type: "example",
          title: "Um projeto de faculdade, escrito como experiência",
          context: "Inventado, para uma vaga júnior de marketing que pede 2 anos",
          text: "Responsável de marketing, cantina dos estudantes (voluntariado), setembro de 2025 a maio de 2026. Planejei e publiquei três posts por semana no Instagram; a conta passou de uns 300 para uns 1.100 seguidores em dois semestres. Lancei um cartão fidelidade que a cantina ainda usa.",
          why: "Ele se lê como um emprego, nomeia o trabalho que o anúncio pede e traz números honestos e arredondados que a pessoa conseguiria explicar em uma entrevista.",
        },
        {
          type: "p",
          text: `Não tem números para mostrar? [Como quantificar o currículo sem números](${blogPath("quantify-resume-without-numbers")}) mostra o que contar no lugar. O [exemplo de currículo para recém-formados](${examplePath("new-grad")}) mostra como a página inteira se encaixa, e o [verificador de tópicos do currículo](${SEO_PATHS.bulletChecker}), gratuito, aponta as linhas que começam fracas ou não dizem o resultado.`,
        },
      ],
    },
    {
      id: "check-one-post",
      title: "Confira o anúncio antes de se candidatar",
      blocks: [
        {
          type: "p",
          text: `Cole um anúncio no [verificador de vagas](${SEO_PATHS.jobPostChecker}), gratuito, para ver como a experiência e as habilidades que ele pede se comparam com vagas parecidas abertas. Se ele pede muito mais do que o resto, costuma ser sinal de um anúncio copiado ou de uma vaga mal classificada.`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Depois cole o seu currículo e o anúncio na verificação de compatibilidade gratuita. Ela mostra as habilidades que o anúncio cita e quais aparecem no seu currículo, para você saber o que acrescentar antes de enviar a candidatura.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Devo me candidatar se pedem 2 anos e eu tenho 1?",
      answer:
        "Normalmente sim, se você cumpre a maioria dos outros requisitos e o formulário não pede para confirmar os dois anos. Mostre com clareza o ano que você tem, mais os estágios ou projetos que cobrem as mesmas habilidades.",
    },
    {
      question: "Estágio conta como experiência?",
      answer:
        "Sim, na maioria dos casos. Coloque como um emprego, com o que você fez e o resultado. Se um formulário pergunta especificamente por experiência profissional em tempo integral, responda à pergunta exatamente como está escrita.",
    },
    {
      question: "É desonesto me candidatar sem os anos que pedem?",
      answer:
        "Não. Se candidatar é pedir para ser considerado. Só vira problema se você disser que tem uma experiência que não tem, no currículo ou em uma resposta do formulário.",
    },
    {
      question: "O que quer dizer “ou experiência equivalente”?",
      answer:
        "Que a empresa aceita que as habilidades venham de algo diferente de um emprego em tempo integral, como estágio, projetos, trabalho freelancer ou estudos. Mostre de onde veio cada habilidade que eles pedem.",
    },
    {
      question: "Por que vagas para iniciantes pedem experiência?",
      answer:
        "Muitas vezes o anúncio foi copiado de um anterior, o número é um filtro rápido para muitas candidaturas ou a equipe espera alguém que precise de menos treinamento. As habilidades por trás do número importam mais do que o número.",
    },
  ],
  tools: ["jobMatch", "bulletChecker", "resumeChecker"],
  related: [
    "instant-rejection-knockout-questions",
    "quantify-resume-without-numbers",
    "tailor-resume-with-chatgpt",
  ],
};

export default article;
