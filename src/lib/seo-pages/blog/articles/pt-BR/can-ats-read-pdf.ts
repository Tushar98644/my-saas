import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, comparePath } from "../../../paths";

const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const WORKABLE_FILES =
  "https://help.workable.com/hc/en-us/articles/115012238108-What-types-of-files-can-be-uploaded-on-the-application-form";
const SAP_PARSING = "https://userapps.support.sap.com/sap/support/knowledge/en/2081576";
const RECRUITEE_PARSING = "https://support.recruitee.com/articles/4752121";

const article: BlogArticle = {
  slug: "can-ats-read-pdf",
  title: "O ATS lê currículo em PDF, do Canva ou em duas colunas?",
  crumb: "O ATS lê meu currículo?",
  description:
    "O ATS lê currículo em PDF, feito no Canva ou em duas colunas? O que dizem Greenhouse, Workday, Lever e outros, e como testar o seu arquivo de graça agora.",
  topic: "Currículo",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Sim, os grandes sistemas de recrutamento leem PDF, desde que o texto seja texto de verdade. Os problemas vêm do layout: imagens, caixas de texto, barras laterais e algumas colunas. Veja o que o fabricante de cada sistema diz e como testar o seu próprio arquivo em um minuto.",
  top: {
    kind: "tool",
    tool: "resumeChecker",
    title: "Teste o seu arquivo em 60 segundos",
    intro:
      "Envie o seu currículo em PDF ou Word para o verificador de currículo gratuito. Ele mostra o texto que o software de recrutamento extrai do seu arquivo, na ordem de leitura, e avisa sobre colunas, caixas de texto e dados de contato presos no cabeçalho. Não precisa criar conta. Prefere não enviar? Abra o PDF, selecione tudo, copie e cole em um editor de texto simples: o que você vê é mais ou menos o que um leitor automático recebe.",
  },
  sections: [
    {
      id: "short-answer",
      title: "A resposta curta",
      blocks: [
        {
          type: "ul",
          items: [
            "**PDF:** sim, se você consegue selecionar o texto. Um PDF escaneado ou feito só de imagem não pode ser lido.",
            "**Word (DOCX):** sim. Taleo e Workable incluem arquivos do Word na documentação.",
            "**Canva:** muitas vezes, mas as barras laterais, as caixas de texto e os ícones podem bagunçar a leitura. Teste.",
            "**Duas colunas:** às vezes. Greenhouse e Recruitee dizem que colunas confundem os seus leitores.",
          ],
        },
        {
          type: "p",
          text: "Cada empresa configura o seu sistema de rastreamento de candidatos (ATS) do seu jeito, então ninguém pode prometer como uma empresa específica vai tratar o seu arquivo. O que você pode fazer é conferir se o arquivo entrega o texto limpo e na ordem certa.",
        },
      ],
    },
    {
      id: "by-system",
      title: "O que cada sistema de recrutamento diz sobre arquivos e layout",
      blocks: [
        {
          type: "p",
          text: "Cada linha vem das páginas de ajuda ou da documentação do próprio fabricante (em inglês).",
        },
        {
          type: "table",
          caption: "Arquivos e layouts de currículo, por sistema de recrutamento",
          head: ["Sistema", "O que a documentação diz", "Fonte"],
          rows: [
            [
              `[Greenhouse](${atsPath("greenhouse")})`,
              "Não lê currículos com mais de 2,5 MB. Colunas, tabelas e dados de contato no cabeçalho, no rodapé ou em uma caixa de texto causam problemas.",
              `[Ajuda do Greenhouse](${GREENHOUSE_PARSE})`,
            ],
            [
              `[Lever](${atsPath("lever")})`,
              "Não lê imagens, nem provavelmente nenhum arquivo cujo texto você não consegue selecionar.",
              `[Ajuda do Lever](${LEVER_PARSING})`,
            ],
            [
              `[Workday](${atsPath("workday")})`,
              "O que ele lê muda conforme o layout e a ordem das palavras; arquivos sem imagens funcionam melhor. Nunca preenche Habilidades nem Idiomas.",
              `[Documentação do Workday](${WORKDAY_PARSING})`,
            ],
            [
              `[Taleo](${atsPath("taleo")})`,
              "A busca por palavras-chave lê anexos em PDF, Word, RTF, texto e HTML.",
              `[Documentação da Oracle](${TALEO_SEARCH})`,
            ],
            [
              `[Workable](${atsPath("workable")})`,
              "Aceita PDF, DOC, DOCX, RTF, HTML ou ODT, até 5 MB.",
              `[Ajuda do Workable](${WORKABLE_FILES})`,
            ],
            [
              `[SAP SuccessFactors](${atsPath("successfactors")})`,
              "PDFs escaneados ou feitos a partir de imagens não são bem lidos. As listas suspensas nunca são preenchidas a partir do currículo.",
              `[Nota da SAP](${SAP_PARSING})`,
            ],
            [
              `[Recruitee](${atsPath("recruitee")})`,
              "Colunas, gráficos, texto dentro de imagens ou um e-mail que só aparece no cabeçalho ou no rodapé costumam causar problemas.",
              `[Ajuda do Recruitee](${RECRUITEE_PARSING})`,
            ],
          ],
        },
        {
          type: "p",
          text: `O padrão se repete em todos: texto real, uma única ordem de leitura e os dados de contato no corpo do documento. Os [guias de ATS](${SEO_PATHS.ats}) têm as notas completas de cada sistema.`,
        },
      ],
    },
    {
      id: "pdf-or-word",
      title: "PDF ou Word? Qual enviar",
      blocks: [
        {
          type: "ol",
          items: [
            "**Se o anúncio da vaga ou o formulário pede um formato, use esse.** Está decidido.",
            "**Se não pede, um PDF com texto real é uma boa escolha padrão.** Ele fica igual em qualquer tela, e todos os sistemas acima o leem.",
            "**Envie um DOCX** se o seu PDF não passar no teste de selecionar o texto e você não conseguir corrigir a exportação, ou se um recrutador pedir um arquivo editável.",
            "**Mantenha o arquivo leve.** O Greenhouse para em 2,5 MB e o Workable em 5 MB. Um currículo só de texto costuma ser bem menor; um arquivo pesado geralmente indica uma imagem ou uma fonte incorporada.",
          ],
        },
      ],
    },
    {
      id: "canva",
      title: "O ATS lê currículo feito no Canva?",
      blocks: [
        {
          type: "p",
          text: "O Canva exporta texto real, então as palavras costumam estar lá. O problema é a ordem. Um layout do Canva é um conjunto de caixas posicionadas na página, e um leitor pode pegá-las na ordem em que foram adicionadas, não na ordem em que o seu olho lê. Uma barra lateral de habilidades pode parar no meio de um emprego, ou o seu nome pode cair no final.",
        },
        {
          type: "ul",
          items: [
            "Escolha um layout de uma coluna só, ou leve o conteúdo da barra lateral para a coluna principal.",
            "Coloque e-mail e telefone no corpo, não em uma faixa de cabeçalho nem dentro de uma forma.",
            "Troque os ícones (um telefone, um envelope) por palavras: “Telefone”, “E-mail”.",
            "Baixe como PDF padrão e não escolha nenhuma opção que transforme o arquivo em imagem.",
            "Faça o teste de copiar e colar, ou passe o arquivo baixado pelo verificador de currículo.",
          ],
        },
        {
          type: "p",
          text: `Quer um layout de uma coluna desde o começo? A [comparação entre Otto e Canva](${comparePath("canva")}) mostra a diferença nos currículos.`,
        },
      ],
    },
    {
      id: "two-columns",
      title: "O ATS lê currículo em duas colunas?",
      blocks: [
        {
          type: "p",
          text: "Às vezes. Um leitor que percorre a página de um lado ao outro mistura as duas colunas linha por linha: meio cargo e depois meia habilidade. Um leitor que entende colunas faz certo. Você não tem como saber qual cada empresa usa, e Greenhouse e Recruitee citam colunas como um problema conhecido.",
        },
        {
          type: "p",
          text: "O verificador de currículo avisa se o seu layout tem duas colunas e mostra em que ordem ele lê o seu texto. Se a ordem sai errada ali, conte que também sai errada em alguns sistemas de recrutamento. Se sai limpa, melhor, mas uma coluna continua sendo a opção mais segura.",
        },
      ],
    },
    {
      id: "other-layout-details",
      title: "Cabeçalhos, ícones, tabelas, links, fontes e foto",
      blocks: [
        {
          type: "table",
          caption: "Decisões menores de layout e o que fazer",
          head: ["Elemento", "O risco", "O que fazer"],
          rows: [
            [
              "Cabeçalho e rodapé",
              "Greenhouse e Recruitee dizem que dados de contato que só estão ali podem se perder",
              "Coloque nome, e-mail e telefone no corpo",
            ],
            [
              "Tabelas",
              "As células podem ser lidas fora de ordem",
              "Use linhas simples e tabulações",
            ],
            [
              "Ícones e símbolos",
              "São lidos como caracteres estranhos ou ignorados",
              "Use palavras: E-mail, Telefone, LinkedIn",
            ],
            [
              "Links",
              "Um link escondido atrás de uma palavra pode se perder",
              "Mostre o endereço como texto, por exemplo linkedin.com/in/seunome",
            ],
            [
              "Fontes",
              "Fontes pouco comuns podem transformar letras em caracteres errados",
              "Use uma fonte comum e faça o teste de copiar e colar",
            ],
            [
              "Marcadores, negrito, itálico",
              "Raramente são um problema sozinhos",
              "Use marcadores redondos simples e pouca formatação",
            ],
            [
              "Foto",
              "No Brasil, a foto não é exigida e muitos recrutadores preferem currículo sem ela; o leitor não a lê e ela deixa o arquivo mais pesado",
              "Deixe de fora, a menos que a vaga peça; se incluir, que seja pequena e sem texto por cima",
            ],
          ],
        },
      ],
    },
    {
      id: "scanned-pdfs",
      title: "PDFs escaneados ou feitos só de imagem",
      blocks: [
        {
          type: "p",
          text: "Um documento escaneado, uma foto tirada com o celular salva como PDF ou um layout exportado como imagem não têm texto, só pixels. Lever e SAP dizem que os seus leitores não conseguem lidar com eles. O teste é simples: se você não consegue selecionar uma palavra do PDF, volte ao documento original e exporte um PDF novo, ou envie um DOCX.",
        },
      ],
    },
    {
      id: "the-fix",
      title: "A solução: um modelo de uma coluna",
      blocks: [
        {
          type: "p",
          text: `Se o seu arquivo não passa no teste, o mais rápido costuma ser trocar o layout, não reescrever o currículo. Os [modelos de currículo](${SEO_PATHS.resumeTemplates}) do Otto são todos de uma coluna com texto real, e cada PDF é testado lendo-o de volta. Dois deles, Classic e Compact, podem ser baixados de graça em PDF. Você pode colar o seu conteúdo no [criador de currículo](${SEO_PATHS.resumeBuilder}) e trocar de formato sem digitar tudo de novo.`,
        },
        {
          type: "p",
          text: `Vai se candidatar pelo Workday? [O preenchimento automático do currículo no Workday não funciona](${blogPath("workday-resume-autofill-not-working")}) explica o que revisar no próprio formulário.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "O ATS lê um PDF feito em LaTeX?",
      answer:
        "Normalmente sim, porque o LaTeX gera texto real. Algumas fontes e caracteres especiais saem errados ao copiar, então faça o teste de copiar e colar ou use o verificador de currículo, e corrija o que virar símbolo estranho.",
    },
    {
      question: "Currículo feito no Google Docs funciona?",
      answer:
        "Sim. Vá em Arquivo, depois Fazer download, e escolha PDF ou Word. Os dois mantêm o texto real. Não envie um link de compartilhamento, a menos que o formulário peça.",
    },
    {
      question: "Meu currículo precisa ter uma página só para o ATS?",
      answer:
        "Não. O número de páginas não muda se o texto pode ser lido ou não. O tamanho importa para a pessoa que lê: uma página é comum no início da carreira, e duas é normal com mais experiência.",
    },
    {
      question: "O ATS lê marcadores (bullets)?",
      answer:
        "Sim. Marcadores redondos simples não dão problema. Símbolos pouco comuns, como setas ou sinais de visto de uma fonte especial, podem virar caracteres estranhos, então teste antes.",
    },
    {
      question: "O ATS lê links?",
      answer:
        "Ele lê o texto que você vê. Se o link está atrás de uma palavra como “Portfólio”, o endereço pode se perder, então escreva o endereço completo.",
    },
  ],
  tools: ["resumeChecker", "jobMatch", "bulletChecker"],
  related: [
    "workday-resume-autofill-not-working",
    "tailor-resume-with-chatgpt",
    "quantify-resume-without-numbers",
  ],
};

export default article;
