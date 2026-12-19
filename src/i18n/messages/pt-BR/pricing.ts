import type { Messages } from "..";
import type { Translation } from "../../types";

// The pricing page, plan cards and shared price words, in Brazilian Portuguese; plan names stay as they are.
export default {
  prices: {
    cancelAnytime: "Cancele quando quiser.",
    perInterval: { "2week": "a cada 2 semanas", month: "por mês", "3month": "a cada 3 meses" },
    priceLabel: { "2week": "{price}/2 semanas", month: "{price}/mês", "3month": "{price}/3 meses" },
    trialOffer: "{plan} por {days} dias",
    trialHeadline: "Experimente o {offer}",
    trialSentence:
      "{price} por {days} dias, depois {planPrice} {perInterval}. Cancele quando quiser antes do fim do teste.",
    monthly: "{price} por mês. Cancele quando quiser.",
    twoWeeks: "{price} a cada 2 semanas. Cancele quando quiser.",
    threeMonths:
      "{price} a cada 3 meses, cerca de {perMonth} por mês. {saved} a menos do que pagar mensalmente.",
    threeMonthsFlat: "{price} a cada 3 meses. Cancele quando quiser.",
    perPeriod: { month: "por mês", trial: "durante o teste" },
  },
  features: {
    fix: "ajustes de linha",
    tailor: "versões personalizadas",
    letter: "cartas de apresentação e respostas",
    import: "leituras por IA de um currículo enviado",
    draft: "rascunhos do Criar com o Otto",
  },
  credit: {
    buys: "{usd} = {list}",
    item: "{count} {label}",
    labels: {
      tailor: "versões personalizadas",
      letter: "cartas",
      fix: "ajustes de linha",
      import: "leituras de currículo por IA",
      draft: "rascunhos do Criar com o Otto",
    },
    each: {
      tailor: "{price} por versão personalizada",
      letter: "{price} por carta",
      fix: "{price} por ajuste de linha",
      import: "{price} por leitura de currículo por IA",
      draft: "{price} por rascunho do Criar com o Otto",
    },
    cents: "{cents} centavos",
  },
  plans: {
    period: {
      month: { short: "/mês", spoken: "por mês" },
    },
    free: "grátis",
  },
  copy: {
    free: {
      summary: "Suas vagas mais compatíveis, e um currículo para revisar e corrigir.",
      note: "Sem cartão",
      outcomes: {
        upload: "Envie um currículo e veja o que o software de recrutamento lê",
        download: "Baixe um PDF limpo em {formats}",
        matches: "As suas {count} vagas mais compatíveis, buscadas todo dia",
        extension: "Sua compatibilidade em qualquer vaga, com o Otto para Chrome",
        tailor: {
          one: "O Otto ajusta linhas e personaliza seu currículo para {count} vaga por mês",
          other: "O Otto ajusta linhas e personaliza seu currículo para {count} vagas por mês",
        },
        track: "Acompanhe todas as suas candidaturas, com lembretes de retorno",
      },
    },
    pro: {
      summary: "Todas as vagas compatíveis, e formulários preenchidos para você.",
      lead: "Tudo do Free, e mais:",
      note: "Cancele quando quiser na sua conta",
      ai: {
        tailor: "O Otto personaliza seu currículo para cada vaga e escreve cartas de apresentação",
      },
      tools: {
        apply:
          "O Preencher com o Otto preenche formulários de candidatura, e o Escrever com o Otto escreve as respostas",
        links: "O link de candidatura de cada vaga",
        formats: "Todos os {formats} formatos, até {resumes} currículos e downloads em Word",
        jobs: "Todas as vagas compatíveis entre {open} abertas, com filtros e vagas salvas",
        jobsNoCount: "Vagas abertas compatíveis com seu currículo, com filtros e vagas salvas",
      },
    },
    resumes: { one: "{count} currículo", other: "{count} currículos" },
    trackedApplications: {
      one: "{count} candidatura acompanhada",
      other: "{count} candidaturas acompanhadas",
    },
    limit: "{count} {label} {period}",
    quota: {
      free: "{resumes} · {fix} {fixLabel} · {tailor} {tailorLabel} {period} com o Otto",
      paid: "{items} {period}",
      item: "{count} {label}",
      letters: "cartas e mensagens",
    },
  },
  faq: {
    trial: {
      question: "Como funciona o teste do Pro?",
      answer:
        "Contas novas podem testar o Pro por {days} dias, uma vez por pessoa. Você adiciona um cartão no checkout e paga {price} (mais impostos, se houver) quando o teste começa. Quando ele termina, o Pro começa, por {priceLabel}. Cancele quando quiser antes do fim do teste e você não paga mais nada.",
    },
    free: {
      question: "O que continua grátis?",
      answer:
        "Suas {matches} vagas mais compatíveis, sua compatibilidade nas vagas com o Otto para Chrome, enviar arquivos com o leitor básico, a visão do recrutador, editar e corrigir à mão, {fix} ajustes de linha e {tailor} versões personalizadas por mês com o Otto, {resumes}, os formatos Classic e Compact, downloads em PDF e até {applications} com lembretes de retorno. Sem cartão, sem limite de tempo. A lista completa de vagas compatíveis com filtros, o Preencher com o Otto e o Escrever com o Otto, mais ajustes de linha e versões personalizadas, o resto da ajuda de IA do Otto, os outros formatos, até {proResumes} currículos, downloads em Word e a verificação de direito de trabalho vêm com o Pro. Se um plano pago terminar, tudo o que você criou continua lá: você ainda pode abrir, editar e baixar.",
    },
    payments: {
      question: "Quem cuida dos pagamentos?",
      answer:
        "A {merchant}, nossa revendedora oficial (merchant of record). Ela processa seu pagamento na própria página de checkout, envia seus recibos e cuida do imposto sobre vendas ou do IVA, e a fatura do seu cartão mostra a cobrança no nome dela, começando com {prefix}. Nunca vemos o número completo do seu cartão.",
    },
    tax: {
      question: "Vou pagar imposto a mais?",
      answer:
        "Dependendo de onde você mora, imposto sobre vendas ou IVA pode ser adicionado no checkout. Os preços são em dólares americanos, e seu banco pode convertê-los para a sua moeda.",
    },
    cancel: {
      question: "Como eu cancelo?",
      answer:
        "Na página da sua conta, quando quiser. Você continua com seu plano até o fim do período que pagou, e não será cobrado de novo.",
    },
    refund: {
      question: "Posso pedir reembolso?",
      answer:
        "Os pedidos de reembolso são tratados pela {merchant}, nossa revendedora oficial, conforme os <link>termos para compradores</link> dela. Você também pode cancelar quando quiser na página da sua conta e não será cobrado de novo. Veja nossa <link>política de reembolso</link>.",
    },
    limits: {
      question: "Quais são os limites?",
      free: "O Free tem {fix} {fixLabel} (a ajuda com o resumo profissional conta como um) e {tailor} {tailorLabel} por mês, renovados no início de cada mês, e nenhuma outra ajuda de IA.",
      monthly:
        "Os limites do Pro são renovados quando seu plano renova (no plano de 3 meses, todo mês no dia em que ele começou): {list}.",
      monthlyItem: "{label}: {pro} no Pro",
      trial: "O teste de {days} dias do Pro tem uma cota própria para o teste inteiro: {list}.",
      trialItem: "{count} {label}",
      kept: "Currículos: {freeResumes} no Free, mais suas versões personalizadas; {proResumes} no Pro e no teste, contando as versões personalizadas. Candidaturas acompanhadas: {freeApplications} no Free, {proApplications} no Pro e no teste.",
      uploads:
        "Enviar arquivos sempre funciona: no Free, ou depois que as leituras por IA acabam, o leitor básico lê os arquivos.",
    },
    switch: {
      question: "Posso mudar a frequência de pagamento?",
      answer:
        "Não no meio de um período. Cancele pela página da sua conta e você continua com o Pro até o fim do período que pagou. Depois escolha 2 semanas, 1 mês ou 3 meses na página de preços. Tudo o que você criou continua lá.",
    },
    cancelled: {
      question: "O que acontece com meus currículos se eu cancelar?",
      answer:
        "Nada. Eles continuam sendo seus, e você pode continuar editando e baixando de graça.",
    },
    credit: {
      question: "E se acabar antes de o meu plano renovar?",
      answer:
        "No {pro}, você pode adicionar crédito de {min} a {maxUsd} por vez, em dólares inteiros, mais impostos, se houver. {buys}: {prices}. O crédito só é usado quando a cota do mês para aquele recurso acaba, ou quando o orçamento de IA acaba, pelos preços mostrados no momento do uso. Ele é pré-pago e não é reembolsável depois de usado, nunca expira enquanto sua conta existir, só funciona em um plano pago (não no Free nem no teste) e é removido se você excluir sua conta. Um saldo comporta até {balance}.",
    },
  },
} satisfies Translation<Messages["pricing"]>;
