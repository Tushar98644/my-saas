import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, comparePath } from "../../../paths";

const article: BlogArticle = {
  slug: "how-to-get-past-ats",
  title: "Como passar pelo filtro do ATS, segundo os fabricantes",
  crumb: "Como passar pelo filtro do ATS",
  description:
    "Como passar pelo filtro do ATS segundo os fabricantes: o que Greenhouse, Workday e Taleo filtram de verdade, o que é mito e 4 coisas que você controla.",
  topic: "ATS",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Um sistema de rastreamento de candidatos (ATS) basicamente guarda, busca e ordena candidaturas; a maioria das decisões continua sendo tomada por pessoas. As reprovações automáticas que existem vêm principalmente das respostas do formulário. Para passar pelo filtro, entregue um arquivo que ele consiga ler, as palavras exatas das habilidades que você tem de verdade e respostas honestas no formulário.",
  top: {
    kind: "tool",
    tool: "resumeChecker",
    title: "Primeiro, veja o que o software lê",
    intro:
      "Envie o seu currículo para o verificador de currículo gratuito para ver o texto que o software de recrutamento extrai dele e quais verificações do arquivo ele passa. Não precisa criar conta.",
  },
  sections: [
    {
      id: "what-an-ats-does",
      title: "O que um ATS faz de verdade",
      blocks: [
        {
          type: "p",
          text: "Um ATS é o banco de dados de candidatos da empresa. Segundo as páginas de ajuda dos próprios fabricantes, ele faz quatro coisas:",
        },
        {
          type: "ol",
          items: [
            "**Guarda** a sua candidatura: copia o texto do currículo em campos e mantém o arquivo.",
            "**Cuida do formulário:** as perguntas da candidatura, incluindo algumas que podem reprovar certas respostas automaticamente.",
            "**Busca:** os recrutadores filtram candidatos por palavras-chave, localização e respostas.",
            "**Ordena:** alguns sistemas classificam ou dão nota aos candidatos em relação à vaga, muitas vezes com IA que a empresa ativa.",
          ],
        },
        {
          type: "p",
          text: "Só a segunda, o formulário, diz não com frequência sem que uma pessoa participe. O resto decide quem é lido primeiro e quem aparece em uma busca.",
        },
      ],
    },
    {
      id: "myth-vs-fact",
      title: "Mito e realidade, segundo a documentação dos fabricantes",
      blocks: [
        {
          type: "table",
          caption:
            "Afirmações comuns sobre o ATS, comparadas com a documentação dos fabricantes (em inglês)",
          head: ["Mito", "O que a documentação diz", "Fonte"],
          rows: [
            [
              "O ATS lê o seu currículo e descarta a maioria",
              "A IA do Greenhouse classifica os candidatos de Strong match até Limited match e, segundo o Greenhouse, nunca avança nem reprova ninguém sozinha.",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching)",
            ],
            [
              "Nada é reprovado automaticamente",
              "A empresa pode configurar o formulário para reprovar automaticamente algumas respostas a perguntas de sim/não ou de escolher em uma lista.",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject)",
            ],
            [
              "Palavras parecidas também contam",
              "No filtro por palavras-chave do Greenhouse, uma palavra só conta se for exatamente a que o recrutador buscou. O Taleo busca palavras exatas, a menos que o recrutador ative Related Terms (termos relacionados).",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering), [Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html)",
            ],
            [
              "PDF não pode ser lido",
              "A busca por palavras-chave do Taleo lê arquivos PDF, Word, RTF, texto e HTML. O problema são os escaneados e as imagens, não o PDF em si.",
              "[Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html), [SAP](https://userapps.support.sap.com/sap/support/knowledge/en/2081576)",
            ],
            [
              "Hoje qualquer layout funciona",
              "O Greenhouse diz que colunas, tabelas e dados de contato no cabeçalho, no rodapé ou em uma caixa de texto confundem o seu leitor de currículos.",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)",
            ],
            [
              "Basta uma seção de habilidades",
              "O leitor de currículos do Workday nunca preenche o campo Habilidades a partir do seu currículo.",
              "[Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html)",
            ],
          ],
        },
        {
          type: "note",
          text: "**Sobre a famosa estatística de reprovações.** Você vai ler muitas vezes que o software reprova a maioria dos currículos antes que uma pessoa os veja. A Hiration rastreou esse número até um estudo nunca publicado, de uma empresa de redação de currículos que não existe mais, por volta de 2012 ([Hiration](https://www.hiration.com/blog/ats-auto-reject-resume-myth/), em inglês). Também não encontramos nenhuma documentação de fabricante que o sustente.",
        },
      ],
    },
    {
      id: "where-rejection-is-automatic",
      title: "Onde a reprovação automática é real: o formulário",
      blocks: [
        {
          type: "p",
          text: `Quase todos os fabricantes documentam as perguntas eliminatórias. Uma resposta errada a uma pergunta de desclassificação te reprova no SAP SuccessFactors, e a empresa pode definir uma pontuação mínima nas perguntas com nota ([SAP](https://userapps.support.sap.com/sap/support/knowledge/en/2204476)). As respostas eliminatórias do Workable te desclassificam sem aviso ([Workable](https://help.workable.com/hc/en-us/articles/115012238688)). O Ashby pode reprovar uma candidatura no momento do envio, com base nas respostas ([Ashby](https://docs.ashbyhq.com/auto-reject-applications)). Mais em [reprovado minutos depois de se candidatar](${blogPath("instant-rejection-knockout-questions")}).`,
        },
        {
          type: "ul",
          items: [
            "Leia duas vezes cada pergunta de sim/não. “Você precisa, agora ou no futuro, de patrocínio de visto?” não é o mesmo que “Você tem autorização para trabalhar?”.",
            "Responda a verdade. Um “sim” falso para passar por uma pergunta eliminatória pode aparecer mais tarde, na proposta ou em uma checagem de antecedentes, e isso é pior.",
            "Mantenha as respostas coerentes entre vagas da mesma empresa. Muitos sistemas guardam um único perfil de candidato por pessoa em cada empresa.",
          ],
        },
      ],
    },
    {
      id: "search",
      title: "Busca: as palavras exatas ainda importam",
      blocks: [
        {
          type: "p",
          text: "Quando um recrutador filtra uma pilha de candidatos por palavra-chave, o sistema procura a palavra que ele digitou. Se a vaga diz “Salesforce” e o seu currículo diz “CRM”, você pode não aparecer. Use as palavras do próprio anúncio para as habilidades que você tem de verdade, escritas do mesmo jeito, e inclua a forma curta e a longa quando ficar natural (“otimização para buscadores (SEO)”). Se a vaga estiver em inglês, use também os termos em inglês.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Cole a vaga e o seu currículo na verificação de compatibilidade gratuita para ver quais habilidades a vaga cita e quais aparecem no seu currículo.",
        },
      ],
    },
    {
      id: "sorting-and-ai",
      title: "Classificação e notas de IA: uma linha para cada requisito",
      blocks: [
        {
          type: "p",
          text: "Os recursos de IA mais recentes comparam você com os requisitos da vaga um a um, e normalmente é a empresa que precisa ativá-los:",
        },
        {
          type: "ul",
          items: [
            "Quando uma empresa ativa a nova nota do Workday HiredScore, ela compara cada requisito da vaga com o seu currículo; cumprir todos os básicos dá um A ou um B ([Workday](https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html)).",
            "A análise com IA do Ashby marca cada critério da equipe como cumprido, não cumprido ou indefinido, e os recrutadores podem ordenar pela proporção de critérios cumpridos ([Ashby](https://docs.ashbyhq.com/ai-assisted-application-review)).",
            "O Workable Agent te dá uma nota em relação aos requisitos da equipe, e os obrigatórios contam em dobro ([Workable](https://help.workable.com/hc/en-us/articles/38381544828695-Using-the-Workable-Agent)).",
          ],
        },
        {
          type: "p",
          text: `A lição é a mesma em todos: se você cumpre um requisito, dê a ele uma linha no currículo que o comprove. Mais em [como escrever um currículo para a triagem com IA](${blogPath("resume-for-ai-screening")}).`,
        },
      ],
    },
    {
      id: "what-you-control",
      title: "O que você controla",
      blocks: [
        {
          type: "ol",
          items: [
            `**Um arquivo que o software consiga ler.** Uma coluna, dados de contato no corpo, texto real em vez de imagens. No Brasil, a foto não é necessária; se você incluir, que ela não cubra nem substitua nenhum texto. Confira com o [verificador de currículo](${SEO_PATHS.resumeChecker}) gratuito e veja [se o ATS lê currículo em PDF ou em duas colunas](${blogPath("can-ats-read-pdf")}).`,
            "**As palavras exatas** da vaga para as habilidades que você tem de verdade.",
            "**Uma linha para cada requisito obrigatório**, com o que você fez e o resultado.",
            "**Respostas honestas e cuidadosas no formulário**, porque é ali que acontece a maioria das reprovações automáticas.",
          ],
        },
        {
          type: "p",
          text: `Cada sistema funciona de um jeito um pouco diferente. O nosso [guia de sistemas de recrutamento](${SEO_PATHS.ats}) reúne o que cada fabricante documenta, como o [Greenhouse](${atsPath("greenhouse")}), o [Workday](${atsPath("workday")}) e o [Taleo](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "ats-score-tools",
      title: "O que as ferramentas de “nota ATS” medem, e o que não medem",
      blocks: [
        {
          type: "p",
          text: "Muitos sites de currículo vendem uma “nota ATS”. Nenhum dos fabricantes acima publica uma nota que você possa conferir, então essas ferramentas medem a própria ideia de compatibilidade: normalmente quantas palavras da vaga aparecem no seu currículo, mais algumas verificações de formato. Isso pode ajudar a encontrar uma habilidade que falta. Não pode dizer como uma empresa específica configurou o sistema, quais recursos de IA ativou nem o que um recrutador vai buscar.",
        },
        {
          type: "p",
          text: `Trate qualquer nota como uma lista de tarefas, não como uma aprovação. Para ver como uma ferramenta de nota conhecida se compara com o Otto, veja [a nossa comparação com o Jobscan](${comparePath("jobscan")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "O ATS reprova currículos automaticamente?",
      answer:
        "Raramente só pelo currículo. As reprovações automáticas documentadas vêm das respostas do formulário, como perguntas eliminatórias sobre autorização de trabalho ou um registro profissional obrigatório. O currículo é principalmente guardado, buscado e, se a empresa ativar, recebe uma nota para um recrutador.",
    },
    {
      question: "É verdade que a maioria dos currículos nunca chega a uma pessoa?",
      answer:
        "Não encontramos nenhuma fonte que sustente isso. A estatística popular vem de uma afirmação nunca publicada de uma empresa que não existe mais, e a documentação dos fabricantes descreve recrutadores que buscam e ordenam candidaturas, não um software que as apaga.",
    },
    {
      question: "Devo copiar a descrição da vaga no meu currículo?",
      answer:
        "Não. Use as palavras exatas da vaga para as habilidades e ferramentas que você tem de verdade, em linhas que mostrem como você as usou. Colar a descrição, ou escondê-la em texto branco, não prova nada para a pessoa que lê o seu currículo.",
    },
    {
      question: "O que é melhor para o ATS, PDF ou Word?",
      answer:
        "Os dois funcionam na maioria dos sistemas se tiverem texto real. A busca do Taleo lê os dois. Evite PDFs escaneados e arquivos feitos de imagens, que segundo a SAP não são bem lidos.",
    },
    {
      question: "Um ATS consegue ler um currículo em duas colunas?",
      answer:
        "Muitas vezes, mal. O Greenhouse inclui colunas e tabelas entre o que confunde o seu leitor de currículos. Uma coluna só é a opção mais segura.",
    },
  ],
  tools: ["resumeChecker", "jobMatch", "bulletChecker"],
  related: ["instant-rejection-knockout-questions", "can-ats-read-pdf", "resume-for-ai-screening"],
};

export default article;
