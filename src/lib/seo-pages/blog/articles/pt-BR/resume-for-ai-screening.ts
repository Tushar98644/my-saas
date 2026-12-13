import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "resume-for-ai-screening",
  title: "Como fazer um currículo para filtros de IA em 2026",
  crumb: "Currículo para filtros de IA",
  description:
    "O que a IA que filtra currículos no Workday, Greenhouse, Ashby e outros confere, segundo os manuais, e como escrever um currículo que prove cada requisito.",
  topic: "Currículo",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "A IA dos softwares de recrutamento de verdade faz principalmente uma coisa: compara o seu currículo com os requisitos da vaga, um por um, e mostra o resultado a um recrutador. Então o currículo que funciona é o que tem uma linha clara e verdadeira para cada requisito obrigatório, com as mesmas palavras do anúncio.",
  top: {
    kind: "template",
    title: "O mapa de requisitos",
    intro:
      "Preencha um bloco como este para cada requisito obrigatório da vaga, normalmente entre três e seis. Um requisito sem uma linha que o prove é uma lacuna para corrigir ou sobre a qual ser honesto.",
    parts: [
      {
        label: "Requisito",
        hint: "Copiado do anúncio, palavra por palavra",
        text: "[o requisito como o anúncio escreve, por exemplo “3 anos ou mais de SQL” ou “experiência com gestão de fornecedores”]",
      },
      {
        label: "Linha de prova",
        hint: "A linha do currículo que o comprova",
        text: "[verbo de ação] [o que você fez com isso] [para quem ou em que escala], [o resultado], usando [a palavra do anúncio para essa habilidade]",
      },
      {
        label: "Onde fica",
        hint: "Para quem lê encontrar rápido",
        text: "[cargo, empresa e datas, ou o projeto a que pertence]",
      },
      {
        label: "Lacuna",
        hint: "Só se não houver linha de prova",
        text: "[um exemplo real que você deixou de fora e pode acrescentar, ou então: ainda não, então aprenda ou deixe esta vaga de lado]",
      },
    ],
  },
  sections: [
    {
      id: "what-ai-screening-means",
      title: "O que “triagem com IA” significa nos produtos reais",
      blocks: [
        {
          type: "p",
          text: "Os artigos sobre triagem com IA costumam ficar no vago. Os fabricantes do software são mais concretos. Isto é o que a própria documentação deles (em inglês) diz sobre o que a IA faz:",
        },
        {
          type: "table",
          caption: "Recursos de triagem com IA, segundo a documentação de cada fabricante",
          head: ["Produto", "O que a IA faz", "Fonte"],
          rows: [
            [
              "Workday HiredScore",
              "Se a empresa ativar a nova classificação, compara cada requisito da vaga com o seu currículo; cumprir todos os básicos dá a você um A ou um B.",
              "[Workday](https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html)",
            ],
            [
              "Greenhouse Talent Matching",
              "Marca cada candidato de **Strong match** até **Limited match**. O Greenhouse diz que o recurso nunca avança nem reprova ninguém sozinho.",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching)",
            ],
            [
              "Revisão com IA do Ashby",
              "Marca cada critério da equipe como atendido, não atendido ou indefinido; os recrutadores podem ordenar pela parte atendida.",
              "[Ashby](https://docs.ashbyhq.com/ai-assisted-application-review)",
            ],
            [
              "Workable Agent",
              "Dá uma nota a você segundo os requisitos da equipe, e os obrigatórios contam em dobro. Marca um requisito como **Unknown** quando o seu currículo não diz o suficiente.",
              "[Workable](https://help.workable.com/hc/en-us/articles/38381544828695-Using-the-Workable-Agent)",
            ],
            [
              "SAP SuccessFactors",
              "Extrai as habilidades do seu currículo e as separa em correspondências exatas e habilidades que faltam.",
              "[SAP Learning](https://learning.sap.com/courses/sap-successfactors-recruiting-recruiter-experience-academy/using-ai-in-sap-successfactors-recruiting_fe692003-a8d0-4160-81fa-687a6a82b3a8)",
            ],
            [
              "Teamtailor Co-pilot",
              "Compara você com os critérios que a equipe escreve: atendido, não atendido ou um traço quando há pouca informação.",
              "[Teamtailor](https://support.teamtailor.com/en/articles/10209597-co-pilot-candidate-screening)",
            ],
          ],
        },
        {
          type: "p",
          text: "Dá para ver dois padrões. Primeiro, quase todos são recursos que a empresa decide ativar, então duas empresas com o mesmo sistema podem filtrar de jeitos diferentes. Segundo, eles conferem os requisitos um por um e marcam o que não encontram como ausente ou desconhecido.",
        },
      ],
    },
    {
      id: "one-line-per-requirement",
      title: "Dê a cada requisito obrigatório a sua própria linha",
      blocks: [
        {
          type: "p",
          text: "Se a IA confere “experiência com gestão de fornecedores” como um critério, ela procura provas exatamente disso. Um currículo que só cita fornecedores dentro de um parágrafo longo sobre operações pode voltar como desconhecido. Use o mapa de requisitos acima: um requisito, uma linha de prova.",
        },
        {
          type: "example",
          title: "Um requisito, uma linha",
          context: "Inventado: um anúncio pede “experiência com gestão de fornecedores”",
          text: "Fiz a gestão de 6 fornecedores de limpeza e segurança em 3 escritórios, renegociei 2 contratos e reduzi o orçamento de facilities em 40.000 dólares por ano.",
          why: "Usa a expressão do anúncio (“gestão de fornecedores”), dá a escala e termina em um resultado, então uma pessoa ou uma IA consegue ligá-la ao requisito em uma única leitura.",
        },
        {
          type: "p",
          text: `Para um padrão rápido de escrever linhas assim, veja a [fórmula XYZ no currículo](${blogPath("xyz-resume-formula")}).`,
        },
      ],
    },
    {
      id: "exact-words",
      title: "As palavras exatas continuam importando",
      blocks: [
        {
          type: "p",
          text: "As classificações com IA convivem com a velha busca por palavras-chave; não a substituem. O filtro de palavras-chave do Greenhouse só conta uma palavra se ela for exatamente igual à que o recrutador busca ([Greenhouse](https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering)), e o Taleo busca palavras exatas, a menos que o recrutador ative os termos relacionados (Related Terms) ([Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html)).",
        },
        {
          type: "p",
          text: "Então escreva a habilidade do jeito que o anúncio escreve. Se o anúncio diz “Google Analytics 4” e você colocou “GA”, use a versão do anúncio, pelo menos uma vez. E se o anúncio estiver em inglês, mesmo que a vaga seja no Brasil, use os termos em inglês para as habilidades técnicas.",
        },
      ],
    },
    {
      id: "skills-list-is-not-proof",
      title: "Uma lista de habilidades não é prova",
      blocks: [
        {
          type: "p",
          text: "Um bloco com 30 habilidades no fim da página ajuda um pouco na busca por palavras-chave e muito pouco na classificação com IA. O leitor de currículos do Workday nunca preenche o campo de habilidades (Skills) a partir do seu currículo ([Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html)), e o Winston, da SmartRecruiters, deduz habilidades a partir dos seus cargos ([SAP Learning](https://learning.sap.com/courses/smartrecruiters-for-sap-successfactors-academy/introducing-winston-match_f55ee6b8-e404-4ef4-87fa-056cab22f2ef)).",
        },
        {
          type: "p",
          text: "Mantenha uma seção curta de habilidades se quiser, mas coloque cada habilidade importante em uma linha que mostre você usando-a. Os nomes dos seus cargos também contam: se o seu era pouco comum, acrescente o nome usual entre parênteses, por exemplo “Herói do cliente (Analista de atendimento ao cliente)”.",
        },
      ],
    },
    {
      id: "no-stuffing",
      title: "Nada de encher de palavras-chave nem de texto em branco",
      blocks: [
        {
          type: "p",
          text: `Esconder a descrição da vaga em texto branco, ou repetir uma palavra-chave dez vezes, é um truque antigo que dá errado. O software de recrutamento copia o texto do seu arquivo, oculto ou não, então o recrutador pode acabar lendo o seu bloco escondido como texto normal. Envie o seu arquivo para o [verificador de currículo](${SEO_PATHS.resumeChecker}) gratuito para ver exatamente o que o software extrai.`,
        },
        {
          type: "p",
          text: "Encher de palavras também não ajuda com o filtro de IA que você está enfrentando: um critério como “experiência com gestão de fornecedores” pede provas, e uma frase repetida não é prova.",
        },
      ],
    },
    {
      id: "used-ai-to-write-it",
      title: "Os recrutadores percebem que você usou IA para escrever?",
      blocks: [
        {
          type: "p",
          text: `Não existe um detector confiável para isso, e nenhum dos fabricantes acima diz que o filtro deles procura isso. Os riscos reais são mais simples: linhas que soam iguais às de todo mundo e conquistas que você não sabe explicar em uma entrevista de emprego. Se uma ferramenta de IA escreveu uma linha, confira se ela é verdadeira, se você consegue falar dela por dois minutos e se soa como você. Para comandos que mantenham isso honesto, veja [como adaptar o currículo com o ChatGPT](${blogPath("tailor-resume-with-chatgpt")}).`,
        },
        {
          type: "tool",
          tool: "aiResumeCheck",
          text: "Cole o seu currículo no verificador gratuito de currículo escrito com IA para ver quais linhas soam como texto genérico de IA e como fazê-las soar como você.",
        },
      ],
    },
    {
      id: "layout",
      title: "O layout continua importando",
      blocks: [
        {
          type: "p",
          text: `A IA só consegue classificar o que o software conseguiu ler. O Greenhouse diz que colunas, tabelas e dados de contato no cabeçalho, no rodapé ou em uma caixa de texto confundem o leitor de currículos dele ([Greenhouse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)), e o Lever não consegue ler imagens ([Lever](https://help.lever.co/s/article/Understanding-Resume-Parsing)). Um arquivo de uma coluna só, com texto de verdade, é a opção segura. No Brasil, foto e dados como CPF, RG e estado civil em geral ficam fora do currículo; numa candidatura por ATS, uma foto não é lida como texto de qualquer forma. Mais em [um ATS consegue ler currículo em PDF, do Canva ou em duas colunas?](${blogPath("can-ats-read-pdf")}).`,
        },
        {
          type: "p",
          text: `Para ver o que cada sistema de recrutamento documenta, veja o nosso [guia de sistemas de recrutamento](${SEO_PATHS.ats}), começando pelo [Workday](${atsPath("workday")}) e pelo [Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "check-it",
      title: "Compare com a vaga antes de se candidatar",
      blocks: [
        {
          type: "tool",
          tool: "jobMatch",
          text: "Cole o anúncio da vaga e o seu currículo na análise de compatibilidade gratuita. Ela lista as habilidades que o anúncio cita e quais o seu currículo mostra, o que preenche quase todo o mapa de requisitos para você.",
        },
        {
          type: "p",
          text: `Depois, leia [como funciona a triagem do ATS](${blogPath("how-to-get-past-ats")}) para as partes da triagem que não têm nada de IA, como as perguntas eliminatórias do formulário.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "A IA lê os currículos agora?",
      answer:
        "Em muitos sistemas, sim, mas normalmente só quando a empresa ativa o recurso. Workday HiredScore, Greenhouse, Ashby, Workable, SAP e Teamtailor documentam recursos de IA que comparam o seu currículo com os requisitos da vaga e mostram o resultado a um recrutador.",
    },
    {
      question: "Um filtro com IA pode me reprovar automaticamente?",
      answer:
        "Os fabricantes descrevem a IA principalmente como uma ajuda que classifica ou marca candidatos para o recrutador. O Greenhouse diz que o Talent Matching nunca avança nem reprova ninguém sozinho. As reprovações automáticas estão documentadas sobretudo para as respostas do formulário, como as perguntas eliminatórias.",
    },
    {
      question: "Que palavras-chave devo usar para os filtros de IA?",
      answer:
        "As do anúncio, para habilidades que você tem de verdade, escritas do jeito que o anúncio escreve. Coloque cada uma em uma linha que mostre você usando-a, não só em uma lista de habilidades.",
    },
    {
      question: "Preciso de um currículo diferente para cada vaga?",
      answer:
        "Você precisa de uma versão diferente das primeiras linhas e de como escreve os requisitos obrigatórios. A sua trajetória é a mesma; quais linhas vêm primeiro e quais palavras você usa devem seguir o anúncio.",
    },
    {
      question: "Tudo bem usar o ChatGPT para escrever o meu currículo?",
      answer:
        "Sim, como rascunho. Confira se cada linha é verdadeira, se você consegue explicá-la em uma entrevista e se ela não soa como texto genérico de IA. Uma linha que você não consegue sustentar faz mais mal que uma simples.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "aiResumeCheck"],
  related: ["tailor-resume-with-chatgpt", "how-to-get-past-ats", "xyz-resume-formula"],
};

export default article;
