import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { atsPath, blogPath } from "../../../paths";

const HR_DIVE =
  "https://www.hrdive.com/news/near-instant-rejections-may-have-changed-job-search-behavior/875085/";
const GREENHOUSE_AUTO_REJECT =
  "https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject";
const GREENHOUSE_MATCHING =
  "https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching";
const WORKDAY_RULES =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7";
const ASHBY_AUTO_REJECT = "https://docs.ashbyhq.com/auto-reject-applications";
const ICIMS_KNOCKOUT = "https://www.icims.com/blog/recruiting-process-automation/";
const TALEO_DISQUALIFY =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-prescreeningsectioninrequisition.html";
const SAP_DISQUALIFY = "https://userapps.support.sap.com/sap/support/knowledge/en/2204476";
const SMARTRECRUITERS_KNOCKOUT =
  "https://learning.sap.com/courses/smartrecruiters-for-sap-successfactors-academy/creating-rejection-screening-questions_ed2425b9-fd44-4e3d-ab8b-e96adca1c225";
const WORKABLE_KNOCKOUT = "https://help.workable.com/hc/en-us/articles/115012238688";
const BAMBOOHR_DISQUALIFY = "https://help.bamboohr.com/s/article/587638";
const RECRUITEE_KNOCKOUT = "https://support.recruitee.com/articles/6108676";

