import type { Messages } from "..";
import type { Translation } from "../../types";

// The job match page around the tool, in Brazilian Portuguese.
export default {
  meta: {
    title: "Verificador grátis de compatibilidade entre currículo e vaga",
    description:
      "Cole seu currículo e uma vaga, ou o link dela, para ver quais habilidades e ferramentas a vaga cita, quais seu currículo mostra e quais faltam. Grátis, sem login.",
  },
  toolName: "Verificação de compatibilidade do {brand}",
  eyebrow: "Grátis, sem login",
  title: "Seu currículo",
  titleEm: "combina com esta vaga?",
  intro:
    "Veja quais habilidades a vaga cita, onde seu currículo mostra cada uma e o que está faltando, com uma nota de 0 a 100 que mostra cada ponto.",
  faqTitle: "O que a verificação faz",
  faq: {
    looksFor: {
      question: "O que a verificação procura?",
      answer:
        "As habilidades, ferramentas, licenças e idiomas que a vaga cita, entre cerca de {known} que o Otto conhece, como Python, Figma, Salesforce, BLS ou espanhol fluente. Ele procura cada um no seu currículo e mostra a linha em que está.",
    },
    mustHaves: {
      question: "Como ela separa requisitos obrigatórios de diferenciais?",
      answer:
        "Pelos próprios títulos e palavras da vaga. Uma habilidade sob “Requirements” ou “What you'll need”, ou ao lado de “required” ou “must”, é obrigatória. Uma sob “Nice to have”, ou ao lado de “a plus” ou “preferred”, é um diferencial. Quando a vaga não diz, o Otto não chuta.",
    },
    score: {
      question: "Como a nota é calculada?",
      answer:
        "Com verificações que você pode ver. Habilidades obrigatórias encontradas valem 40 pontos, habilidades encontradas numa linha sobre o seu trabalho 15, as desejáveis 10, o cargo 10, anos e diploma 10, um arquivo que o software de recrutamento consegue ler 10, e o local ou modelo de trabalho 5. Uma parte só conta quando o Otto consegue avaliá-la: sem arquivo para verificar, ou com uma vaga que não cita lugar, essa parte fica de fora e o resto é levado a 100. Abaixo da nota, cada mudança que a aumentaria mostra os pontos que soma.",
    },
    meaning: {
      question: "O que ela não verifica?",
      answer:
        "O significado. Ela compara as palavras da vaga, então “liderei uma equipe de cinco pessoas” não conta como “liderança”. Ela lê anos e diplomas só quando a vaga pede com clareza, como “5+ anos” ou “bacharelado”, e não consegue avaliar a qualidade do seu trabalho. Recrutadores de verdade leem tudo isso.",
    },
    listed: {
      question: "O que significa “Listada, não demonstrada”?",
      answer:
        "A habilidade está numa lista, como sua seção de habilidades ou seu título profissional, mas nenhuma linha sobre o seu trabalho diz onde você a usou. Recrutadores procuram isso, então “Reconstruí o serviço de cobrança em Go” diz mais do que “Go” numa lista.",
    },
    stored: {
      question: "Meu currículo fica armazenado?",
      answer:
        "Não. O texto colado é verificado no seu navegador e nunca sai dele. Um arquivo enviado vai para o nosso servidor para que o texto seja lido, do jeito que o software de recrutamento lê, e depois é descartado. Um link de vaga também vai para o nosso servidor, que abre a vaga e devolve o texto dela. Você não precisa de conta.",
    },
    tailoring: {
      question: "Qual é a diferença disso para a personalização?",
      answer:
        "Esta verificação mostra o que já está lá. A personalização vai além: o Otto lê a vaga pelo significado, coloca suas melhores linhas para a vaga primeiro, escreve um resumo para ela e ajuda você a adicionar linhas para o que falta, a partir de fatos que você der, numa cópia personalizada. Veja <link>o que cada plano inclui</link>.",
    },
  },
  closing: {
    otto: "Otto, a lontra, lendo um currículo",
    title: "Veja sua compatibilidade em qualquer vaga.",
    cta: "Adicionar o Otto ao Chrome",
    note: "A extensão mostra sua compatibilidade em qualquer vaga e preenche a candidatura.",
  },
} satisfies Translation<Messages["jobMatch"]>;
