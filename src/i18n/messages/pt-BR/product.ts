import type { Messages } from "..";
import type { Translation } from "../../types";

// Product and tool pages, in Brazilian Portuguese.
export default {
  common: {
    breadcrumb: "Trilha de navegação",
    home: "Início",
    howItWorks: "Como funciona",
    questions: "Perguntas",
    keepReading: "Continue lendo",
    seePlan: "Veja o que o {pro} inclui",
    trialFor: "{headline} pagando {price}.",
    checkButtons: { match: "Comparar meu currículo com uma vaga", check: "Revisar meu currículo" },
  },
  related: {
    examples: {
      title: "Exemplos de currículo",
      text: "{count} exemplos completos por cargo, cada um com linhas mais fortes, habilidades e erros comuns.",
    },
    templates: {
      title: "Modelos de currículo",
      text: "{count} formatos, cada um com uma coluna de texto real. {free} são grátis.",
    },
    jobMatch: {
      title: "Verificação de compatibilidade",
      text: "Cole seu currículo e uma vaga para ver quais das habilidades dela você mostra. Grátis, sem login.",
    },
    ats: {
      title: "Guias de ATS",
      text: "Notas com fontes sobre {count} sistemas de recrutamento: como eles leem arquivos, fazem a triagem de candidatos e os ranqueiam com IA.",
    },
    compare: {
      title: "Compare o Otto Sensei",
      text: "Como o Otto se diferencia de {names}, com base nas páginas de cada produto.",
    },
    tracker: {
      title: "Controle de candidaturas",
      text: "Suas candidaturas em um só quadro, com o currículo que você enviou, lembretes de retorno e datas de entrevista.",
    },
  },
  builder: {
    meta: {
      title: "Criador de currículo grátis com IA e verificação de ATS",
      description:
        "Crie seu currículo de graça: comece do zero ou de um arquivo, veja o texto que o software de recrutamento lê, ajuste linhas fracas com a ajuda da IA do Otto e baixe um PDF limpo.",
    },
    crumb: "Criador de currículo",
    eyebrow: "Criador de currículo grátis",
    title: "Um criador de currículo",
    titleEm: "que mostra o que o software lê.",
    intro:
      "Comece de um arquivo, de uma página em branco ou de um exemplo. O Otto verifica cada linha, mostra o texto que o software de recrutamento extrai do seu arquivo, e o PDF é grátis para baixar.",
    action: "Criar meu currículo",
    seeExamples: "Ver exemplos de currículo",
    stepsTitle: "Como o Otto cria e revisa um currículo",
    stepsIntro:
      "Cinco passos no estúdio. Pare depois de qualquer um; seu currículo vai sendo salvo no seu navegador.",
    steps: {
      start: {
        title: "Comece com o que você tem",
        text: "Envie um arquivo PDF ou Word, importe a exportação de dados do LinkedIn ou um arquivo JSON Resume, comece de uma página em branco ou abra um dos <link>exemplos de currículo</link>. Com o {pro}, o Criar com o Otto escreve um primeiro rascunho a partir de algumas respostas sobre seus empregos.",
      },
      read: {
        title: "Veja o que o software de recrutamento lê",
        text: "A visão do recrutador mostra o texto que um sistema de recrutamento extrai do seu arquivo, na ordem, com verificações simples de dados de contato, títulos, colunas, tabelas, ícones, datas e tamanho. Cada problema vem com o motivo.",
      },
      fix: {
        title: "Ajuste linhas fracas com o Otto",
        text: "A verificação de linhas do Otto marca linhas que parecem lista de tarefas, não têm resultado ou se apoiam em frases feitas. Peça para ele ajustar uma, e ele primeiro pergunta o fato que falta e depois escreve a linha a partir da sua resposta. Você mantém, edita ou descarta cada sugestão. O {free} inclui {fixes} ajustes de linha por mês.",
      },
      match: {
        title: "Compare com uma vaga",
        text: "Cole uma vaga ou o link dela para ver quais habilidades ela cita, quais seu currículo mostra e quais faltam. A <link>verificação de compatibilidade</link> funciona sem login. Entre e o Otto personaliza uma cópia do seu currículo para a vaga.",
      },
      download: {
        title: "Baixe um PDF limpo",
        text: "Escolha um formato e papel Carta ou A4, depois baixe. Todos os formatos têm uma coluna de texto real, testada lendo o PDF de volta. {freeFormats} são grátis, sem limite de downloads; os outros {proFormats} formatos e os downloads em Word vêm com o {pro}.",
      },
    },
    plans: {
      title: "O que é grátis, e o que o {pro} adiciona",
      intro:
        "Preços em dólares americanos. Podem incidir impostos. O {max} custa {price} por mês, para mais ajuda do Otto a cada mês.",
      freeCta: "Criar meu currículo",
      freeNote: "Sem cartão",
      paidCta: "Ver o {pro} e o {max}",
      cancelAnytime: "Cancele quando quiser",
    },
    audiencesTitle: "Para quem é",
    audiences: {
      newGrads: {
        title: "Recém-formados e estudantes",
        text: "Coloque a Formação primeiro, escreva projetos como se fossem empregos e limite tudo a uma página. O <link>exemplo para recém-formados</link> mostra o formato para um B.Tech ou qualquer outra graduação, e revisar e baixar PDFs não custa nada.",
      },
      changing: {
        title: "Mudando de emprego",
        text: "Envie o currículo que você tem. A visão do recrutador mostra o que corrigir primeiro, e a verificação de compatibilidade mostra quais habilidades a próxima vaga pede que seu currículo ainda não mostra.",
      },
      abroad: {
        title: "Vagas no exterior",
        text: "Escolha papel Carta para os EUA e o Canadá, e A4 para a maioria dos outros lugares. Deixe de fora foto, data de nascimento e estado civil, e escreva valores na moeda do empregador.",
      },
      many: {
        title: "Candidaturas a muitas vagas",
        text: "O {pro} guarda uma cópia personalizada para cada vaga, escreve cartas de apresentação e respostas a perguntas de candidatura, e acompanha até {tracked} candidaturas com lembretes de retorno.",
      },
    },
    indiaTitle: "Currículos para vagas na Índia",
    indiaIntro:
      "CTC, aviso prévio, Naukri e os hábitos de biodata dos modelos antigos: onde cada um entra e o que deixar de fora.",
    india: {
      ctc: {
        title: "Deixe o CTC fora do currículo",
        text: "Recrutadores pedem o CTC atual e o esperado no formulário de candidatura, no seu perfil do Naukri ou na primeira ligação. Deixe isso fora da página, para que um só currículo sirva para todas as candidaturas. Com o {pro}, quando o Otto redige uma resposta a uma pergunta sobre salário, ele deixa um espaço em branco para você preencher.",
      },
      notice: {
        title: "Informe seu aviso prévio onde ele for pedido",
        text: "Coloque no formulário de candidatura ou na sua mensagem de apresentação, não abaixo do seu nome. O Otto nunca chuta esse dado: com o {pro}, uma resposta redigida que precise do seu aviso prévio ganha um espaço em branco entre colchetes para você preencher.",
      },
      naukri: {
        title: "Conte a mesma história no Naukri",
        text: "Envie o PDF que você baixar aqui para o seu perfil do Naukri e use no perfil o mesmo cargo e as mesmas principais habilidades do currículo. Assim, um recrutador que encontrar você lá vê a mesma história duas vezes.",
      },
      biodata: {
        title: "Deixe de lado os dados de biodata antigos",
        text: "Foto, data de nascimento, estado civil, nome do pai e uma declaração assinada vêm de modelos antigos. A maioria dos empregadores não pede isso, e os formatos do Otto não têm lugar para foto.",
      },
      marks: {
        title: "Mostre suas notas enquanto elas importam",
        text: "Para recém-formados, o CGPA e as notas do Class XII ainda contam, porque muitas vagas de campus e de trainee definem uma nota mínima. Depois de alguns anos de trabalho, o curso e a faculdade bastam.",
      },
    },
    examplesTitle: "Comece de um exemplo",
    examplesIntro:
      "Cada um é um currículo completo que você pode abrir no estúdio e adaptar para você. <link>Veja todos os {count} exemplos</link>.",
    faq: {
      free: {
        question: "Este criador de currículo é grátis mesmo?",
        answer:
          "Sim. Criar, revisar e baixar um currículo em PDF é grátis, em {freeFormats}, sem limite de downloads e sem cartão. O {free} também inclui {fixes} ajustes de linha e {tailors} versões personalizadas por mês do Otto. O {pro} custa {price} por mês, com mais personalização, cartas de apresentação, todos os formatos e downloads em Word.",
      },
      ai: {
        question: "É um criador de currículo com IA?",
        answer:
          "Sim, com limites de propósito. A IA do Otto ajusta linhas, personaliza currículos e escreve cartas de apresentação, mas só a partir dos fatos que você dá: ele pede números em vez de inventá-los, e você aprova cada mudança. A visão do recrutador e a verificação de linhas são regras simples, não IA.",
      },
      ats: {
        question: "Meu currículo vai passar por um ATS?",
        answer:
          "Ninguém pode prometer isso, porque cada empregador configura seu sistema de recrutamento de um jeito. O Otto mostra o texto que um sistema extrai do seu arquivo e aponta o que costuma dar errado, como colunas, tabelas, ícones e caixas de texto. Os <link>guias de ATS</link> mostram o que se sabe sobre o funcionamento dos sistemas mais comuns.",
      },
      newGrads: {
        question: "Serve para recém-formados?",
        answer:
          "Sim. Comece do exemplo para recém-formados ou de uma página em branco, coloque a Formação primeiro e limite tudo a uma página. {freeFormats} são grátis e combinam com um primeiro currículo.",
      },
      ctc: {
        question: "Devo colocar meu CTC e meu aviso prévio no currículo?",
        answer:
          "Não. Informe esses dados quando um formulário de candidatura, um recrutador ou seu perfil do Naukri pedir. Um currículo sem eles serve para todas as candidaturas, e esses números mudam com mais frequência do que o seu trabalho.",
      },
      signUp: {
        question: "Preciso me cadastrar?",
        answer:
          "Não para criar, revisar ou baixar: seu currículo fica salvo no seu navegador. Uma conta grátis faz o backup dele e ativa os {fixes} ajustes de linha por mês do Otto. Entre com o Google ou com um código enviado por e-mail, sem senha.",
      },
      paper: {
        question: "Carta ou A4?",
        answer:
          "Os dois estão disponíveis. Escolha Carta para vagas nos EUA e no Canadá, e A4 para Índia, Reino Unido, Europa e a maioria dos outros lugares. Suas palavras continuam as mesmas em qualquer um.",
      },
      word: {
        question: "Posso baixar meu currículo em Word?",
        answer:
          "Os downloads em Word (.docx) vêm com o {pro}. No {free}, os downloads são em PDF, quantos você quiser. <link>Ver preços</link>.",
      },
    },
    closing: {
      otto: "Otto, a lontra, lendo um currículo",
      title: "Crie, revise e baixe.",
      cta: "Criar meu currículo",
      note: "Grátis, e sem precisar de conta.",
    },
  },
  tracker: {
    meta: {
      title: "Controle de candidaturas com atualizações por e-mail",
      description:
        "Acompanhe cada candidatura em um só quadro, com o currículo que você enviou, lembretes de retorno e datas de entrevista. No {pro}, ele se atualiza com seus e-mails de vagas.",
    },
    crumb: "Controle de candidaturas",
    eyebrow: "Controle de candidaturas",
    title: "Um controle de candidaturas",
    titleEm: "que acompanha sua caixa de entrada.",
    action: "Acompanhar minhas candidaturas",
    planNote:
      "O {free} acompanha até {freeApplications}, o {pro} adiciona atualizações pelos seus e-mails de vagas, e o {max} acompanha até {maxApplications}.",
    applications: { one: "{count} candidatura", other: "{count} candidaturas" },
    check: {
      title: "Envie um currículo fácil de ler",
      text: "Antes de registrar a próxima candidatura, veja quais habilidades da vaga seu currículo mostra e o que o software de recrutamento lê do seu arquivo. As duas verificações são grátis.",
    },
    closing: {
      title: "Todas as candidaturas, em um só quadro.",
      art: "Otto, a lontra, lendo uma candidatura",
    },
    intro:
      "Registre cada vaga a que você se candidata em um só quadro, com o currículo que você enviou, um lembrete de retorno e a data da entrevista. No {pro}, seus e-mails de vagas movem cada card para você.",
    featuresTitle: "O que o controle guarda para você",
    features: {
      board: {
        title: "Um quadro, de A candidatar a Oferta",
        text: "As vagas que você salva esperam em A candidatar. Arraste cada card para Enviadas, Em entrevista e Oferta conforme tiver retorno, e para Encerradas quando o processo terminar.",
      },
      resume: {
        title: "O currículo que você enviou",
        text: "Cada candidatura guarda o currículo ou a cópia personalizada que você enviou, para você saber o que eles leram. Depois de enviar alguns, veja qual versão traz mais entrevistas.",
      },
      reminders: {
        title: "Lembretes de retorno",
        text: "O Otto lembra você de cobrar um retorno {followUp} dias depois da candidatura, ou depois dos dias que você escolher. Adie um lembrete por {snooze} dias ou dispense. Depois de uma entrevista, ele cria um para {afterInterview} dias úteis depois.",
      },
      interviews: {
        title: "Datas de entrevista",
        text: "Adicione o dia e a hora da entrevista, e o Otto te lembra no sino na manhã do dia.",
      },
      emails: {
        title: "Atualizações pelos seus e-mails de vagas ({pro})",
        text: "Ganhe seu próprio endereço do Otto e adicione um filtro do Gmail que encaminha os e-mails de vagas para ele. Um e-mail de “obrigado pela candidatura” adiciona a vaga a Enviadas, e um convite para entrevista a move para Em entrevista com a data.",
      },
      rules: {
        title: "Lido por regras, guardando pouco",
        text: "O Otto lê cada e-mail encaminhado com regras fixas, não com IA. Ele guarda o domínio do remetente, o assunto e o que encontrou, e descarta o resto. E-mails que ele não consegue verificar esperam você conferir.",
      },
    },
    steps: {
      add: {
        title: "Adicione uma candidatura",
        text: "Digite a empresa, o cargo e o link, ou marque uma vaga salva como candidatura enviada. Escolha o currículo que você enviou.",
      },
      move: {
        title: "Mova adiante",
        text: "Arraste o card conforme tiver retorno e adicione a data da entrevista e anotações. No {pro}, seus e-mails de vagas fazem isso por você.",
      },
      followUp: {
        title: "Cobre retorno na hora certa",
        text: "Quando um lembrete vencer, cobre o retorno, adie o lembrete ou marque a vaga como sem resposta. No {pro}, o Otto escreve a mensagem de acompanhamento a partir do seu currículo e da vaga.",
      },
    },
    faq: {
      free: {
        question: "O controle de candidaturas é grátis?",
        answer:
          "Sim. O {free} acompanha até {freeApplications} com lembretes de retorno. O {pro} adiciona atualizações pelos seus e-mails de vagas, e o {max} acompanha até {maxApplications}. O {pro} custa {price} por mês.",
      },
      email: {
        question: "Como ele se atualiza pelo meu e-mail?",
        answer:
          "No {pro}, você escolhe um nome para o seu próprio endereço do Otto, adiciona esse endereço nas configurações de encaminhamento do Gmail, confirma que o Gmail é seu e depois adiciona um filtro para e-mails de vagas. Leva alguns minutos e termina com um e-mail de teste. Depois disso, cada e-mail de vaga move o card correspondente, ou espera você conferir.",
      },
      privacy: {
        question: "O Otto lê todos os meus e-mails?",
        answer:
          "Não. Só os e-mails que o seu filtro do Gmail encaminha chegam ao Otto. Ele lê cada um com regras fixas, não com IA, guarda o domínio do remetente, o assunto e o que encontrou no e-mail, como a empresa, o cargo e a data da entrevista, e descarta o resto. Esses registros são excluídos depois de seis meses. A <link>política de privacidade</link> tem os detalhes.",
      },
      wrong: {
        question: "E se o Otto ler um e-mail errado?",
        answer:
          "Desfaça qualquer mudança na lista de e-mails que o Otto leu. Quando ele não consegue verificar quem enviou um e-mail, nada se move até você conferir.",
      },
      versions: {
        question: "Posso ver qual currículo consegue entrevistas?",
        answer:
          "Sim. Cada candidatura guarda o currículo que você enviou, então o quadro conta as entrevistas e ofertas que cada versão conseguiu. Quando duas versões tiverem {minForRate} ou mais candidaturas cada, o Otto compara as taxas de entrevista delas.",
      },
    },
  },
} satisfies Translation<Messages["product"]>;
