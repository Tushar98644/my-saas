import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "greenhouse-icims-taleo-application-status",
  title: "Status da candidatura no Greenhouse, iCIMS e Taleo",
  crumb: "Status da candidatura",
  description:
    "O que significa cada status da sua candidatura no Greenhouse, iCIMS, Taleo, SuccessFactors, Lever e Ashby, segundo os manuais, e o que fazer em cada um.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Quase todo status de candidatura diz onde a sua candidatura está, não o que foi decidido. Cada empresa dá nome às próprias etapas, então a mesma etiqueta pode querer dizer coisas diferentes em duas empresas. Veja o que a documentação de cada sistema diz e o que fazer depois.",
  top: {
    kind: "checklist",
    title: "Qual sistema de recrutamento esta vaga usa?",
    intro:
      "Olhe o endereço da página onde você preenche a candidatura, não a página de carreiras da empresa. A primeira correspondência diz o sistema.",
    items: [
      "boards.greenhouse.io ou job-boards.greenhouse.io: Greenhouse",
      "jobs.lever.co: Lever",
      "jobs.ashbyhq.com: Ashby",
      "myworkdayjobs.com: Workday",
      "icims.com em qualquer parte do endereço: iCIMS",
      "taleo.net: Oracle Taleo",
      "successfactors.com ou successfactors.eu: SAP SuccessFactors",
      "Ainda não sabe? O rodapé do formulário ou o aviso de privacidade costuma citar o software.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "A resposta curta: o status é a etiqueta da empresa",
      blocks: [
        {
          type: "p",
          text: "O software de recrutamento, ou ATS (sistema de rastreamento de candidatos), deixa cada empresa escolher as palavras que você vê. A documentação do Taleo diz que os administradores podem personalizar os status mostrados aos candidatos ([documentação da Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otcug/c-jobsubmissionstatus.html)). O SAP SuccessFactors guarda uma etiqueta interna e outra, diferente, para o candidato em cada status ([nota da SAP](https://userapps.support.sap.com/sap/support/knowledge/en/2536174)). E os próprios fabricantes não vão te dizer mais nada:",
        },
        {
          type: "ul",
          items: [
            "O Greenhouse diz que é “solely a processor of candidate applications” (só processa as candidaturas) e que não informa o status de nenhuma; ele te manda falar com a empresa ([central de ajuda do Greenhouse](https://support.greenhouse.io/hc/en-us/articles/360037854231-Candidate-inquiries-about-application-status)).",
            "O iCIMS diz que você pode ver o seu status no seu painel de candidato e que dúvidas sobre ele vão para a empresa onde você se candidatou ([ajuda do iCIMS para candidatos](https://team.icims.com/jobseekerhelp)).",
          ],
        },
        {
          type: "p",
          text: "Então leia o status como “onde está a minha candidatura” e o e-mail de uma pessoa como a notícia de verdade.",
        },
      ],
    },
    {
      id: "status-table",
      title: "O que cada status significa, sistema por sistema",
      blocks: [
        {
          type: "table",
          caption:
            "O que cada status significa, segundo os manuais do fabricante quando eles explicam",
          head: ["Sistema", "Status que você vê", "O que significa", "O que fazer"],
          rows: [
            [
              "Greenhouse",
              "**Active** (no MyGreenhouse)",
              "A sua candidatura está aberta. Todas começam como ativas.",
              "Espere umas duas semanas e depois faça o follow-up",
            ],
            [
              "Greenhouse",
              "**Inactive** (no MyGreenhouse)",
              "Com os status ativados, passa a inativa quando o e-mail de reprovação é enviado, ou quatro dias depois da data da reprovação se nenhum foi enviado.",
              "Siga em frente; peça feedback só se você fez entrevista",
            ],
            [
              "iCIMS",
              "**Under Review**, **Under Consideration**, **In Progress**",
              "Etiquetas que a empresa deu às próprias etapas. Não confirmam que uma pessoa leu a sua candidatura.",
              "Faça o follow-up depois de umas duas semanas",
            ],
            [
              "Taleo",
              "**Draft**",
              "Você começou a candidatura, mas não enviou.",
              "Termine e envie, senão ela não conta",
            ],
            [
              "Taleo",
              "**Complete** ou **Completed**",
              "Você terminou a candidatura e clicou em Submit. Não diz nada sobre análise nem decisão.",
              "Anote a data e espere",
            ],
            [
              "Taleo",
              "**Withdrawn**",
              "Você retirou a candidatura.",
              "Se candidate de novo só se a vaga ainda estiver aberta",
            ],
            [
              "SuccessFactors",
              "A etiqueta própria da empresa",
              "Cada status tem uma etiqueta para o candidato escrita pela empresa, diferente da que os recrutadores veem.",
              "Trate como no iCIMS: uma etapa, não uma decisão",
            ],
            [
              "Lever, Ashby",
              "Normalmente nenhum",
              "Não encontramos uma página de status para candidatos na documentação pública deles, então o e-mail é o seu status.",
              "Fique de olho na caixa de entrada e na pasta de spam",
            ],
          ],
        },
        {
          type: "p",
          text: "Fontes: [acompanhamento de candidaturas no MyGreenhouse](https://support.greenhouse.io/hc/en-us/articles/35745912017435-MyGreenhouse-Application-Tracking), [status de candidatura no Oracle Taleo](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otcug/c-jobsubmissionstatus.html), [Oracle: o que é uma candidatura concluída](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-completedcandidatesubmission.html). Todas em inglês.",
        },
      ],
    },
    {
      id: "greenhouse",
      title: "Greenhouse: Application Review e MyGreenhouse",
      blocks: [
        {
          type: "p",
          text: "Todo processo no Greenhouse começa com uma etapa **Application Review** e termina com uma etapa **Offer**; as etapas do meio quem decide é a empresa ([central de ajuda do Greenhouse](https://support.greenhouse.io/hc/en-us/articles/115002194903-Interview-plan-overview)). Os recrutadores fazem a triagem dos candidatos no Application Review, e é ali também que atuam as regras automáticas que podem te fazer avançar ou te eliminar.",
        },
        {
          type: "p",
          text: "Se você se candidatou em um quadro de vagas do Greenhouse, uma conta gratuita no MyGreenhouse reúne as suas candidaturas em um só lugar. Segundo o Greenhouse, uma candidatura aparece como ativa por padrão e passa a inativa depois de uma reprovação, e o candidato não é avisado da mudança. Então uma candidatura inativa sem nenhum e-mail costuma significar que a empresa a encerrou.",
        },
        {
          type: "p",
          text: `Como o Greenhouse lê e busca currículos nós explicamos no nosso [guia do Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "icims",
      title: "iCIMS: Under Review, Under Consideration e os outros",
      blocks: [
        {
          type: "p",
          text: "O iCIMS não publica uma lista única de status, porque cada empresa define os seus. As páginas que afirmam que **Under Consideration** sempre vem antes ou depois de **Under Review** estão chutando; a ordem depende de como aquela empresa montou as próprias etapas.",
        },
        {
          type: "ul",
          items: [
            "**No que você pode confiar:** o status mudou, então alguém ou algo moveu a sua candidatura.",
            "**No que não:** que um recrutador leu a candidatura ou que a decisão está perto.",
            "**O que ajuda:** empresas que usam o iCIMS podem incluir perguntas eliminatórias que descartam candidatos no envio da candidatura ([blog do iCIMS](https://www.icims.com/blog/recruiting-process-automation/)). Se a reprovação chegar rápido, revise primeiro as suas respostas do formulário.",
          ],
        },
        {
          type: "p",
          text: `Veja o [guia do iCIMS](${atsPath("icims")}) para saber o que mais o iCIMS documenta.`,
        },
      ],
    },
    {
      id: "taleo",
      title: "Taleo: o que “Completed” quer dizer e o que não quer",
      blocks: [
        {
          type: "p",
          text: "A Oracle define uma candidatura concluída como aquela em que o candidato terminou o formulário e clicou em Submit ([documentação da Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-completedcandidatesubmission.html)). Só isso. Não indica que a vaga foi preenchida nem que você foi descartado.",
        },
        {
          type: "p",
          text: "Dois fatos do Taleo importam mais do que o status. As perguntas de desclassificação são obrigatórias, e as suas respostas podem te eliminar automaticamente. Além disso, a empresa pode marcar habilidades e perguntas como obrigatórias (Required), e os recrutadores podem ver só quem cumpre todas ([documentação da Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21b/otfru/prescreening-candidates.html)).",
        },
        {
          type: "p",
          text: `Mais no nosso [guia do Taleo](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "successfactors-lever-ashby",
      title: "SuccessFactors, Lever e Ashby",
      blocks: [
        {
          type: "ul",
          items: [
            `**SAP SuccessFactors:** o status que você vê é a etiqueta para candidatos escrita pela empresa. Uma resposta errada a uma pergunta eliminatória te elimina automaticamente, e a empresa pode definir uma pontuação mínima nas perguntas com nota ([nota da SAP](https://userapps.support.sap.com/sap/support/knowledge/en/2204476)). Veja o [guia do SuccessFactors](${atsPath("successfactors")}).`,
            `**Lever:** os recrutadores podem ver uma porcentagem de **Talent Fit** que indica o quanto as suas habilidades se parecem com as da vaga, e o Lever diz que a decisão final é do recrutador ([Lever](https://www.lever.co/ai-features)). Veja o [guia do Lever](${atsPath("lever")}).`,
            `**Ashby:** a empresa pode criar regras que reprovam uma candidatura automaticamente no envio, com base nas respostas do formulário, e o e-mail pode ficar retido por vários dias ([documentação do Ashby](https://docs.ashbyhq.com/auto-reject-applications)). Veja o [guia do Ashby](${atsPath("ashby")}).`,
          ],
        },
        {
          type: "note",
          text: "**“Flagged as spam” no Ashby.** O Ashby pode verificar se um formulário foi enviado por uma pessoa ou por um robô, e a documentação avisa que uma configuração rígida “might cause Ashby to reject applications from actual candidates” (pode reprovar candidatos reais) ([documentação do Ashby](https://docs.ashbyhq.com/job-board-application-spam-protection)). Se um formulário não for enviado, tente mais tarde e, se continuar falhando, escreva para o recrutador da empresa com o link da vaga.",
        },
      ],
    },
    {
      id: "silent-rejections",
      title: "Por que o e-mail de reprovação chega tarde, ou nunca",
      blocks: [
        {
          type: "p",
          text: "Silêncio nem sempre quer dizer que você continua no processo. O Ashby deixa a empresa segurar os e-mails de reprovação por vários dias, as perguntas eliminatórias do Workable te descartam sem aviso ([central de ajuda do Workable](https://help.workable.com/hc/en-us/articles/115012238688)) e, quando uma empresa ativa os status do MyGreenhouse, o Greenhouse marca a candidatura como inativa quatro dias depois da reprovação, mesmo que nenhum e-mail tenha saído. Muitas empresas não mandam nenhum.",
        },
        {
          type: "p",
          text: `O Workday tem os próprios status; veja [o que significa cada status do Workday](${blogPath("workday-application-status")}). Para todos os sistemas, o [guia de sistemas de recrutamento](${SEO_PATHS.ats}) reúne o que cada fabricante documenta.`,
        },
      ],
    },
    {
      id: "what-to-do",
      title: "O que fazer em cada status",
      blocks: [
        {
          type: "ol",
          items: [
            "**Submitted, Complete ou Active:** anote a data. Não faça follow-up ainda.",
            `**Sem mudança depois de umas duas semanas:** mande um follow-up curto para o recrutador. Use um destes [modelos de e-mail de follow-up](${blogPath("follow-up-email-after-applying")}).`,
            "**Uma mudança de status depois de uma entrevista:** se ninguém te escreveu, pergunte para a pessoa que marcou a sua entrevista como está o processo.",
            "**Inactive, Not selected ou Rejected:** siga em frente. Se você fez entrevista, tudo bem pedir feedback em uma linha e com educação.",
            "**Sem mudança em um mês e sem resposta ao seu follow-up:** considere encerrado e invista o seu tempo em vagas mais recentes.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Guarde todos os status em um só lugar",
      blocks: [
        {
          type: "p",
          text: `Cada empresa é uma conta diferente, mesmo usando o mesmo sistema, então os status acabam espalhados por uma dúzia de logins. Mantenha uma lista só com a empresa, o link da vaga, o sistema, a data da candidatura e o último status. Um [modelo de controle de candidaturas no Google Sheets](${blogPath("job-application-tracker-google-sheets")}) basta.`,
        },
        {
          type: "p",
          text: `O [controle de candidaturas](${SEO_PATHS.applicationTracker}) do Otto guarda ${TRACKER_LIMITS.free} candidatura com lembrete de follow-up em uma conta gratuita. O ${PLANS.pro.name} acompanha até ${TRACKER_LIMITS.pro.toLocaleString("pt-BR")} e atualiza cada uma com os seus e-mails de vagas, então um e-mail de reprovação muda o status por você.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "O que significa “Under Consideration” no iCIMS?",
      answer:
        "É uma etiqueta que a empresa escolheu para uma das suas etapas. Significa que a sua candidatura continua aberta, mas não confirma que uma pessoa a leu. Se não mudar em umas duas semanas, faça o follow-up com o recrutador.",
    },
    {
      question: "“Submission status: Completed” no Taleo quer dizer que fui reprovado?",
      answer:
        "Não. A documentação da Oracle define uma candidatura concluída como aquela em que você terminou o formulário e clicou em Submit. Não diz nada sobre análise nem decisão.",
    },
    {
      question: "O Greenhouse pode me dizer o status da minha candidatura?",
      answer:
        "Não. O Greenhouse diz que processa candidaturas para as empresas e não informa o status de nenhuma, então fale com a empresa. Se você se candidatou em um quadro de vagas do Greenhouse, o MyGreenhouse mostra se cada candidatura está ativa ou inativa.",
    },
    {
      question: "Por que o meu status mudou sem nenhum e-mail?",
      answer:
        "Muitos sistemas mudam o status antes de mandar um e-mail, ou em vez de mandar. O Greenhouse, por exemplo, não avisa o candidato quando uma candidatura passa a inativa. Trate a mudança como uma pista e espere uma pessoa confirmar.",
    },
    {
      question: "Dá para saber se um recrutador abriu a minha candidatura?",
      answer:
        "Não nos sistemas deste artigo. Nenhuma das documentações públicas deles descreve mostrar ao candidato quando um recrutador vê a candidatura.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: ["workday-application-status", "follow-up-email-after-applying", "how-to-get-past-ats"],
};

export default article;
