import { PLANS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const OPENAI_DATA_CONTROLS = "https://help.openai.com/en/articles/7730893-data-controls-faq";
const GREENHOUSE_FILTER =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";

const article: BlogArticle = {
  slug: "tailor-resume-with-chatgpt",
  title: "Como adaptar o currículo à vaga com ChatGPT (sem mentir)",
  crumb: "Adaptar o currículo com ChatGPT",
  description:
    "Três prompts para copiar e adaptar o seu currículo a uma vaga com ChatGPT, Claude ou Gemini, sem números inventados, e como revisar o resultado.",
  topic: "Currículo",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Peça ao ChatGPT para “adaptar meu currículo a esta vaga” e ele vai fazer isso, muitas vezes inventando uma ferramenta que você nunca usou ou um número que você não sabe explicar. Divida o trabalho em três prompts menores e ele faz a parte útil: usar as palavras do anúncio para o que você realmente fez, sem mexer no resto.",
  top: {
    kind: "template",
    title: "Três prompts, em ordem",
    intro:
      "Use no mesmo chat para que cada etapa veja a anterior. Funcionam no ChatGPT, no Claude ou no Gemini. Preencha os colchetes.",
    parts: [
      {
        label: "Prompt 1",
        hint: "Liste os requisitos obrigatórios",
        text: "Aqui está um anúncio de vaga. Liste os requisitos em dois grupos: obrigatórios (tudo o que ele diz que é obrigatório, mínimo ou essencial) e desejáveis. Use as palavras exatas do anúncio para cada habilidade, ferramenta e certificação. Não acrescente nada que o anúncio não diga. [cole o anúncio da vaga]",
      },
      {
        label: "Prompt 2",
        hint: "Ligue cada um a uma linha real",
        text: "Aqui está o meu currículo. Para cada requisito obrigatório da sua lista, cite palavra por palavra a linha do meu currículo que o comprova. Se nenhuma linha comprovar, escreva LACUNA. Não reescreva nada ainda e não suponha experiências que eu não mencionei. [cole o seu currículo, sem os dados de contato]",
      },
      {
        label: "Prompt 3",
        hint: "Reescreva só as linhas citadas",
        text: "Reescreva só as linhas que você citou, para que cada uma use a palavra exata do anúncio para a habilidade que comprova. Mantenha cada número, ferramenta, empresa e data como eu escrevi. Não acrescente fatos, números nem ferramentas novas. Se uma linha não puder usar a palavra do anúncio sem faltar com a verdade, deixe como está e me explique por quê. Mostre cada linha antes e depois.",
      },
    ],
  },
  sections: [
    {
      id: "why-three-prompts",
      title: "Por que três prompts funcionam melhor que um",
      blocks: [
        {
          type: "p",
          text: "Um único prompt de “adapte isto” pede à IA três trabalhos ao mesmo tempo: ler o anúncio, julgar se você se encaixa e escrever. E ela preenche as lacunas entre eles com suposições. Separar permite conferir cada etapa:",
        },
        {
          type: "ul",
          items: [
            "**O prompt 1** entrega os requisitos obrigatórios do anúncio com as palavras dele. Você vai usar essa lista duas vezes: uma para relacionar e outra para conferir.",
            "**O prompt 2** mostra, linha por linha, o que o seu currículo já comprova e onde estão as LACUNAS. Uma LACUNA é informação, não um problema para esconder.",
            "**O prompt 3** só muda a redação. Os fatos continuam sendo seus.",
          ],
        },
        {
          type: "p",
          text: "Depois, quem edita é você. Leia em voz alta cada linha reescrita e pergunte: eu conseguiria explicar isso em uma entrevista de emprego? Se não, volte para a versão anterior.",
        },
      ],
    },
    {
      id: "what-to-remove",
      title: "O que tirar antes de colar",
      blocks: [
        {
          type: "ul",
          items: [
            "Seu telefone, seu e-mail e seu endereço. A IA não precisa deles. O mesmo vale para foto, CPF, RG e data de nascimento, se o seu currículo ainda tiver.",
            "Nomes de outras pessoas, como referências ou gestores.",
            "Nomes de clientes, nomes internos de projetos e tudo o que estiver sob acordo de confidencialidade.",
            "Números exatos que a sua empresa considera privados, como o faturamento. Use uma faixa ou descreva a escala.",
          ],
        },
        {
          type: "p",
          text: `No ChatGPT, você pode impedir que as suas conversas sejam usadas para treinar modelos: desative “Melhorar o modelo para todos” (“Improve the model for everyone” se você usa em inglês) em Configurações, Controles de dados, ou use um chat temporário ([ajuda da OpenAI](${OPENAI_DATA_CONTROLS})). O Claude e o Gemini têm as próprias configurações de privacidade; confira antes de colar qualquer coisa.`,
        },
      ],
    },
    {
      id: "worked-example",
      title: "Um exemplo passo a passo",
      blocks: [
        {
          type: "note",
          text: "A vaga, a pessoa e as linhas abaixo são inventadas, para mostrar o método.",
        },
        {
          type: "p",
          text: "**A vaga:** analista de dados júnior. O prompt 1 devolve estes requisitos obrigatórios: SQL, Tableau, “relatórios para stakeholders” e “controles de qualidade de dados”. Desejáveis: Python, Salesforce.",
        },
        {
          type: "p",
          text: "**A relação:** o prompt 2 encontra linhas para SQL, para os relatórios e para a qualidade de dados. Tableau volta como LACUNA: o currículo diz Power BI.",
        },
        {
          type: "example",
          title: "Antes",
          context: "A linha original",
          text: "Preparei relatórios semanais para a equipe de vendas com SQL e Power BI, e limpei registros duplicados no nosso CRM.",
          why: "Está correta, mas esconde dois requisitos obrigatórios do anúncio debaixo de palavras genéricas: “relatórios para a equipe de vendas” e “limpei registros duplicados”.",
        },
        {
          type: "example",
          title: "Depois",
          context: "Reescrita com o prompt 3 e depois editada",
          text: "Preparei relatórios semanais para stakeholders de uma equipe de vendas de 12 pessoas com SQL e Power BI; fiz controles de qualidade de dados que eliminaram cerca de 900 registros duplicados do CRM.",
          why: "Os mesmos fatos, agora com as palavras do anúncio: “relatórios para stakeholders” e “controles de qualidade de dados”. Power BI continua sendo Power BI: quem escreve nunca usou Tableau, então não afirma isso.",
        },
        {
          type: "p",
          text: "E a LACUNA do Tableau? Não escreva Tableau. Se você usou uma ferramenta parecida, a linha acima já mostra isso; na entrevista, você pode dizer que usou Power BI e que está pronto para aprender Tableau. Se o anúncio marca Tableau como requisito indispensável, é uma questão de encaixe, não de redação.",
        },
      ],
    },
    {
      id: "what-ai-gets-wrong",
      title: "O que a IA erra ao adaptar",
      blocks: [
        {
          type: "ul",
          items: [
            "**Inventa.** Ferramentas novas, números mais redondos, uma equipe que você não liderou. São exatamente as linhas que caem em uma entrevista.",
            "**Infla os verbos.** “Colaborei em” vira “liderei”, e “dei suporte” vira “fui responsável por”. Volte ao original, a menos que seja verdade.",
            "**Troca palavras exatas por outras parecidas.** “K8s” por “Kubernetes”, “JS” por “JavaScript”. Isso importa para as buscas, como você vai ver abaixo.",
            "**Soa como IA.** Frases feitas como “impulsionei sinergias transversais” chamam a atenção de quem lê currículos o dia inteiro.",
          ],
        },
        {
          type: "p",
          text: `O problema das palavras exatas é real em alguns sistemas de rastreamento de candidatos (ATS). No filtro de palavras-chave do Greenhouse, uma palavra da sua candidatura só conta se for exatamente igual à que o recrutador busca ([ajuda do Greenhouse](${GREENHOUSE_FILTER})). A busca por palavras-chave do Taleo também procura palavras exatas, a menos que o recrutador ative os termos relacionados ([documentação da Oracle](${TALEO_SEARCH})). Use a grafia do anúncio e escreva as siglas dos dois jeitos uma vez: “Kubernetes (K8s)”. Mais nos guias do [Greenhouse](${atsPath("greenhouse")}) e do [Taleo](${atsPath("taleo")}).`,
        },
        {
          type: "tool",
          tool: "aiResumeCheck",
          text: "Cole o currículo reescrito no verificador gratuito de currículo escrito com IA para ver quais linhas soam como texto genérico de IA e como fazer com que voltem a soar como você.",
        },
      ],
    },
    {
      id: "check-the-result",
      title: "Compare o resultado com a vaga",
      blocks: [
        {
          type: "p",
          text: "Volte à lista de requisitos obrigatórios do prompt 1. Cada requisito que você realmente atende deveria ter agora pelo menos uma linha que o mostre, com as palavras do anúncio. Depois confira com uma ferramenta que não escreveu o currículo:",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Cole o anúncio e o seu currículo adaptado na análise de compatibilidade gratuita. Ela lista as habilidades que o anúncio cita e quais o seu currículo mostra. O que continuar faltando é uma LACUNA ou uma linha que precisa da palavra do anúncio.",
        },
        {
          type: "p",
          text: `Depois, passe as linhas que você mudou pelo [verificador de tópicos do currículo](${SEO_PATHS.bulletChecker}) gratuito para encontrar começos fracos e linhas sem resultado.`,
        },
      ],
    },
    {
      id: "save-versions",
      title: "Guarde cada versão e anote qual você enviou",
      blocks: [
        {
          type: "p",
          text: `Dê a cada arquivo o nome da vaga, por exemplo “Curriculo-AnalistaDados-Acme-v2.pdf”, e anote o nome do arquivo onde você acompanha as suas candidaturas. Quando o recrutador ligar duas semanas depois, você vai querer ter na frente a versão que ele leu. O [modelo gratuito de controle de candidaturas no Google Sheets](${blogPath("job-application-tracker-google-sheets")}) tem uma coluna para a versão do currículo.`,
        },
      ],
    },
    {
      id: "when-to-stop",
      title: "Quanto tempo dedicar e quando parar",
      blocks: [
        {
          type: "p",
          text: "Com os prompts salvos, adaptar leva alguns minutos para a IA e um pouco mais para a sua revisão. Use esse tempo em vagas em que você se encaixa. Não adapte quando:",
        },
        {
          type: "ul",
          items: [
            `**Um requisito obrigatório é um não definitivo**, como uma habilitação que você não tem ou um país em que não pode trabalhar. O mais provável é que o formulário reprove você de qualquer jeito; veja [as perguntas eliminatórias](${blogPath("instant-rejection-knockout-questions")}).`,
            "**O prompt 2 encontra quase só LACUNAS.** Mudar a redação não resolve um problema de encaixe.",
            "**Você está reescrevendo o currículo inteiro.** Adaptar deveria mudar algumas linhas, não a sua história.",
          ],
        },
      ],
    },
    {
      id: "the-shortcut",
      title: "O atalho",
      blocks: [
        {
          type: "p",
          text: `Com o ${PLANS.pro.name}, o Otto adapta para você uma cópia do seu currículo a uma vaga, com ${PLANS.pro.limits.tailor} versões adaptadas por mês, e você continua lendo cada linha antes de enviar. O Fill with Otto, do Otto para Chrome, também no ${PLANS.pro.name}, depois preenche os formulários do Workday, Greenhouse, Lever e Ashby com esse currículo e nunca clica em Enviar ([ver planos](/pricing)). A análise de compatibilidade e os outros verificadores deste artigo continuam gratuitos.`,
        },
        {
          type: "p",
          text: "Ainda comparando ferramentas de IA para a sua busca de emprego? Diretórios como o [AIMYTOOL](https://aimytool.com/) organizam essas ferramentas por categoria, e o Otto Sensei também aparece lá.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Tudo bem usar o ChatGPT para adaptar o meu currículo?",
      answer:
        "Sim, desde que cada linha continue verdadeira. Usar a IA para contar a sua experiência real com as palavras do anúncio é editar. Deixar que ela acrescente ferramentas, números ou cargos que você não tem é onde a coisa desanda.",
    },
    {
      question: "Os recrutadores percebem se usei o ChatGPT no currículo?",
      answer:
        "Eles costumam perceber as frases feitas e as linhas que soam todas iguais, mais do que a ferramenta em si. Passe o resultado para a sua própria voz, mantenha os seus números reais e revise com um detector de texto escrito com IA antes de enviar.",
    },
    {
      question: "Devo colar o anúncio da vaga inteiro no ChatGPT?",
      answer:
        "Sim, o anúncio inteiro, com os requisitos e a parte “sobre a vaga”. Deixe de fora o texto jurídico da empresa se for longo. O primeiro prompt extrai o que importa.",
    },
    {
      question: "Funciona no Claude ou no Gemini?",
      answer:
        "Sim. Os prompts são instruções simples e funcionam em qualquer um dos grandes assistentes de chat. Faça as três etapas no mesmo chat para que cada uma veja as respostas anteriores.",
    },
    {
      question: "O que eu faço com as LACUNAS?",
      answer:
        "Deixe-as fora do currículo. Se você tem algo parecido, conte do jeito que é, com as palavras certas. Se uma LACUNA for um requisito obrigatório, decida se a vaga combina com você antes de dedicar mais tempo a ela.",
    },
  ],
  tools: ["jobMatch", "aiResumeCheck", "bulletChecker"],
  related: [
    "quantify-resume-without-numbers",
    "instant-rejection-knockout-questions",
    "can-ats-read-pdf",
  ],
};

export default article;
