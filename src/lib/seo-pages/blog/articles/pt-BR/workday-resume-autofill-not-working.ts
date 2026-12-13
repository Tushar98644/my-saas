import { PLANS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const NEVADA_NOTICE =
  "https://workday.nevada.edu/resume-parsing-on-the-career-site-is-not-functional/";
const WORKDAY_CANDIDATE_PROFILE = "https://blog.workday.com/en-us/workday-candidate-profile.html";

const article: BlogArticle = {
  slug: "workday-resume-autofill-not-working",
  title: "Workday não preenche o seu currículo? 7 soluções",
  crumb: "Workday não preenche o CV",
  description:
    "O preenchimento automático do Workday pulou as suas habilidades ou dividiu os seus empregos? Sete soluções segundo os manuais do Workday e um checklist.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Você enviou o seu currículo e o Workday preencheu errado metade do formulário: empregos juntados, datas faltando, habilidades em branco. Parte disso é proposital, e quase todo o resto vem do layout do arquivo. Aqui estão sete soluções, começando pelo que diz a própria documentação do Workday.",
  top: {
    kind: "checklist",
    title: "Confira isto antes de enviar o currículo ao Workday",
    intro:
      "Um item para cada solução abaixo. Para a maioria das pessoas, os cinco primeiros bastam.",
    items: [
      "Conte com digitar à mão as suas habilidades (Skills) e idiomas (Languages). O leitor do Workday nunca os preenche.",
      "Use um currículo de uma coluna só, sem imagens, tabelas nem caixas de texto.",
      "Dê a cada emprego uma linha clara: cargo, empresa e datas como “mar. 2023 – atual”.",
      "Envie um PDF cujo texto você consiga selecionar, ou um DOCX.",
      "Confira cada página preenchida antes de clicar em Next: empregos separados, datas, formação e instituição de ensino.",
      "Tenha um bloco para copiar e colar com os seus empregos e respostas para as partes que você precisar redigitar.",
      "Se o preenchimento automático do navegador ou do gerenciador de senhas brigar com o formulário, desative nessa página.",
    ],
  },
  sections: [
    {
      id: "two-problems",
      title: "Primeiro: qual preenchimento automático está falhando?",
      blocks: [
        {
          type: "p",
          text: "“Preenchimento automático” quer dizer duas coisas diferentes em uma candidatura no Workday, e as soluções são diferentes:",
        },
        {
          type: "ul",
          items: [
            "**O leitor de currículos do próprio Workday.** Muitos portais de vagas começam com a opção **Autofill with Resume** (preencher com o currículo). O Workday lê o seu arquivo e preenche **My Experience**: empregos, formação etc. Aqui os problemas vêm do arquivo.",
            "**O seu navegador, o gerenciador de senhas ou uma extensão.** Eles preenchem campos adivinhando o que cada um pede. Aqui os problemas vêm do palpite: o seu telefone no campo do ramal, a sua rua no campo da cidade.",
          ],
        },
        {
          type: "p",
          text: "As soluções 1 a 5 tratam do leitor do Workday. A 6 e a 7 servem para terminar o formulário mais rápido quando o leitor não ajuda.",
        },
      ],
    },
    {
      id: "fix-1-skills",
      title: "Solução 1: digite você mesmo as habilidades e os idiomas",
      blocks: [
        {
          type: "p",
          text: `Isso não é um erro. O guia de administração do Workday diz que o leitor de currículos não preenche os campos **Skills** nem **Languages** de jeito nenhum ([documentação do Workday](${WORKDAY_PARSING})). Se eles estão vazios depois de enviar o arquivo, tudo está funcionando como previsto.`,
        },
        {
          type: "p",
          text: "Digite as habilidades do seu currículo que o anúncio da vaga também cita, do jeito que o anúncio escreve. O campo de habilidades costuma sugerir opções enquanto você digita; escolha a mais parecida.",
        },
      ],
    },
    {
      id: "fix-2-layout",
      title: "Solução 2: uma coluna, sem imagens, tabelas nem caixas de texto",
      blocks: [
        {
          type: "p",
          text: `A mesma página do Workday diz que o que o leitor extrai depende do layout do arquivo e da ordem das palavras, e que arquivos sem imagens funcionam melhor ([documentação do Workday](${WORKDAY_PARSING})). Um modelo em duas colunas, uma barra lateral com as suas habilidades ou empregos colocados em uma tabela podem sair na ordem errada. O mesmo vale para a foto: no Brasil ela em geral já fica fora do currículo, e se o seu ainda tiver, tire da cópia que você envia ao Workday.`,
        },
        {
          type: "p",
          text: `Se você fez o seu currículo em uma ferramenta de design, prepare uma cópia simples, de uma coluna, só para candidaturas. Os [modelos de currículo](${SEO_PATHS.resumeTemplates}) gratuitos incluem dois formatos de uma coluna que você pode baixar em PDF. [Um ATS consegue ler currículo em PDF, do Canva ou em duas colunas?](${blogPath("can-ats-read-pdf")}) explica o que falha em cada layout.`,
        },
      ],
    },
    {
      id: "fix-3-headers-dates",
      title: "Solução 3: cabeçalhos de emprego claros e datas simples",
      blocks: [
        {
          type: "p",
          text: "Esta não vem da documentação do Workday; é a solução mais sugerida por candidatos e serviços de orientação de carreira. Um leitor precisa descobrir onde um emprego termina e o próximo começa, e para isso se apoia no cargo, na empresa e nas datas.",
        },
        {
          type: "ul",
          items: [
            "Coloque o cargo, a empresa e as datas de cada emprego em uma ou duas linhas próprias, sempre na mesma ordem.",
            "Escreva as datas do mesmo jeito no documento inteiro: “mar. 2023 – atual” ou “03/2023 – 05/2025”. Evite estações do ano e anos soltos.",
            "Se você teve dois cargos na mesma empresa, dê a cada um o próprio nome e as próprias datas.",
            "Use títulos de seção simples: Experiência, Formação, Habilidades.",
          ],
        },
      ],
    },
    {
      id: "fix-4-file",
      title: "Solução 4: um PDF com texto de verdade, ou um DOCX",
      blocks: [
        {
          type: "p",
          text: `Abra o seu PDF e tente selecionar uma frase. Se não conseguir, o arquivo é uma imagem do texto e os leitores não conseguem tirar nada dele. A central de ajuda do Lever diz o mesmo sobre o próprio leitor: ele não consegue ler imagens, nem provavelmente nenhum arquivo cujo texto você não consegue selecionar ([ajuda do Lever](${LEVER_PARSING})). Exporte de novo pelo Word ou pelo Google Docs, ou envie um DOCX.`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Envie o seu arquivo para o verificador de currículo gratuito para ver o texto que o software de recrutamento extrai, na ordem em que ele lê. Se ali os seus empregos saírem bagunçados, o mais provável é que o Workday também os bagunce.",
        },
      ],
    },
    {
      id: "fix-5-check-each-page",
      title: "Solução 5: confira cada página preenchida antes de clicar em Next",
      blocks: [
        {
          type: "p",
          text: "Até um arquivo limpo precisa de uma revisão. Procure isto na página **My Experience**:",
        },
        {
          type: "ul",
          items: [
            "Dois empregos juntados em um, ou um emprego dividido em dois.",
            "Tópicos colados na descrição do emprego errado.",
            "Um emprego atual com data de saída, ou um emprego antigo marcado como atual.",
            "A formação e a área de estudo em branco. Costumam ser listas suspensas, que os leitores normalmente não preenchem.",
            "O seu nome, e-mail ou telefone tirados do lugar errado.",
          ],
        },
        {
          type: "p",
          text: "Corrija na própria página. O que o recrutador lê costuma ser o formulário, não o seu arquivo.",
        },
      ],
    },
    {
      id: "fix-6-copy-paste-block",
      title: "Solução 6: tenha um bloco para copiar e colar",
      blocks: [
        {
          type: "p",
          text: "Os formulários do Workday pedem sempre as mesmas coisas. Tenha uma nota de texto simples com cada emprego e cada resposta na ordem em que o formulário pede, e cole campo por campo.",
        },
        {
          type: "example",
          title: "Um emprego, pronto para colar",
          context: "Dados inventados; use os seus",
          text: "Cargo: Analista de atendimento ao cliente | Empresa: Brightline Software | Local: Remoto | De: 04/2023 | Até: Atual | Descrição: Respondi cerca de 40 chamados por dia por chat e e-mail para um app de reservas. Escrevi 12 artigos de ajuda que a equipe continua usando nas respostas. Treinei três pessoas novas na nossa ferramenta de chamados.",
          why: "Cada parte corresponde a um campo do Workday, as datas usam um só formato e a descrição cola limpa em um único campo.",
        },
        {
          type: "p",
          text: "Acrescente à mesma nota as suas respostas de sempre: autorização de trabalho, necessidade de patrocínio de visto, aviso prévio, pretensão salarial e como você conheceu a vaga. Responda sempre do mesmo jeito.",
        },
      ],
    },
    {
      id: "fix-7-extension",
      title: "Solução 7: use uma ferramenta de preenchimento que conheça o Workday",
      blocks: [
        {
          type: "p",
          text: "O preenchimento automático genérico do navegador foi pensado para páginas de pagamento, não para formulários de vaga com várias páginas, então ele erra com frequência. Se continuar preenchendo os campos errados em uma página do Workday, desative nessa página e cole a partir do seu bloco.",
        },
        {
          type: "p",
          text: `O Otto para Chrome foi feito para esses formulários. Com o ${PLANS.pro.name}, o Fill with Otto preenche as candidaturas do Workday, Greenhouse, Lever e Ashby com o seu currículo e as suas respostas salvas. O que ele não tem certeza fica esperando por você, as perguntas de autoidentificação e de consentimento ficam com você, e ele nunca clica em Enviar ([ver planos](/pricing)). O selo e a comparação de habilidades do Otto para Chrome são gratuitos ([ferramentas gratuitas](${SEO_PATHS.freeTools})).`,
        },
      ],
    },
    {
      id: "when-the-site-is-broken",
      title: "Quando o problema não é você: o leitor do portal está com defeito",
      blocks: [
        {
          type: "p",
          text: `Às vezes a leitura de currículos está quebrada ou desativada no portal de uma empresa. A University of Nevada, por exemplo, publicou um aviso de que a leitura de currículos do portal de vagas não preenchia nada e pediu aos candidatos que digitassem os dados à mão ([aviso](${NEVADA_NOTICE})). Se um arquivo limpo, de uma coluna, não preenche absolutamente nada, pule o preenchimento automático e use **Apply Manually** (candidatar-se manualmente) se o portal oferecer.`,
        },
      ],
    },
    {
      id: "keep-a-list",
      title: "Cada empresa é uma conta nova no Workday",
      blocks: [
        {
          type: "p",
          text: `Cada empresa tem o próprio portal do Workday, então normalmente você cria uma conta e envia o currículo de novo em cada uma. O Workday anunciou um [Candidate Profile](${WORKDAY_CANDIDATE_PROFILE}) reutilizável que vai preencher os campos padrão com os seus dados salvos, previsto para o começo de 2027. Até lá, mantenha uma lista de onde você se candidatou e com qual e-mail entrou em cada uma. O [modelo gratuito de controle de candidaturas no Google Sheets](${blogPath("job-application-tracker-google-sheets")}) tem uma coluna para o sistema de recrutamento, e [o que cada status do Workday significa](${blogPath("workday-application-status")}) explica o que você vai ver depois de se candidatar.`,
        },
        {
          type: "p",
          text: `Mais sobre o que a documentação do Workday diz a respeito dos currículos no [guia do Workday](${atsPath("workday")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Por que o Workday não preenche as minhas habilidades?",
      answer:
        "Segundo o próprio guia de administração do Workday, o leitor de currículos não preenche os campos Skills nem Languages. Digite você mesmo, do jeito que o anúncio escreve.",
    },
    {
      question: "Por que o Workday junta ou divide os meus empregos?",
      answer:
        "O leitor deduz onde cada emprego começa a partir do layout, dos cargos e das datas. Colunas, tabelas e formatos de data misturados o confundem. Um arquivo de uma coluna com uma linha clara de cargo, empresa e datas para cada emprego costuma resolver.",
    },
    {
      question: "Envio ao Workday um PDF ou um Word?",
      answer:
        "Os dois funcionam se o texto for real. Confira se você consegue selecionar o texto do seu PDF; se não conseguir, envie um DOCX. Se o anúncio pedir um formato específico, use esse.",
    },
    {
      question: "Posso pular o preenchimento automático de currículo do Workday?",
      answer:
        "Normalmente sim. Muitos portais do Workday oferecem a opção Apply Manually, e mesmo assim você pode anexar o seu currículo. Leva mais tempo, mas você controla cada campo.",
    },
    {
      question: "Um preenchimento automático ruim prejudica a minha candidatura?",
      answer:
        "Pode prejudicar, se você deixar erros, porque os recrutadores costumam ler o formulário preenchido. Confira cada página antes de clicar em Next e corrija o que tiver saído errado.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "can-ats-read-pdf",
    "workday-application-status",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
