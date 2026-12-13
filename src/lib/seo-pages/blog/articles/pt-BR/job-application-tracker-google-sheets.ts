import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const SHEETS_DROPDOWN = "https://support.google.com/docs/answer/186103";
const SHEETS_COLORS = "https://support.google.com/docs/answer/78413";
const WASHINGTON_LOG = "https://esd.wa.gov/job-search";
const UK_CLAIMANT_COMMITMENT =
  "https://www.gov.uk/government/publications/universal-credit-and-your-claimant-commitment-quick-guide/universal-credit-and-your-claimant-commitment";

const article: BlogArticle = {
  slug: "job-application-tracker-google-sheets",
  title: "Planilha grátis no Google Sheets para suas candidaturas",
  crumb: "Planilha de candidaturas",
  description:
    "Monte de graça no Google Sheets ou no Excel uma planilha de controle de candidaturas em três minutos: colunas, lista de status e fórmula de follow-up.",
  topic: "Busca de emprego",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Uma planilha para a sua busca de emprego só precisa responder três perguntas: onde eu me candidatei, em que status está e com quem eu preciso falar hoje? Este modelo faz isso em uma única planilha do Google Sheets, com uma data de follow-up que se preenche sozinha. Também funciona no Excel.",
  top: {
    kind: "template",
    title: "A planilha, em quatro peças",
    intro:
      "Copie para uma planilha nova. Os passos abaixo dizem onde vai cada peça. Sem cadastro e sem complementos. As fórmulas usam os nomes de função em português e ponto e vírgula (;) como separador; se a sua planilha usa vírgula, troque cada ; por uma vírgula.",
    parts: [
      {
        label: "Colunas",
        hint: "Cole na célula A1 e depois divida em colunas",
        text: "Empresa,Vaga,Link,Sistema de recrutamento,Data de envio,Versão do currículo,Status,Próximo passo,Data de follow-up,Contato,Faixa salarial,Notas",
      },
      {
        label: "Lista de status",
        hint: "A lista suspensa da coluna G",
        text: "Salva, Enviada, Triagem, Entrevista, Proposta, Reprovada, Sem resposta",
      },
      {
        label: "Fórmula de follow-up",
        hint: "Cole em I2 e arraste para baixo",
        text: '=SE(E2="";"";E2+7)',
      },
      {
        label: "Regra de cor para o que vence hoje",
        hint: "Fórmula personalizada para A2:L1000",
        text: '=E($G2="Enviada";$I2<>"";$I2<=HOJE())',
      },
    ],
  },
  sections: [
    {
      id: "set-it-up",
      title: "Monte em três passos",
      blocks: [
        {
          type: "ol",
          items: [
            "**Crie a planilha e a linha de cabeçalho.** Abra [sheets.new](https://sheets.new) para começar uma planilha em branco no Google Sheets. Cole a linha de Colunas em A1 e escolha Dados, depois Dividir texto em colunas. Congele a linha com Ver, depois Congelar, depois 1 linha.",
            `**Adicione a lista suspensa de status.** Selecione a coluna G de G2 para baixo, escolha Inserir, depois Lista suspensa, e digite os sete status como opções ([passos do Google](${SHEETS_DROPDOWN})).`,
            `**Adicione a data de follow-up e a cor.** Cole a fórmula em I2 e arraste para baixo; formate a coluna I como data com Formatar, depois Número, depois Data. Em seguida selecione A2:L1000, escolha Formatar, depois Formatação condicional, escolha “A fórmula personalizada é” e cole a regra de cor ([passos do Google](${SHEETS_COLORS})). As linhas que estão na hora do follow-up ficam destacadas.`,
          ],
        },
        {
          type: "note",
          text: "Usa o Excel? Cole a linha de Colunas em A1 e use Dados, depois Texto para Colunas, com a vírgula como delimitador. A lista suspensa é Validação de Dados com uma Lista, e a regra de cor vai em Formatação Condicional, Nova Regra, “Usar uma fórmula para determinar quais células devem ser formatadas”. Se o seu Excel ou a sua planilha estiverem em inglês, use IF, AND, TODAY, OR e COUNTIF em vez de SE, E, HOJE, OU e CONT.SE.",
        },
      ],
    },
    {
      id: "columns",
      title: "Para que serve cada coluna",
      blocks: [
        {
          type: "table",
          caption: "As doze colunas",
          head: ["Coluna", "O que colocar", "Por que ela existe"],
          rows: [
            ["Empresa", "O nome da empresa", "Para ordenar e identificar candidaturas repetidas"],
            [
              "Vaga",
              "O título exato do anúncio",
              "Duas vagas da mesma empresa se confundem depois",
            ],
            [
              "Link",
              "O endereço do anúncio",
              "Os anúncios somem; guarde também uma cópia do texto em Notas",
            ],
            [
              "Sistema de recrutamento",
              "Workday, Greenhouse, Gupy, Lever etc. (costuma aparecer no endereço da página de candidatura), ou o site por onde você se candidatou",
              "Cada um usa palavras de status e um login diferentes",
            ],
            [
              "Data de envio",
              "O dia em que você enviou",
              "A fórmula de follow-up conta a partir daqui",
            ],
            [
              "Versão do currículo",
              "O nome do arquivo que você enviou, como “Curriculo-AnalistaDados-v3”",
              "Para se preparar com a versão que eles de fato leram",
            ],
            ["Status", "Um dos sete status", "Você vê de relance como está tudo"],
            [
              "Próximo passo",
              "A próxima coisa que você vai fazer, em poucas palavras",
              "Transforma a planilha em uma lista de tarefas",
            ],
            [
              "Data de follow-up",
              "Preenchida pela fórmula: uma semana depois da candidatura",
              "Para nada escapar",
            ],
            [
              "Contato",
              "Recrutador ou quem te indicou, com e-mail ou LinkedIn",
              "Com quem fazer o follow-up",
            ],
            [
              "Faixa salarial",
              "A faixa publicada, se houver",
              "Útil quando surgir a pergunta da pretensão salarial",
            ],
            ["Notas", "Código da vaga, nomes de quem te entrevistou, o que for", "A sua memória"],
          ],
        },
        {
          type: "p",
          text: `As duas colunas que a maioria dos modelos pula são as mais úteis. **Versão do currículo** importa assim que você adapta o currículo a cada vaga: quando um recrutador ligar, você quer ter na frente a versão que ele viu. Se você manda um currículo em inglês para algumas vagas e em português para outras, anote aqui também. **Sistema de recrutamento** diz como ler o status do portal (veja [os status de candidatura no Workday](${blogPath("workday-application-status")})) e com qual conta entrar.`,
        },
      ],
    },
    {
      id: "statuses",
      title: "Uma lista de status, usada sempre do mesmo jeito",
      blocks: [
        {
          type: "table",
          caption: "Os sete status",
          head: ["Status", "Use quando"],
          rows: [
            ["Salva", "Você pretende se candidatar, mas ainda não se candidatou"],
            ["Enviada", "Você enviou a candidatura"],
            [
              "Triagem",
              "Você tem marcada ou já fez uma conversa com o recrutador ou uma primeira triagem",
            ],
            ["Entrevista", "Você está nas entrevistas com a equipe"],
            ["Proposta", "Você recebeu uma proposta"],
            ["Reprovada", "Disseram que não"],
            ["Sem resposta", "Você fez o follow-up e continua sem notícias; já seguiu em frente"],
          ],
        },
        {
          type: "p",
          text: "Fique com esses sete. Uma lista de vinte status dá trabalho para manter, e as contagens abaixo deixam de fazer sentido.",
        },
      ],
    },
    {
      id: "follow-up-formula",
      title: "Como funcionam a data de follow-up e as cores",
      blocks: [
        {
          type: "p",
          text: "A fórmula da coluna I soma sete dias à data da coluna E e fica em branco até você digitar uma data. Prefere duas semanas? Troque o 7 por 14.",
        },
        {
          type: "p",
          text: 'A regra de cor destaca uma linha quando o status continua Enviada e a data de follow-up é hoje ou anterior. Quando fizer o follow-up, mude à mão a data em I para a próxima checagem, ou mude o status. Adicione uma segunda regra com a fórmula =OU($G2="Reprovada";$G2="Sem resposta") e um preenchimento cinza para apagar as linhas encerradas.',
        },
      ],
    },
    {
      id: "weekly-review",
      title: "Uma revisão semanal de 15 minutos",
      blocks: [
        {
          type: "ol",
          items: [
            "Ordene por Data de follow-up e mande os follow-ups que venceram.",
            "Atualize cada status que mudou nesta semana. Confira o portal de cada sistema de recrutamento para as que ficaram em silêncio.",
            "Passe para Sem resposta tudo o que está há 30 dias sem retorno.",
            "Olhe as linhas Salva e escolha as que merecem uma candidatura nesta semana.",
            "Dê uma olhada nas contagens (próxima seção) e decida uma coisa para mudar.",
          ],
        },
      ],
    },
    {
      id: "numbers-to-watch",
      title: "Os números para acompanhar",
      blocks: [
        {
          type: "p",
          text: "Coloque estas fórmulas em uma coluna livre ou em uma segunda aba para contar cada status:",
        },
        {
          type: "ul",
          items: [
            '=CONT.SE(G:G;"Enviada") para as candidaturas abertas.',
            '=CONT.SE(G:G;"Triagem") para as primeiras conversas.',
            '=CONT.SE(G:G;"Entrevista") para as entrevistas.',
          ],
        },
        {
          type: "p",
          text: `Onde os números empacam diz o que consertar. Muitas candidaturas e nenhuma conversa costuma apontar para o currículo ou para a compatibilidade: confira se cada um mostra os requisitos obrigatórios da vaga com a [verificação de compatibilidade com a vaga](${SEO_PATHS.jobMatch}), gratuita. Conversas que não viram entrevista apontam para esse primeiro contato, e entrevistas que não viram proposta apontam para as entrevistas.`,
        },
      ],
    },
    {
      id: "job-search-log",
      title: "Use como registro para o seguro-desemprego",
      blocks: [
        {
          type: "p",
          text: `Em alguns países, quem recebe seguro-desemprego precisa provar que está procurando emprego e registrar onde se candidatou. Dois exemplos de fora: o estado de Washington (Estados Unidos) diz que você deve manter um registro de todas as suas atividades de busca de emprego e que ele pode entrar em contato com as empresas que você anotar ([Washington ESD](${WASHINGTON_LOG}), em inglês), e no Reino Unido o compromisso do Universal Credit pode incluir busca de emprego regular ([GOV.UK](${UK_CLAIMANT_COMMITMENT}), em inglês).`,
        },
        {
          type: "p",
          text: "Esta planilha já reúne quase tudo o que esses registros pedem: a empresa, a vaga, a data e o contato. As regras mudam de país para país; no Brasil, confira no gov.br o que o seguro-desemprego exige de você e acrescente a coluna que faltar, por exemplo como você se candidatou.",
        },
      ],
    },
    {
      id: "when-a-sheet-stops-working",
      title: "Quando a planilha não dá mais conta",
      blocks: [
        {
          type: "p",
          text: "Uma planilha funciona bem até você se candidatar a muitas vagas por semana e as novidades chegarem por e-mail mais rápido do que você consegue copiar. É aí que as pessoas param de atualizar.",
        },
        {
          type: "p",
          text: `O [controle de candidaturas](${SEO_PATHS.applicationTracker}) do Otto guarda as mesmas informações em um quadro, com o currículo que você enviou e um lembrete de follow-up. Uma conta gratuita acompanha ${TRACKER_LIMITS.free} candidatura. O ${PLANS.pro.name} acompanha até ${TRACKER_LIMITS.pro.toLocaleString("pt-BR")} e se atualiza com os e-mails dos seus processos seletivos: você os encaminha para o seu endereço do Otto com um filtro do Gmail, e um e-mail de “obrigado pela sua candidatura” adiciona a vaga, enquanto um convite para entrevista a faz avançar ([ver planos](/pricing)).`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Antes de a sua próxima candidatura entrar na planilha, confira a versão do currículo que você vai enviar com o verificador de currículo gratuito. Ele mostra o texto que o software de recrutamento extrai do seu arquivo.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Existe uma versão deste modelo para Excel?",
      answer:
        "As mesmas peças funcionam no Excel. Cole as colunas em A1 e use Texto para Colunas, crie a lista suspensa com Validação de Dados e adicione a regra de cor com Formatação Condicional e “Usar uma fórmula”.",
    },
    {
      question: "Quais colunas uma planilha de candidaturas deve ter?",
      answer:
        "No mínimo empresa, vaga, link, data de envio, status e data de follow-up. Vale acrescentar versão do currículo e sistema de recrutamento: elas dizem qual arquivo o recrutador viu e como ler o status do portal.",
    },
    {
      question: "Quando devo fazer follow-up de uma candidatura?",
      answer:
        "Uma semana depois da candidatura é um momento comum para perguntar, por isso a fórmula soma sete dias. Ajuste como preferir, e faça follow-up uma ou duas vezes, não mais.",
    },
    {
      question: "Devo anotar vagas a que ainda não me candidatei?",
      answer:
        "Sim, com o status Salva. Assim você guarda o link da vaga e consegue planejar a semana. Na revisão semanal, apague as linhas Salva que você descartou.",
    },
    {
      question: "Posso usar a planilha como registro para o seguro-desemprego?",
      answer:
        "Ela cobre quase tudo o que esses registros pedem, mas cada país define as próprias regras. Confira o que o órgão responsável exige e acrescente a coluna que faltar, como o modo como você se candidatou.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "workday-application-status",
    "tailor-resume-with-chatgpt",
    "instant-rejection-knockout-questions",
  ],
};

export default article;
