import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS } from "../../../paths";

const article: BlogArticle = {
  slug: "tell-me-about-yourself",
  title: "Como responder “Fale sobre você” (com modelo)",
  crumb: "Fale sobre você",
  description:
    "Como responder “Fale sobre você” na entrevista de emprego: modelo de presente, passado e futuro, com exemplos para primeiro emprego e mudança de carreira.",
  topic: "Entrevistas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Costuma ser a primeira pergunta da entrevista de emprego, e a mais fácil de virar um monólogo. Uma boa resposta é curta: quem você é hoje no trabalho, como chegou até aqui e por que quer esta vaga.",
  top: {
    kind: "template",
    title: "O modelo de presente, passado e futuro",
    intro:
      "Preencha os colchetes com os seus próprios dados e depois fale em voz alta. Mire em mais ou menos um minuto.",
    parts: [
      {
        label: "Presente",
        hint: "Onde você está agora",
        text: "Sou [seu cargo ou área] na [empresa ou tipo de equipe], onde [a principal coisa que você faz]. Recentemente, [um resultado ou projeto, com um número real se você tiver].",
      },
      {
        label: "Passado",
        hint: "Como você chegou aqui",
        text: "Antes disso, [emprego anterior, formação ou trajetória], onde [a habilidade ou experiência que esta vaga mais pede]. Foi lá que aprendi [o que isso ensinou e que importa aqui].",
      },
      {
        label: "Futuro",
        hint: "Por que esta vaga",
        text: "Agora estou buscando [o tipo de vaga que você quer] porque [seu motivo real]. Esta vaga me chamou a atenção porque [algo específico do anúncio ou da empresa], e eu traria [o ponto forte que combina com ela].",
      },
    ],
  },
  sections: [
    {
      id: "what-they-want",
      title: "O que o entrevistador quer ouvir",
      blocks: [
        {
          type: "p",
          text: "A pergunta parece bem aberta, mas ninguém está pedindo a história da sua vida. Quem entrevista costuma prestar atenção em três coisas:",
        },
        {
          type: "ul",
          items: [
            "**Um resumo rápido da sua trajetória**, para saber sobre qual parte da sua experiência perguntar em seguida.",
            "**Como você se comunica**: se consegue se explicar com clareza e em pouco tempo, sem anotações.",
            "**Por que você está ali**: o que busca agora e se isso combina com esta vaga.",
          ],
        },
        {
          type: "p",
          text: "A mesma pergunta aparece com outras palavras: “Me conte sobre a sua trajetória”, “Fale um pouco de você”, “Me apresente o seu currículo” ou simplesmente “Se apresente”. O modelo serve para todas.",
        },
      ],
    },
    {
      id: "how-to-fill-it-in",
      title: "Como preencher o modelo",
      blocks: [
        {
          type: "ol",
          items: [
            `**Comece pelo anúncio da vaga.** Escolha as duas ou três coisas que ele mais pede e confira se a sua resposta toca em pelo menos uma. A [análise de compatibilidade com a vaga](${SEO_PATHS.jobMatch}), gratuita, lista as habilidades que o anúncio cita e quais aparecem no seu currículo.`,
            "**Escolha uma prova.** Um projeto, um resultado ou um momento que mostre a habilidade de que eles mais precisam. Use um número real se você tiver. Se não tiver, descreva o alcance: quem usava o seu trabalho ou com quantas pessoas você trabalhava.",
            "**Escreva e depois corte.** Leia em voz alta com um cronômetro. Se passar bem de um minuto, encurte primeiro o passado; costuma ser a parte mais fácil de cortar.",
            "**Decore a estrutura, não as palavras.** Lembre das três partes e da sua prova, e fale com as suas próprias palavras a cada vez.",
            "**Termine nesta vaga.** Feche dizendo por que você quer esta vaga. Isso dá ao entrevistador uma próxima pergunta fácil.",
          ],
        },
        {
          type: "table",
          caption: "O que entra em cada parte",
          head: ["Parte", "O que dizer", "Tamanho"],
          rows: [
            [
              "Presente",
              "Seu cargo atual ou seus estudos, e um resultado recente",
              "Duas ou três frases",
            ],
            [
              "Passado",
              "A experiência que trouxe você até aqui e combina com a vaga",
              "Duas ou três frases",
            ],
            ["Futuro", "O que você busca agora e por que esta vaga", "Uma ou duas frases"],
          ],
        },
        {
          type: "p",
          text: "**É o seu primeiro emprego?** O seu presente pode ser a faculdade, o TCC, um estágio ou um trabalho de meio período. **Está mudando de carreira?** Use o passado para citar as habilidades que você leva junto e o futuro para explicar a mudança.",
        },
      ],
    },
    {
      id: "examples",
      title: "Exemplos de resposta",
      blocks: [
        {
          type: "note",
          text: "As pessoas e os detalhes destes exemplos são inventados. Aproveite a forma e o tom, e troque pelos seus próprios dados.",
        },
        {
          type: "example",
          title: "Recém-formada",
          context: "Candidata a uma vaga de analista de dados júnior",
          text: "Acabei de me formar em Economia, e o que eu mais gostei no curso foi trabalhar com dados. No meu TCC, limpei três anos de viagens do sistema de bicicletas compartilhadas da minha cidade com SQL e Python e montei um painel que mostrava quais estações ficavam sem bicicleta primeiro. Antes disso, fiz estágio na secretaria de admissões da minha universidade, onde automatizei no Excel um relatório semanal de matrículas que tomava quase uma manhã inteira de uma colega. Foi aí que percebi que gosto de transformar dados bagunçados em algo que as pessoas usam de verdade. Agora estou buscando uma vaga de analista júnior para fazer isso em tempo integral, e esta vaga me chamou a atenção porque a equipe de vocês prepara os relatórios que o time de operações usa todo dia.",
          why: "Começa com um projeto real em vez de adjetivos, cita as ferramentas que o anúncio pede e termina no que esta equipe faz.",
        },
        {
          type: "example",
          title: "Mudança de carreira",
          context: "Um professor migrando para customer success",
          text: "Dou aula de ciências no ensino médio há seis anos, e o que eu faço melhor é ajudar as pessoas a se sentirem à vontade com algo novo. No ano passado, liderei a mudança do meu departamento para uma nova plataforma de ensino: treinei 14 professores, escrevi os guias de uso e tirei as dúvidas deles durante todo o primeiro semestre. Antes de dar aula, trabalhei no varejo, então também conheço o lado do cliente. Estou indo para customer success porque acompanhar as pessoas no começo e perceber onde elas travam é o que eu mais gostei de fazer. Esta vaga me interessou porque é focada no onboarding de escolas, onde as duas partes da minha experiência são úteis.",
          why: "Diz a mudança logo no início e a sustenta com um exemplo da habilidade que a nova vaga mais pede. A frase sobre o varejo soma experiência com clientes numa linha só.",
        },
        {
          type: "example",
          title: "Profissional experiente",
          context: "Uma engenheira de backend sênior",
          text: "Sou engenheira de backend com oito anos de experiência; hoje trabalho numa empresa de pagamentos, onde lidero uma equipe de quatro pessoas responsável pela nossa API de checkout. O projeto de que mais me orgulho foi passar as novas tentativas de cobrança para uma fila, o que acabou com as cobranças duplicadas que víamos durante as quedas e deixou os plantões bem mais tranquilos. Antes, passei três anos numa agência criando APIs para clientes de setores muito diferentes, o que me ensinou a aprender rápido um domínio novo. Agora busco uma vaga sênior em que eu possa cuidar de um sistema de ponta a ponta e ser mentora de outros engenheiros. Tenho interesse nesta equipe porque vocês estão refazendo a plataforma de faturamento, algo muito próximo do que eu venho fazendo.",
          why: "Dá o escopo em uma linha, prova com um projeto e o resultado dele, e liga o trabalho anterior ao que esta equipe está construindo agora.",
        },
      ],
    },
    {
      id: "mistakes",
      title: "Erros comuns para evitar",
      blocks: [
        {
          type: "ul",
          items: [
            "**Ler o currículo de volta para eles.** Eles já leram. Escolha o que importa para esta vaga e conecte os pontos.",
            "**Começar lá do início.** Comece por onde você está agora e volte só até onde for útil.",
            "**Falar demais da vida pessoal.** Fale de trabalho. Um detalhe pessoal curto tudo bem, se tiver a ver com a vaga, mas evite família, saúde, religião e outros assuntos privados. No Brasil, às vezes perguntam sobre a sua situação pessoal: você pode responder em uma frase e voltar para o profissional.",
            "**Ficar no vago.** “Sou esforçado e gosto de trabalhar em equipe” diz pouco. Um exemplo concreto diz mais que uma lista de adjetivos.",
            "**Se estender demais.** Se passar de dois minutos, feche e deixe que perguntem. Eles vão aprofundar no que interessar.",
            "**Usar a mesma resposta para tudo.** Mantenha a estrutura, mas troque a prova e o “por que esta vaga” a cada entrevista.",
            "**Não dizer por que você quer esta vaga.** Sem a última parte, a resposta termina do nada. Com ela, o entrevistador sabe para onde seguir.",
          ],
        },
      ],
    },
    {
      id: "adjust-it",
      title: "Ajuste para quem está perguntando",
      blocks: [
        {
          type: "ul",
          items: [
            "**Primeira conversa com o recrutador:** seja mais breve e deixe claro que tipo de vaga você busca. O recrutador costuma checar o encaixe básico antes de você conhecer a equipe.",
            "**Gestor da vaga:** use mais do seu minuto com resultados e com como você trabalha com outras pessoas.",
            "**Entrevista técnica:** dê um pouco mais de detalhe sobre as ferramentas e os sistemas com que você trabalhou, porque é ali que provavelmente vão aprofundar.",
            "**Banca com várias pessoas:** fale para a sala toda e seja tão breve quanto seria com uma pessoa só.",
            "**Um intervalo no currículo ou uma demissão:** se surgir, diga em uma frase simples e siga em frente. Por exemplo: “Meu cargo foi extinto numa reestruturação em março, e desde então estou terminando um curso de gestão de projetos”.",
          ],
        },
      ],
    },
    {
      id: "practice",
      title: "Pratique em voz alta",
      blocks: [
        {
          type: "p",
          text: "Fale a sua resposta em voz alta algumas vezes antes da entrevista, para um amigo ou gravando no celular. Repare nos vícios de linguagem, na parte que se alonga e em se a sua última frase liga você claramente à vaga.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Antes de praticar, cole o anúncio da vaga e o seu currículo na análise de compatibilidade gratuita. Ela mostra quais habilidades o anúncio cita, para que a sua prova seja uma delas.",
        },
        {
          type: "p",
          text: `Ainda enviando candidaturas? Certifique-se de que o seu currículo conta a mesma história que a sua resposta, porque o entrevistador muitas vezes está com ele na frente. O [verificador de currículo](${SEO_PATHS.resumeChecker}) gratuito mostra o texto que o software de recrutamento extrai do seu arquivo, para você conferir se ele é lido do jeito que você espera.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Quanto tempo deve durar a minha resposta para “Fale sobre você”?",
      answer:
        "Um minuto é uma boa meta; tente não passar de dois. É o suficiente para cobrir presente, passado e futuro com um exemplo, e curto o bastante para que perguntem sobre o que interessar a eles.",
    },
    {
      question: "Devo falar da minha vida pessoal?",
      answer:
        "Em geral, não. Fale do seu trabalho e desta vaga. Um detalhe pessoal curto tudo bem, se tiver a ver com a vaga, como um hobby ligado ao produto, mas evite família, saúde, religião e outros assuntos privados.",
    },
    {
      question: "“Me apresente o seu currículo” é a mesma pergunta?",
      answer:
        "Quase. Use a mesma estrutura de presente, passado e futuro, e siga um pouco mais a ordem do seu currículo. Mesmo assim, escolha o que importa para esta vaga em vez de passar por cada linha.",
    },
    {
      question: "E se eu não tiver muita experiência profissional?",
      answer:
        "Comece pelo que você já fez: faculdade, projetos, estágios, trabalho voluntário ou empregos de meio período. Escolha um e diga o que você fez e qual foi o resultado. Depois diga o que você quer fazer nesta vaga e por que ela atrai você.",
    },
    {
      question: "Como explico uma mudança de carreira na resposta?",
      answer:
        "Diga a mudança em uma frase e ligue o seu trabalho anterior à nova vaga com uma ou duas habilidades que você leva junto, com um exemplo. Termine com por que você está fazendo a mudança agora e por que esta vaga combina.",
    },
    {
      question: "Devo decorar a resposta palavra por palavra?",
      answer:
        "Não. Decore as três partes e o seu exemplo principal, e pratique em voz alta até sair com naturalidade. Um roteiro decorado costuma soar ensaiado, e uma frase esquecida pode fazer você se perder.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "bulletChecker"],
  related: [],
};

export default article;
