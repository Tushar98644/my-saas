import { FREE_JOB_MATCHES, PLANS, TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "why-am-i-not-getting-interviews",
  title: "Por que não me chamam para entrevista? Revise o currículo",
  crumb: "Por que não me chamam",
  description:
    "Ninguém chama você para entrevista? Faça quatro checagens grátis em 10 minutos: se o software lê o seu currículo, se mostra resultados, encaixe e nível.",
  topic: "Busca de emprego",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Quando você envia candidaturas e nada volta, a causa costuma ser uma de quatro: o software não consegue ler o seu arquivo, as suas linhas não mostram resultados, o seu currículo não mostra os requisitos obrigatórios da vaga ou você está mirando no nível errado. Dá para checar as quatro em uns dez minutos, de graça.",
  top: {
    kind: "checklist",
    title: "O diagnóstico de 10 minutos",
    intro:
      "Escolha uma vaga que realmente interessa a você e faça estas quatro checagens em ordem. Pare na primeira que falhar, corrija e passe para a próxima.",
    items: [
      "O software consegue ler o seu arquivo? Envie para o verificador de currículo gratuito e compare o texto que ele extrai com o que você escreveu. (2 minutos)",
      "As suas linhas mostram resultados? Cole os seus tópicos no verificador de tópicos gratuito e reescreva os que ele marcar. (3 minutos)",
      "O seu currículo mostra os requisitos obrigatórios desta vaga? Cole o anúncio e o currículo na análise de compatibilidade gratuita e leia as habilidades que faltam. (3 minutos)",
      "Você está mirando no nível certo? Cole o anúncio no verificador de vagas gratuito para ver o que vagas abertas parecidas pedem. (2 minutos)",
    ],
  },
  sections: [
    {
      id: "start-with-your-numbers",
      title: "Comece pelos seus próprios números",
      blocks: [
        {
          type: "p",
          text: "Antes de mudar qualquer coisa, conte duas coisas do último mês: quantas candidaturas você enviou e quantas tiveram resposta de uma pessoa (um e-mail de recrutador, uma ligação de triagem, um convite para entrevista de emprego). Os e-mails automáticos de “recebemos a sua candidatura” não contam. O padrão diz onde olhar primeiro.",
        },
        {
          type: "table",
          caption: "Para onde o seu padrão costuma apontar",
          head: ["O que você vê", "Causa provável", "Comece por"],
          rows: [
            [
              "Nenhuma resposta, em nenhum tipo de vaga",
              "O arquivo, as linhas ou o encaixe",
              "Checagens 1, 2 e 3",
            ],
            [
              "Reprovações em minutos ou horas",
              "Uma resposta do formulário, não o seu currículo",
              "As respostas do formulário, na checagem 3",
            ],
            [
              "Recrutadores ligam, mas depois não há entrevistas",
              "O nível, o salário ou como você conta a sua história",
              "A checagem 4 e depois a sua apresentação",
            ],
            [
              "Só respondem em um tipo de vaga",
              "É ali que você se encaixa melhor",
              "Candidate-se a mais vagas como essas",
            ],
          ],
        },
        {
          type: "p",
          text: `Mais uma coisa para descartar: algumas vagas não existem de verdade. Se quase todo o seu silêncio vem de poucas empresas que parecem publicar a mesma vaga várias vezes, leia [como saber se é uma vaga fantasma](${blogPath("is-it-a-ghost-job")}).`,
        },
      ],
    },
    {
      id: "check-1-reading",
      title: "Checagem 1: o software consegue ler o seu arquivo?",
      blocks: [
        {
          type: "p",
          text: "Os sistemas de rastreamento de candidatos (ATS) copiam o texto do seu arquivo para os próprios campos, e depois os recrutadores buscam nesse texto. Se a cópia sai bagunçada, um recrutador que busca as suas habilidades pode nunca ver você. Os fabricantes dizem isso abertamente:",
        },
        {
          type: "ul",
          items: [
            "O **Greenhouse** não consegue ler currículos com mais de 2,5 MB, e colunas, tabelas e dados de contato no cabeçalho, no rodapé ou em uma caixa de texto dão problema ([central de ajuda do Greenhouse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)).",
            "O **Lever** não consegue ler imagens, nem provavelmente nenhum arquivo cujo texto você não consegue selecionar ([central de ajuda do Lever](https://help.lever.co/s/article/Understanding-Resume-Parsing)).",
            "O **Workday** diz que o que ele lê depende do layout do arquivo e da ordem das palavras, e que arquivos sem imagens funcionam melhor ([documentação do Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html)).",
          ],
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Envie o seu currículo para o verificador de currículo gratuito. Confira se o seu nome, e-mail e telefone aparecem no topo, e se cada cargo aparece junto com a empresa e as datas. Se duas colunas saírem misturadas, essa é a sua primeira correção.",
        },
        {
          type: "p",
          text: "As correções de sempre: uma coluna só, dados de contato no corpo e não no cabeçalho, nada de texto dentro de imagens e um PDF exportado de um editor de texto, não escaneado. No Brasil, foto e dados como CPF, RG e estado civil em geral já ficam de fora do currículo; se você ainda coloca foto, ela não é lida como texto.",
        },
      ],
    },
    {
      id: "check-2-lines",
      title: "Checagem 2: as suas linhas mostram resultados?",
      blocks: [
        {
          type: "p",
          text: "Quando uma pessoa abre o seu currículo, cada linha tem poucos segundos para dizer o que você fez e o que resultou disso. Linhas que só listam atribuições (“Responsável pelos e-mails de clientes”) soam iguais às de todo mundo.",
        },
        {
          type: "example",
          title: "Antes e depois",
          context: "Uma linha inventada de atendimento ao cliente",
          text: "Antes: Responsável por responder aos chamados de clientes. Depois: Respondi cerca de 60 chamados por dia por e-mail e chat, e escrevi 12 artigos de ajuda que reduziram as perguntas repetidas sobre cobrança.",
          why: "A segunda versão começa com um verbo, dá a escala e termina em um resultado que importa para um gestor.",
        },
        {
          type: "p",
          text: `O [verificador de tópicos do currículo](${SEO_PATHS.bulletChecker}) gratuito marca as linhas que começam fracas, não dizem o resultado ou usam frases feitas. Para um padrão simples de reescrevê-las, veja a [fórmula XYZ no currículo, com 30 exemplos](${blogPath("xyz-resume-formula")}).`,
        },
      ],
    },
    {
      id: "check-3-must-haves",
      title: "Checagem 3: o currículo mostra os requisitos desta vaga?",
      blocks: [
        {
          type: "p",
          text: "Quase todo anúncio de vaga tem de três a seis requisitos reais escondidos entre os desejáveis. O software de recrutamento costuma conferi-los um por um:",
        },
        {
          type: "ul",
          items: [
            "No filtro de palavras-chave do Greenhouse, uma palavra da sua candidatura só conta se for exatamente igual à que o recrutador busca ([central de ajuda do Greenhouse](https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering)).",
            "Quando uma empresa ativa a nova classificação do Workday HiredScore, ela compara cada requisito da vaga com o seu currículo, um por um ([notas de versão do Workday](https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html)).",
            "Com a revisão por IA ativada, o Ashby marca cada critério da equipe como atendido, não atendido ou indefinido ([documentação do Ashby](https://docs.ashbyhq.com/ai-assisted-application-review)).",
          ],
        },
        {
          type: "p",
          text: "Então cada requisito obrigatório que você realmente atende precisa de uma linha que o comprove, com as palavras do anúncio. Se o anúncio diz “gestão de stakeholders” e o seu currículo diz “trabalhei com outras equipes”, uma busca com a expressão do anúncio não vai encontrar você.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Cole o anúncio e o seu currículo na análise de compatibilidade gratuita. Ela lista as habilidades que o anúncio cita e quais o seu currículo mostra, assim você vê as lacunas em uma tela só.",
        },
        {
          type: "note",
          text: `**Revise também as suas respostas do formulário.** Muitos sistemas deixam a empresa reprovar candidaturas automaticamente conforme as respostas a perguntas de sim ou não, como autorização de trabalho ou uma habilitação obrigatória ([Greenhouse](https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject), [Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7)). Se você é reprovado em poucas horas, costuma ser por uma resposta do formulário, não pelo seu currículo. Responda com a verdade, e sempre do mesmo jeito. Mais em [reprovado minutos depois de se candidatar](${blogPath("instant-rejection-knockout-questions")}).`,
        },
        {
          type: "p",
          text: `Para ver como os filtros com IA leem os requisitos, veja [como fazer um currículo para filtros de IA](${blogPath("resume-for-ai-screening")}).`,
        },
      ],
    },
    {
      id: "check-4-level",
      title: "Checagem 4: você está mirando no nível certo?",
      blocks: [
        {
          type: "p",
          text: "Um bom currículo também não recebe respostas se mira no nível errado: vagas sênior com dois anos de experiência, ou vagas júnior que na prática esperam cinco. Leia no anúncio os anos mínimos e as ferramentas que ele cita, e compare com vagas parecidas.",
        },
        {
          type: "p",
          text: `O [verificador de vagas](${SEO_PATHS.jobPostChecker}) gratuito mostra quantos anos vagas abertas parecidas, do mesmo nível, pedem e quais habilidades citam. Se esta vaga pede muito mais que as outras, talvez ela esteja acima do seu momento. Se você está bem na média, o problema provavelmente está em uma das três primeiras checagens. Vagas júnior são um caso à parte; veja [vagas de entrada que pedem experiência](${blogPath("entry-level-jobs-requiring-experience")}).`,
        },
      ],
    },
    {
      id: "fewer-better-matched-jobs",
      title: "Candidate-se a menos vagas, mas que combinem mais",
      blocks: [
        {
          type: "p",
          text: "Enviar mais candidaturas quase nunca resolve um problema de encaixe; só o repete. O conselho do Indeed para o silêncio depois de se candidatar é focar em menos vagas, que combinem mais e em que você atenda à maioria dos requisitos ([Indeed](https://www.indeed.com/news/releases/ghost-jobs-explained)).",
        },
        {
          type: "p",
          text: `O Otto lê vagas abertas nas próprias páginas de carreira das empresas e as ordena pelo seu currículo. Uma conta gratuita mostra as suas ${FREE_JOB_MATCHES} vagas mais compatíveis; o ${PLANS.pro.name} mostra todas. Com o ${PLANS.pro.name}, a extensão do Otto para Chrome também preenche os formulários do Greenhouse, Lever, Ashby e Workday com o seu currículo e as suas respostas salvas, e você revisa cada resposta e clica em Enviar. Veja os [preços](/pricing) para saber o que cada plano inclui.`,
        },
      ],
    },
    {
      id: "apply-early",
      title: "Candidate-se enquanto a vaga é nova",
      blocks: [
        {
          type: "p",
          text: `O Greenhouse diz que a maioria dos recrutadores revisa as candidaturas na ordem em que chegam ([blog do Greenhouse](https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job)). Uma vaga desta semana aproveita melhor o seu tempo que uma de dois meses atrás, mesmo que a antiga continue aberta. Mais sobre o Greenhouse no nosso [guia do Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "add-a-person",
      title: "Coloque uma pessoa por trás da sua candidatura",
      blocks: [
        {
          type: "p",
          text: "O seu currículo não precisa viajar sozinho. Depois de se candidatar, encontre o recrutador ou o gestor da vaga e mande uma mensagem curta, pelo LinkedIn ou por e-mail. Uma indicação de alguém da empresa, mesmo que você só tenha falado com a pessoa uma vez, coloca um nome ao lado da sua candidatura.",
        },
        {
          type: "example",
          title: "Uma mensagem para o gestor da vaga",
          context: "Inventada; enviada um ou dois dias depois da candidatura",
          text: "Oi, Dana: acabei de me candidatar à vaga de analista de dados da sua equipe. Há dois anos preparo os relatórios semanais de vendas de uma rede regional de lojas com SQL e Looker, algo bem parecido com o que o anúncio descreve. Se ajudar, posso mostrar um painel de exemplo. Obrigado, Sam",
          why: "Cita a vaga, dá uma prova que combina com o anúncio e oferece algo útil sem pedir uma ligação.",
        },
        {
          type: "p",
          text: `Se uma ou duas semanas passarem sem resposta, use um destes [modelos de e-mail de follow-up](${blogPath("follow-up-email-after-applying")}).`,
        },
      ],
    },
    {
      id: "track-and-adjust",
      title: "Registre tudo e mude uma coisa por semana",
      blocks: [
        {
          type: "p",
          text: `Mantenha todas as suas candidaturas em uma lista só, com a data, o link da vaga, a versão do currículo e qualquer resposta. A cada semana, mude uma única coisa (o arquivo, as primeiras linhas, o tipo de vaga) e veja se as respostas mudam. Se você mudar tudo de uma vez, não vai saber o que funcionou. Para começar, basta um [modelo gratuito de controle de candidaturas](${blogPath("job-application-tracker-google-sheets")}) no Google Sheets.`,
        },
        {
          type: "p",
          text: `O [controle de candidaturas](${SEO_PATHS.applicationTracker}) do Otto guarda ${TRACKER_LIMITS.free} candidatura com lembrete de follow-up em uma conta gratuita. O ${PLANS.pro.name} acompanha até ${TRACKER_LIMITS.pro.toLocaleString("pt-BR")} e atualiza o status com os seus e-mails sobre vagas.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Por que não me chamam para entrevista se eu atendo aos requisitos?",
      answer:
        "Atender aos requisitos e mostrar isso são coisas diferentes. As falhas comuns: o software lê mal o seu arquivo, o seu currículo descreve a habilidade com palavras diferentes das do anúncio, ou uma resposta do formulário reprovou você antes que alguém lesse o currículo. Faça as quatro checagens acima com uma vaga em que você sabe que se encaixa.",
    },
    {
      question: "Quantas candidaturas sem resposta indicam que algo está errado?",
      answer:
        "Não existe um número oficial. Se algumas semanas de candidaturas constantes e bem escolhidas não trazem nenhuma resposta de uma pessoa, considere que algo das quatro checagens está falhando e confira antes de enviar mais.",
    },
    {
      question: "Os sistemas de recrutamento reprovam currículos automaticamente?",
      answer: `Principalmente pelas respostas do formulário: a empresa pode colocar perguntas eliminatórias que reprovam algumas respostas automaticamente. O currículo em si normalmente é guardado e pesquisado, e alguns sistemas acrescentam classificações com IA para os recrutadores. Veja [como funciona a triagem do ATS](${blogPath("how-to-get-past-ats")}) para saber o que a documentação de cada fabricante diz.`,
    },
    {
      question: "Candidatar-se cedo importa mesmo?",
      answer:
        "Pode importar. O Greenhouse diz que a maioria dos recrutadores revisa as candidaturas na ordem em que chegam, então se candidatar nos primeiros dias de uma vaga dá mais chance de você ser lido antes de a lista de pré-selecionados fechar.",
    },
    {
      question: "É o meu currículo ou é o mercado de trabalho?",
      answer:
        "Podem ser as duas coisas, mas você só consegue mudar uma. Se o seu arquivo é bem lido, as suas linhas mostram resultados e o seu currículo cobre os requisitos obrigatórios, o resto é pontaria e momento: menos vagas, que combinem mais, enviadas cedo e com uma pessoa no meio.",
    },
  ],
  tools: ["resumeChecker", "bulletChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "how-to-get-past-ats",
    "resume-for-ai-screening",
  ],
};

export default article;