const article: BlogArticle = {
  slug: "instant-rejection-knockout-questions",
  title: "Reprovado em minutos: as perguntas eliminatórias",
  crumb: "Reprovação automática",
  description:
    "Reprovado minutos depois de se candidatar? Quase sempre é uma pergunta eliminatória do formulário. Como cada ATS as usa e o que revisar antes de enviar.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Um e-mail de reprovação que chega dez minutos depois da candidatura dá a impressão de que um robô leu o seu currículo e jogou no lixo. Normalmente é mais simples: uma das suas respostas do formulário de candidatura bateu com uma regra que a empresa tinha configurado antes.",
  top: {
    kind: "checklist",
    title: "Antes de clicar em Enviar",
    intro:
      "Estas são as perguntas configuradas com mais frequência para reprovar automaticamente. Compare cada uma com o anúncio da vaga antes de começar o formulário.",
    items: [
      "Autorização de trabalho: você pode trabalhar legalmente no país da vaga, e vai precisar de patrocínio de visto agora ou no futuro?",
      "Local: você pode trabalhar de onde a vaga está, se mudar ou ir ao escritório nos dias que ela pede?",
      "Anos: você tem os anos de experiência que o anúncio coloca como requisito, na habilidade que ele cita?",
      "Registro ou certificado: a vaga exige um que você tenha agora, naquela região ou país (por exemplo, registro ativo em um conselho profissional como CRM, Coren ou CREA)?",
      "Formação: um diploma é obrigatório, ou o anúncio diz “ou experiência equivalente”?",
      "Horário: você consegue fazer os turnos, fins de semana, plantões ou viagens que ela descreve?",
      "Início: você pode começar quando eles precisam, contando o seu aviso prévio?",
      "Salário: se o formulário pergunta a sua pretensão salarial, a faixa publicada serve para você?",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "A resposta curta: quase sempre são as suas respostas do formulário",
      blocks: [
        {
          type: "p",
          text: "A maioria dos sistemas de recrutamento permite que a empresa marque algumas perguntas do formulário como **perguntas eliminatórias** (também chamadas de perguntas de filtro ou de desclassificação). Se você escolhe a resposta marcada, o sistema te descarta assim que você envia a candidatura. Ninguém lê o seu currículo antes.",
        },
        {
          type: "p",
          text: `Acontece com frequência. Em uma pesquisa da JobAssist com quase 7 mil adultos dos Estados Unidos, do Reino Unido, do Canadá e da Austrália, [publicada pelo HR Dive](${HR_DIVE}) (em inglês) em novembro de 2026, quase metade de quem tinha se candidatado a uma vaga no último ano disse ter recebido uma reprovação menos de dez minutos depois da candidatura.`,
        },
      ],
    },
    {
      id: "what-they-look-like",
      title: "Como são as perguntas eliminatórias",
      blocks: [
        {
          type: "p",
          text: "Quase sempre são perguntas de sim/não ou de escolher em uma lista, porque são fáceis de conferir para um programa. Estas são típicas (exemplos inventados, escritos como os formulários reais perguntam):",
        },
        {
          type: "ul",
          items: [
            "“Você tem autorização para trabalhar legalmente no Brasil?”",
            "“Você vai precisar, agora ou no futuro, de patrocínio para um visto de trabalho?”",
            "“Você tem pelo menos 3 anos de experiência em administração de Salesforce?”",
            "“Você pode trabalhar presencialmente no nosso escritório de São Paulo três dias por semana?”",
            "“Você tem registro ativo no Coren para atuar como enfermeiro(a)?”",
            "“Você tem disponibilidade para trabalhar aos fins de semana?”",
            "“Qual é o seu nível de escolaridade mais alto?”",
          ],
        },
        {
          type: "p",
          text: "Um campo de texto livre (“Conte por que você se interessa”) raramente é eliminatório, porque não existe uma única resposta para comparar. Esse uma pessoa lê, se alguém ler. Os sites de vagas, como o LinkedIn e a Gupy, também permitem que as empresas incluam perguntas de filtro nas vagas.",
        },
      ],
    },
    {
      id: "by-system",
      title: "Regras eliminatórias em cada sistema de recrutamento",
      blocks: [
        {
          type: "p",
          text: "Isto é o que os fabricantes dos sistemas mais comuns dizem nas próprias páginas de ajuda (em inglês). Cada empresa decide se ativa essas regras, então leia como o que é possível, não como o que toda empresa faz.",
        },
        {
          type: "table",
          caption:
            "Reprovação automática por respostas do formulário, segundo a documentação de cada fabricante",
          head: ["Sistema", "O que a documentação diz", "Fonte"],
          rows: [
            [
              `[Greenhouse](${atsPath("greenhouse")})`,
              "A empresa pode reprovar automaticamente algumas respostas a perguntas de sim/não e de escolher em uma lista.",
              `[Ajuda do Greenhouse](${GREENHOUSE_AUTO_REJECT})`,
            ],
            [
              `[Workday](${atsPath("workday")})`,
              "A empresa pode criar regras que descartam candidatos automaticamente, por exemplo quem não pode trabalhar no país da vaga.",
              `[Documentação do Workday](${WORKDAY_RULES})`,
            ],
            [
              `[Ashby](${atsPath("ashby")})`,
              "As regras podem reprovar uma candidatura no envio, com base nas respostas, e o e-mail pode atrasar vários dias.",
              `[Documentação do Ashby](${ASHBY_AUTO_REJECT})`,
            ],
            [
              `[iCIMS](${atsPath("icims")})`,
              "A empresa pode incluir perguntas eliminatórias que descartam candidatos na candidatura.",
              `[iCIMS](${ICIMS_KNOCKOUT})`,
            ],
            [
              `[Taleo](${atsPath("taleo")})`,
              "As perguntas de desclassificação são obrigatórias, e as respostas podem te desclassificar automaticamente.",
              `[Documentação da Oracle](${TALEO_DISQUALIFY})`,
            ],
            [
              `[SAP SuccessFactors](${atsPath("successfactors")})`,
              "Uma resposta errada a uma pergunta de desclassificação te reprova automaticamente, e as perguntas com nota podem ter uma pontuação mínima.",
              `[Nota da SAP](${SAP_DISQUALIFY})`,
            ],
            [
              `[SmartRecruiters](${atsPath("smartrecruiters")})`,
              "Qualquer pergunta de sim/não ou de lista suspensa pode ser eliminatória. Por padrão, o e-mail de reprovação sai uma hora depois.",
              `[SAP Learning](${SMARTRECRUITERS_KNOCKOUT})`,
            ],
            [
              `[Workable](${atsPath("workable")})`,
              "As perguntas eliminatórias são só de sim/não. A resposta eliminatória te desclassifica, e você não é avisado.",
              `[Ajuda do Workable](${WORKABLE_KNOCKOUT})`,
            ],
            [
              `[BambooHR](${atsPath("bamboohr")})`,
              "Uma pergunta de sim/não pode ser configurada para te desclassificar automaticamente.",
              `[Ajuda do BambooHR](${BAMBOOHR_DISQUALIFY})`,
            ],
            [
              `[Recruitee](${atsPath("recruitee")})`,
              "As perguntas eliminatórias desclassificam automaticamente a resposta errada e também podem mandar o e-mail de reprovação.",
              `[Ajuda do Recruitee](${RECRUITEE_KNOCKOUT})`,
            ],
          ],
        },
        {
          type: "note",
          text: "Repare nos prazos. Alguns sistemas mandam o não em minutos, outros esperam uma hora, o Ashby pode segurá-lo por vários dias e o Workable pode nunca te avisar. Uma reprovação lenta também pode ser automática.",
        },
      ],
    },
    {
      id: "other-reasons",
      title: "Outros motivos para um não rápido",
      blocks: [
        {
          type: "ul",
          items: [
            "**A vaga já estava preenchida** ou congelada, e o anúncio continuou no ar. Algumas equipes encerram de uma vez todas as candidaturas pendentes.",
            "**Você já tinha se candidatado à mesma vaga.** Alguns sistemas marcam candidaturas repetidas, e o recrutador pode encerrar a nova.",
            "**A sua localização não batia.** Um endereço fora da região de contratação pode fazer um recrutador te descartar em segundos, mesmo sem nenhuma regra.",
            "**O recrutador foi rápido.** Quem analisa uma pilha de candidaturas pode ver um desencontro claro em segundos.",
          ],
        },
      ],
    },
    {
      id: "not-a-robot",
      title: "O que provavelmente não está acontecendo",
      blocks: [
        {
          type: "p",
          text: "A história popular diz que um software dá nota a cada currículo e joga fora a maioria antes que uma pessoa os veja. Não é o que a documentação dos fabricantes descreve. Os recursos de IA que eles documentam classificam, etiquetam ou ordenam candidatos para um recrutador ler; as reprovações automáticas que eles documentam vêm de regras sobre as respostas do formulário.",
        },
        {
          type: "p",
          text: `O Greenhouse, por exemplo, diz que o Talent Matching dele etiqueta cada candidato de Strong match até Limited match e nunca avança nem reprova ninguém sozinho ([ajuda do Greenhouse](${GREENHOUSE_MATCHING}), em inglês). O seu currículo continua importando muito, porque decide quem é lido primeiro. Só que ele raramente é o motivo de uma reprovação que chega em minutos.`,
        },
      ],
    },
    {
      id: "answer-truthfully",
      title: "Responda a verdade, e sempre do mesmo jeito",
      blocks: [
        {
          type: "p",
          text: "Dá vontade de marcar “sim” para passar pelo filtro. Não faça isso. As suas respostas ficam no seu cadastro naquela empresa, os recrutadores leem quando abrem a sua candidatura e elas são conferidas de novo na proposta. Uma resposta falsa sobre autorização de trabalho ou um registro profissional pode fazer a empresa retirar a proposta depois que você já pediu demissão do emprego atual.",
        },
        {
          type: "p",
          text: "A coerência também importa. Se você se candidata a várias vagas de uma empresa, o recrutador pode ver todas juntas. Escreva uma vez as suas respostas de sempre (autorização de trabalho, aviso prévio, faixa salarial, disponibilidade para mudança) e reutilize.",
        },
        {
          type: "p",
          text: `O Otto para Chrome pode fazer essa parte por você. Com o ${PLANS.pro.name}, o Fill with Otto preenche os formulários do Greenhouse, Lever, Ashby e Workday com o seu currículo e as suas respostas salvas, deixa para você as perguntas de autodeclaração e consentimento, e nunca clica em Enviar ([ver planos](/pricing)).`,
        },
      ],
    },
    {
      id: "check-the-must-haves",
      title: "Confira os requisitos antes de preencher o formulário",
      blocks: [
        {
          type: "p",
          text: "Leia o anúncio como um recrutador: procure as linhas que dizem requisito, imprescindível, mínimo ou obrigatório, e compare cada uma com a sua situação real. Se alguma for um não definitivo (um registro que você não tem, um país onde você não pode trabalhar), o mais provável é que o formulário te descarte, e o seu tempo rende mais na próxima vaga.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Cole a vaga e o seu currículo na verificação de compatibilidade gratuita. Ela mostra as habilidades que a vaga cita e quais aparecem no seu currículo, para você notar um requisito que falta antes de começar o formulário.",
        },
        {
          type: "p",
          text: `Se o que falta são anos de experiência, leia [vaga júnior pedindo experiência](${blogPath("entry-level-jobs-requiring-experience")}) para saber o quanto esse número costuma ser firme.`,
        },
      ],
    },
    {
      id: "rejected-anyway",
      title: "Foi reprovado mesmo assim? O que fazer agora",
      blocks: [
        {
          type: "ol",
          items: [
            "**Revise as suas respostas.** A maioria dos sistemas mostra uma cópia da sua candidatura. Se você escolheu uma resposta errada sem querer (um “Não” para a autorização de trabalho quando queria dizer “Sim”), escreva uma vez para o recrutador, explique e pergunte se podem te reconsiderar.",
            "**Não se candidate de novo com outras respostas.** O recrutador normalmente vê as duas candidaturas, e uma resposta alterada pega pior do que o não original.",
            "**Procure outras vagas na mesma empresa.** Uma pergunta eliminatória em uma vaga não bloqueia as outras, a menos que o motivo (como a autorização de trabalho) valha para todas.",
            "**Anote o motivo.** Se a mesma pergunta te elimina várias vezes, ajuste a sua busca: outros locais, vagas remotas ou empregos que não exijam aquele registro.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "Por que fui reprovado minutos depois de me candidatar?",
      answer:
        "O mais comum é que uma das suas respostas do formulário tenha batido com uma regra eliminatória configurada pela empresa, como autorização de trabalho, local ou anos de experiência. Com menos frequência, a vaga já estava preenchida ou um recrutador te descartou rápido.",
    },
    {
      question: "Um e-mail de reprovação imediato é automático?",
      answer:
        "Normalmente, sim. Sistemas como Greenhouse, SmartRecruiters e Recruitee podem mandar a reprovação automaticamente quando uma resposta bate com uma regra eliminatória. Alguns mandam na hora, outros esperam uma hora e outros seguram por vários dias.",
    },
    {
      question: "Posso me candidatar de novo depois de uma reprovação por pergunta eliminatória?",
      answer:
        "Você pode se candidatar a outras vagas da mesma empresa. Se candidatar de novo à mesma vaga com respostas diferentes é má ideia: o recrutador pode ver as duas, e as respostas ficam no seu cadastro.",
    },
    {
      question: "A IA reprova currículos automaticamente?",
      answer:
        "Não do jeito que muita gente teme. Os recursos de IA que os grandes sistemas documentam classificam ou etiquetam candidatos para um recrutador. As reprovações automáticas que eles documentam vêm de regras sobre as respostas do formulário.",
    },
    {
      question: "Devo responder “sim” para passar por uma pergunta eliminatória?",
      answer:
        "Não. As respostas são conferidas de novo mais adiante, e uma resposta falsa sobre autorização de trabalho, um registro profissional ou um diploma pode te custar a proposta depois de você ter aceitado.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "entry-level-jobs-requiring-experience",
    "tailor-resume-with-chatgpt",
  ],
};

export default article;
