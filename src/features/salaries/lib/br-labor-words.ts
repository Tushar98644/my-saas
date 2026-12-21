// Words for Brazil's five labour calculators (src/lean/pages/salary-br-labor.tsx): rescisão, férias, hora extra,
// FGTS and 13º salário, with the salary hub's, the free tools page's and llms.txt's links to them. Portuguese alone:
// the pages have no other language. {placeholders} are figures the page works out from src/features/salaries/lib/br-labor.ts;
// every rule names its law, checked on 2026-12-15 (the sources in src/features/salaries/lib/br-labor.ts).
import type { LaborKind } from "./br-labor-form";

// Each calculator's slug under /pt-br/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const BR_LABOR_SLUG: Record<LaborKind, string> = {
  rescisao: "calculadora-rescisao",
  ferias: "calculadora-ferias",
  "hora-extra": "calculadora-hora-extra",
  fgts: "calculadora-fgts",
  "decimo-terceiro": "calculadora-decimo-terceiro",
};

type Link = { text: string; href: string };
type Faq = { question: string; answer: string };

export type LaborWords = {
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  lead: string;
  form: {
    title: string;
    fields: Record<string, string>;
    options?: Record<string, Record<string, string>>;
    hint?: string;
  };
  rows: Record<string, string>;
  exampleTitle: string;
  exampleSteps: readonly string[];
  rulesTitle: string;
  rulesIntro?: string;
  rulesHead: readonly string[];
  // Each row's cells; the FGTS page builds its saque-aniversário table from the law's annex instead.
  rules: readonly (readonly string[])[];
  faq: readonly Faq[];
  sources: readonly Link[];
  // The link to this calculator from the hub, the free tools page and the other calculators, and its line there.
  link: string;
  linkText: string;
};

const SOURCES = {
  clt: {
    text: "Consolidação das Leis do Trabalho, Decreto-Lei nº 5.452/1943 (Planalto)",
    href: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm",
  },
  aviso: {
    text: "Lei nº 12.506/2011: aviso prévio proporcional (Planalto)",
    href: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12506.htm",
  },
  fgts: {
    text: "Lei nº 8.036/1990: FGTS, multa e saque-aniversário (Planalto)",
    href: "https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm",
  },
  aniversario: {
    text: "Lei nº 13.932/2019: saque-aniversário (Planalto)",
    href: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2019/lei/L13932.htm",
  },
  decimo: {
    text: "Lei nº 4.090/1962: gratificação de Natal (Planalto)",
    href: "https://www.planalto.gov.br/ccivil_03/leis/l4090.htm",
  },
  parcelas: {
    text: "Lei nº 4.749/1965: as duas parcelas do 13º (Planalto)",
    href: "https://www.planalto.gov.br/ccivil_03/leis/l4749.htm",
  },
  custeio: {
    text: "Lei nº 8.212/1991, art. 28: o que paga INSS (Planalto)",
    href: "https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm",
  },
  dsr: {
    text: "Lei nº 605/1949: repouso semanal remunerado (Planalto)",
    href: "https://www.planalto.gov.br/ccivil_03/leis/l0605.htm",
  },
  week: {
    text: "Emenda Constitucional nº 141/2026: jornada de 42 e 40 horas (Planalto)",
    href: "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc141.htm",
  },
  inss: {
    text: "Portaria Interministerial MPS/MF nº 13/2026: tabela do INSS 2026 (gov.br/previdencia)",
    href: "https://www.gov.br/previdencia/pt-br/noticias/2026/janeiro/beneficios-com-valor-acima-do-salario-minimo-sao-reajustados-em-3-9",
  },
  irrf: {
    text: "Tributação de 2026: tabelas do imposto de renda (Receita Federal)",
    href: "https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026",
  },
  reduction: {
    text: "Receita Federal: a redução do IR de 2026 vale também para o 13º salário",
    href: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2025/dezembro/receita-federal-orienta-fontes-pagadoras-e-contribuintes-a-calcular-a-reducao-do-imposto-de-renda-a-partir-de-1o-de-janeiro-de-2026",
  },
} satisfies Record<string, Link>;

export const BR_LABOR_COMMON = {
  updated:
    "Atualizado em 16/12/2026, com as tabelas de 2026 do INSS (Portaria Interministerial MPS/MF nº 13/2026) e do imposto de renda (Lei 15.270/2025).",
  result: "Resultado",
  empty: "Preencha o salário (e as datas) para ver o resultado.",
  rulesHead: ["Regra", "Como é"],
  faqTitle: "Perguntas frequentes",
  linksTitle: "Outras calculadoras CLT",
  hubLink: "Valor da hora pela CLT e salário por dia, semana e ano",
  netLink: "Calculadora de salário líquido 2026",
  weekLink: "Como calcular o valor da hora com a jornada de 42 horas",
  sourcesTitle: "Fontes",
  // The salary hub's heading over the five links.
  hubTitle: "Calculadoras de direitos trabalhistas",
} as const;

export const BR_LABOR_WORDS: Record<LaborKind, LaborWords> = {
  rescisao: {
    title: "Calculadora de rescisão 2026: CLT, aviso prévio e multa FGTS",
    description:
      "Calcule a rescisão CLT de 2026: saldo de salário, aviso prévio, 13º, férias, INSS, IR e multa do FGTS. {salary} com {years} anos de casa: {net} líquidos.",
    eyebrow: "Rescisão CLT",
    h1: "Calculadora de rescisão trabalhista 2026",
    lead: "Escolha o tipo de saída, as datas e o salário e veja cada verba da rescisão: saldo de salário, aviso prévio, 13º, férias com 1/3, os descontos de INSS e IR e a multa do FGTS.",
    form: {
      title: "Calcule a sua rescisão",
      fields: {
        b: "Salário bruto (R$)",
        a: "Data de admissão",
        e: "Último dia trabalhado",
        t: "Tipo de saída",
        v: "Aviso prévio",
        f: "Férias vencidas (períodos)",
        g: "Saldo do FGTS (R$)",
        d: "Dependentes",
      },
      options: {
        t: {
          s: "Dispensa sem justa causa",
          p: "Pedido de demissão",
          j: "Justa causa",
          a: "Acordo (art. 484-A)",
        },
        v: {
          i: "Indenizado (sem trabalhar)",
          t: "Trabalhado ou dispensado",
          n: "Não cumprido por mim (pedido de demissão)",
        },
      },
      hint: "Saldo do FGTS: opcional, veja no app FGTS; em branco, a calculadora estima. O aviso indenizado vale na dispensa sem justa causa e no acordo.",
    },
    rows: {
      saldo: "Saldo de salário",
      aviso: "Aviso prévio indenizado",
      thirteenth: "13º proporcional",
      ferias: "Férias vencidas e proporcionais",
      terco: "1/3 das férias",
      inss: "INSS",
      irrf: "Imposto de renda (IRRF)",
      discount: "Desconto do aviso não cumprido",
      net: "Total líquido da rescisão",
      fine: "Multa do FGTS (depositada na conta)",
      withdraw: "FGTS que você pode sacar",
    },
    exampleTitle: "Exemplo: {salary} por mês, de {start} a {end}, dispensa sem justa causa",
    exampleSteps: [
      "Tempo de casa: {years} anos completos, então o aviso prévio é de 30 + 3 × {years} = {noticeDays} dias (Lei 12.506/2011). Indenizado, ele conta como tempo de serviço e leva a saída para {projected} (CLT, art. 487, § 1º).",
      "Saldo de salário: {salary} ÷ 30 × {balanceDays} dias = {saldo}. Aviso prévio: {salary} ÷ 30 × {noticeDays} dias = {aviso}.",
      "13º proporcional: {m13} meses do ano com 15 dias ou mais de trabalho, até {projected}: {salary} ÷ 12 × {m13} = {thirteenth}.",
      "Férias proporcionais: {mf}/12 desde o último aniversário da admissão = {ferias}, mais 1/3 = {terco}.",
      "Descontos: INSS de {inssSaldo} sobre o saldo e de {inss13} sobre o 13º, em separado; IR de {irrf}. Aviso indenizado, férias e 1/3 não pagam INSS nem IR.",
      "Total líquido: {net}. A multa de 40% ({fine}) vai para a conta do FGTS, e você saca {withdraw} com o saldo estimado.",
    ],
    rulesTitle: "O que cada tipo de saída recebe",
    rulesHead: ["Verba", "Sem justa causa", "Pedido de demissão", "Justa causa", "Acordo"],
    rules: [
      ["Saldo de salário", "Sim", "Sim", "Sim", "Sim"],
      ["Aviso prévio indenizado", "30 a 90 dias", "Não; desconto se não cumprir", "Não", "Metade"],
      ["13º proporcional", "Sim", "Sim", "Não", "Sim"],
      ["Férias vencidas + 1/3", "Sim", "Sim", "Sim", "Sim"],
      ["Férias proporcionais + 1/3", "Sim", "Sim", "Não", "Sim"],
      ["Multa do FGTS", "40%", "Não", "Não", "20%"],
      ["Saque do FGTS", "Todo o saldo", "Não", "Não", "Até 80%"],
      ["Seguro-desemprego", "Sim, se cumprir os requisitos", "Não", "Não", "Não"],
    ],
    faq: [
      {
        question: "Qual o prazo para pagar a rescisão?",
        answer:
          "Dez dias a partir do fim do contrato, em qualquer tipo de saída (CLT, art. 477, § 6º). Se atrasar, a empresa paga ao empregado uma multa de um salário (art. 477, § 8º).",
      },
      {
        question: "Quais verbas da rescisão pagam INSS e imposto de renda?",
        answer:
          "O saldo de salário e o 13º pagam INSS e IR, o 13º calculado em separado. Aviso prévio indenizado, férias vencidas e proporcionais com 1/3 e a multa do FGTS não pagam nenhum dos dois (Lei 7.713/1988, art. 6º; Lei 8.212/1991, art. 28, § 9º; Súmula 386 do STJ).",
      },
      {
        question: "Como funciona o aviso prévio proporcional?",
        answer:
          "São 30 dias mais 3 por ano completo na empresa, até 90 dias (Lei 12.506/2011): com 2 anos, 36 dias; com 20 anos ou mais, 90. Os dias a mais valem só a favor do empregado: quem pede demissão dá 30 dias de aviso.",
      },
      {
        question: "O que muda no acordo entre empresa e empregado?",
        answer:
          "Pelo art. 484-A da CLT, o aviso prévio indenizado e a multa do FGTS caem pela metade (20%), as outras verbas são pagas inteiras e você saca até 80% do FGTS, sem seguro-desemprego. A calculadora projeta só os dias de aviso pagos.",
      },
      {
        question: "E se a 1ª parcela do 13º já foi paga?",
        answer:
          "Ela é descontada do 13º da rescisão. A calculadora mostra o 13º do ano inteiro até a saída: tire o que você já recebeu.",
      },
      {
        question: "Quem pede demissão saca o FGTS?",
        answer:
          "Não. O saldo fica na conta e rende até um saque permitido, como uma futura dispensa sem justa causa, a aposentadoria, a compra da casa própria ou 3 anos seguidos fora do FGTS (Lei 8.036/1990, art. 20).",
      },
      {
        question: "Tenho saque-aniversário. Recebo o FGTS na demissão?",
        answer:
          "Só a multa de 40%. O saldo continua na conta e sai uma parte por ano, no mês do seu aniversário (Lei 8.036/1990, art. 20-D).",
      },
    ],
    sources: [
      SOURCES.clt,
      SOURCES.aviso,
      SOURCES.fgts,
      SOURCES.decimo,
      SOURCES.custeio,
      SOURCES.inss,
      SOURCES.irrf,
    ],
    link: "Calculadora de rescisão 2026",
    linkText:
      "Saldo de salário, aviso prévio, 13º, férias, multa do FGTS e descontos em cada tipo de saída.",
  },
  ferias: {
    title: "Calculadora de férias 2026: 1/3, abono e descontos CLT",
    description:
      "Calcule as férias CLT de 2026 com o 1/3, a venda de 10 dias (abono), INSS e imposto de renda. Com salário de {salary}, 30 dias dão {net} líquidos.",
    eyebrow: "Férias CLT",
    h1: "Calculadora de férias 2026",
    lead: "Digite o salário e os dias de férias e veja o valor com o 1/3 constitucional, o abono de quem vende 10 dias e os descontos de INSS e imposto de renda, com as tabelas de 2026.",
    form: {
      title: "Calcule as suas férias",
      fields: {
        b: "Salário bruto (R$)",
        m: "Média de horas extras e adicionais (R$)",
        n: "Dias de férias",
        v: "Vender 10 dias (abono)",
        d: "Dependentes",
      },
      options: { v: { "0": "Não", "1": "Sim" } },
      hint: "Média: opcional. Horas extras, adicional noturno e comissões do período aquisitivo entram pela média (CLT, art. 142).",
    },
    rows: {
      ferias: "Férias",
      terco: "1/3 das férias",
      abono: "Abono pecuniário (10 dias)",
      abonoTerco: "1/3 do abono",
      inss: "INSS",
      irrf: "Imposto de renda (IRRF)",
      net: "Férias líquidas",
    },
    exampleTitle: "Exemplo: 30 dias de férias com salário de {salary}",
    exampleSteps: [
      "Férias: {salary} ÷ 30 × 30 dias = {ferias}, mais o 1/3 constitucional de {terco}: {taxed} brutos.",
      "INSS sobre {taxed}, pela tabela de 2026: {inss}.",
      "IR: {taxed} − desconto simplificado de {simplified} = {base}; a tabela dá {table}, que a redução da Lei 15.270/2025 zera porque as férias não passam de {exempt}.",
      "Férias líquidas: {taxed} − {inss} = {net}.",
      "Vendendo 10 dias: 20 dias de descanso ({ferias20} + 1/3) e o abono de {abono} + 1/3, que não paga INSS nem IR: {net20} líquidos.",
    ],
    rulesTitle: "Regras das férias CLT",
    rulesHead: BR_LABOR_COMMON.rulesHead,
    rules: [
      [
        "Dias",
        "30 com até 5 faltas sem justificativa; 24 com 6 a 14; 18 com 15 a 23; 12 com 24 a 32 (art. 130)",
      ],
      [
        "1/3 constitucional",
        "Um terço a mais sobre o valor das férias (Constituição, art. 7º, XVII)",
      ],
      [
        "Divisão",
        "Até 3 períodos, um de pelo menos 14 dias e os outros de 5 dias ou mais (art. 134, § 1º)",
      ],
      [
        "Abono pecuniário",
        "Vender 1/3 das férias (10 de 30 dias), pedido até 15 dias antes do fim do período aquisitivo (art. 143)",
      ],
      ["Pagamento", "Até 2 dias antes do início das férias (art. 145)"],
      [
        "Prazo",
        "Nos 12 meses depois do período aquisitivo; depois disso, em dobro (arts. 134 e 137)",
      ],
      [
        "Descontos",
        "INSS e IR sobre as férias e o 1/3; o abono e o seu 1/3 não pagam nenhum dos dois",
      ],
    ],
    faq: [
      {
        question: "Como calcular as férias?",
        answer:
          "Divida o salário, com a média de horas extras e adicionais, por 30, multiplique pelos dias de férias e some 1/3. Com {salary} e 30 dias: {ferias} + {terco} = {taxed} brutos.",
      },
      {
        question: "Vender 10 dias de férias vale a pena?",
        answer:
          "Em dinheiro, sim: o abono e o seu 1/3 não pagam INSS (Lei 8.212/1991, art. 28, § 9º, e) nem imposto de renda (Solução de Divergência Cosit nº 1/2009). Com {salary}, os 10 dias vendidos rendem {abonoTotal} sem descontos.",
      },
      {
        question: "O IR das férias é calculado junto com o salário?",
        answer:
          "Não: a empresa retém o IR das férias em separado do salário do mês, pela tabela mensal, com o desconto simplificado quando for melhor (IN RFB 1.500/2014, art. 29). A calculadora também aplica a redução de 2026 sobre as férias e o 1/3.",
      },
      {
        question: "O INSS das férias é sobre o mês inteiro?",
        answer:
          "O INSS incide sobre tudo o que o mês paga: se as férias dividem o mês com dias de trabalho, a folha soma os dois antes de aplicar a tabela. A calculadora conta só as férias e o 1/3.",
      },
      {
        question: "Quando as férias são pagas em dobro?",
        answer:
          "Quando a empresa as concede depois dos 12 meses seguintes ao período aquisitivo: o valor das férias e do 1/3 dobra (CLT, art. 137).",
      },
      {
        question: "Férias pagas na demissão têm desconto?",
        answer:
          "Não: férias vencidas e proporcionais pagas na rescisão são indenizadas e não pagam INSS nem IR. A calculadora de rescisão faz essa conta.",
      },
    ],
    sources: [SOURCES.clt, SOURCES.custeio, SOURCES.inss, SOURCES.irrf],
    link: "Calculadora de férias 2026",
    linkText: "Férias com 1/3, venda de 10 dias (abono), INSS e imposto de renda.",
  },
  "hora-extra": {
    title: "Calculadora de hora extra 2026: 50%, 100%, noturna e DSR",
    description:
      "Calcule a hora extra CLT de 2026 a 50% e 100%, adicional noturno e DSR, nos divisores 220, 210 (42 horas) e 200. 10 horas a 50% com {salary}: {at50}.",
    eyebrow: "Hora extra CLT",
    h1: "Calculadora de hora extra 2026",
    lead: "Digite o salário e as horas e veja o valor da hora, as horas extras a 50% e a 100%, o adicional noturno e o reflexo no descanso semanal remunerado (DSR), com o divisor da jornada de 42 horas.",
    form: {
      title: "Calcule as suas horas extras",
      fields: {
        b: "Salário bruto (R$)",
        q: "Jornada semanal (divisor)",
        h: "Horas extras a 50%",
        x: "Horas extras a 100% (domingos e feriados)",
        n: "Horas noturnas, das 22h às 5h (relógio)",
        u: "Dias úteis no mês",
        r: "Domingos e feriados no mês",
      },
      options: { q: { "220": "44 horas (220)", "210": "42 horas (210)", "200": "40 horas (200)" } },
      hint: "Dias úteis vão de segunda a sábado; use os do mês das horas extras. Convenções coletivas podem dar percentuais maiores.",
    },
    rows: {
      hour: "Valor da hora",
      at50: "Horas extras a 50%",
      at100: "Horas extras a 100%",
      night: "Adicional noturno (20%)",
      dsr: "DSR sobre as horas extras",
      total: "Total a receber a mais",
    },
    exampleTitle: "Exemplo: 10 horas extras a 50% com salário de {salary}",
    exampleSteps: [
      "Valor da hora: {salary} ÷ {divisor} = {hour}, na jornada legal de {hours} horas por semana.",
      "Hora extra a 50%: {hour} × 1,5 = {rate50}; 10 horas = {at50}.",
      "DSR: {at50} ÷ {workdays} dias úteis × {rest} domingos = {dsr} (Súmula 172 do TST).",
      "Total: {at50} + {dsr} = {total}, que entram no salário bruto do mês e pagam INSS e IR com ele.",
    ],
    rulesTitle: "Regras da hora extra",
    rulesHead: BR_LABOR_COMMON.rulesHead,
    rules: [
      ["Dia útil", "No mínimo 50% sobre a hora normal (Constituição, art. 7º, XVI; CLT, art. 59)"],
      ["Domingo ou feriado sem folga", "100%, em dobro (Lei 605/1949, art. 9º; Súmula 146 do TST)"],
      ["Limite", "Até 2 horas extras por dia (CLT, art. 59)"],
      [
        "Adicional noturno",
        "20% das 22h às 5h, na cidade; a hora noturna tem 52 min 30 s (CLT, art. 73)",
      ],
      [
        "DSR",
        "Horas extras habituais refletem no descanso: total ÷ dias úteis × domingos e feriados (Súmula 172 do TST)",
      ],
      [
        "Divisor",
        "220 na jornada de 44 horas, 210 na de 42 horas (desde 16/12/2026) e 200 na de 40 horas (a partir de 16/12/2027)",
      ],
      [
        "Banco de horas",
        "Compensação em até 6 meses por acordo individual escrito, ou 1 ano por acordo coletivo (CLT, art. 59, §§ 2º e 5º)",
      ],
    ],
    faq: [
      {
        question: "Como calcular a hora extra?",
        answer:
          "Divida o salário pelo divisor da jornada e multiplique por 1,5 (50%) ou por 2 (100%). Com {salary} e divisor {divisor}, a hora vale {hour} e a hora extra a 50%, {rate50}.",
      },
      {
        question: "Qual divisor usar com a jornada de 42 horas?",
        answer:
          "210: 42 horas ÷ 6 dias × 30 = 210 (Decreto 13.173/2026). O salário não muda, então a hora e a hora extra ficam mais caras. A jornada cai para 40 horas, divisor 200, em 16/12/2027.",
      },
      {
        question: "O que é o DSR sobre horas extras?",
        answer:
          "O descanso semanal remunerado de quem faz horas extras habituais cresce na mesma proporção: some as horas extras do mês, divida pelos dias úteis e multiplique pelos domingos e feriados (Súmula 172 do TST).",
      },
      {
        question: "Como funciona a hora noturna reduzida?",
        answer:
          "Das 22h às 5h, cada hora tem 52 minutos e 30 segundos, então 7 horas de relógio valem 8, e cada uma paga 20% a mais (CLT, art. 73). A calculadora soma só o adicional: as horas em si já estão no salário.",
      },
      {
        question: "Hora extra paga INSS e imposto de renda?",
        answer:
          "Sim: as horas extras e o DSR entram no salário bruto do mês e pagam INSS e IR junto com ele. A calculadora de salário líquido mostra quanto sobra.",
      },
      {
        question: "Horas do banco não compensadas são pagas?",
        answer:
          "Sim: se o contrato acaba antes da compensação, as horas do banco são pagas como extras, pelo valor da hora na data da rescisão (CLT, art. 59, § 3º).",
      },
    ],
    sources: [SOURCES.clt, SOURCES.dsr, SOURCES.week],
    link: "Calculadora de hora extra 2026",
    linkText: "Hora extra a 50% e 100%, adicional noturno e DSR, nos divisores 220, 210 e 200.",
  },
  fgts: {
    title: "Calculadora FGTS 2026: depósito mensal, multa e saque",
    description:
      "Calcule o FGTS de 2026: 8% do salário por mês, saldo estimado, multa de 40% ou 20% e saque-aniversário. Salário de {salary} por {months} meses: {balance}.",
    eyebrow: "FGTS",
    h1: "Calculadora de FGTS 2026",
    lead: "Digite o salário e os meses de trabalho e veja o depósito mensal de 8%, o saldo estimado com juros de 3% ao ano, a multa de 40% (ou 20% no acordo) e quanto sai no saque-aniversário.",
    form: {
      title: "Calcule o seu FGTS",
      fields: { b: "Salário bruto (R$)", n: "Meses trabalhados", t: "Contrato" },
      options: { t: { c: "CLT (8%)", a: "Jovem aprendiz (2%)" } },
      hint: "Estimativa com o salário de hoje em todos os meses, sem saques, sem TR e sem distribuição de lucros.",
    },
    rows: {
      monthly: "Depósito mensal",
      deposits: "Total depositado",
      balance: "Saldo estimado com juros",
      fine40: "Multa de 40% (sem justa causa)",
      fine20: "Multa de 20% (acordo)",
      aniversario: "Saque-aniversário",
    },
    exampleTitle: "Exemplo: salário de {salary} por {months} meses",
    exampleSteps: [
      "Depósito mensal: 8% de {salary} = {monthly}.",
      "Em {months} meses: {months} depósitos de {monthly}, mais 8% do 13º ({thirteenth}) e do 1/3 de férias ({third}) = {deposits}.",
      "Com juros de 3% ao ano, creditados por mês, o saldo chega a {balance}.",
      "Multa na dispensa sem justa causa: 40% = {fine40}; no acordo, 20% = {fine20}.",
      "Saque-aniversário: {balance} está na faixa de {from} a {to}, então saem {rate} mais {extra} = {aniversario}.",
    ],
    rulesTitle: "Tabela do saque-aniversário",
    rulesIntro:
      "Todo ano, no mês do aniversário, sai a alíquota da faixa sobre o saldo mais a parcela adicional (Lei 8.036/1990, art. 20-D e anexo).",
    rulesHead: ["Saldo", "Alíquota", "Parcela adicional"],
    rules: [],
    faq: [
      {
        question: "Quanto a empresa deposita de FGTS?",
        answer:
          "8% do salário bruto todo mês, sem descontar nada de você, até o dia 20 do mês seguinte (Lei 8.036/1990, art. 15). Também há depósito sobre o 13º, as horas extras, as férias com 1/3 e o aviso prévio. Para o jovem aprendiz, 2%.",
      },
      {
        question: "Quanto rende o FGTS?",
        answer:
          "3% ao ano mais a TR, além de parte do lucro do fundo; desde 2024 o STF exige que o rendimento cubra ao menos a inflação, o IPCA (ADI 5090). A calculadora usa só os 3% ao ano, então o saldo real tende a ser um pouco maior.",
      },
      {
        question: "Como é calculada a multa de 40%?",
        answer:
          "Sobre todos os depósitos do contrato, com correção e juros, sem descontar os saques (Lei 8.036/1990, art. 18, § 1º). No acordo do art. 484-A da CLT, a multa é de 20%.",
      },
      {
        question: "Quando posso sacar o FGTS?",
        answer:
          "Na dispensa sem justa causa (todo o saldo, com a multa), no acordo (até 80%), na aposentadoria, na compra da casa própria, em doenças graves, depois de 3 anos seguidos fora do FGTS e nos outros casos do art. 20 da Lei 8.036/1990. No pedido de demissão e na justa causa, o saldo fica na conta.",
      },
      {
        question: "Como funciona o saque-aniversário?",
        answer:
          "Todo ano, no mês do seu aniversário, você saca uma parte do saldo pela tabela acima. Em troca, se for demitido sem justa causa, recebe só a multa, não o saldo (art. 20-D). Voltar ao saque-rescisão só vale no 25º mês depois do pedido (art. 20-C).",
      },
    ],
    sources: [SOURCES.fgts, SOURCES.aniversario, SOURCES.clt],
    link: "Calculadora de FGTS 2026",
    linkText: "Depósito de 8%, saldo estimado, multa de 40% ou 20% e saque-aniversário.",
  },
  "decimo-terceiro": {
    title: "Calculadora de décimo terceiro 2026: 1ª e 2ª parcela",
    description:
      "Calcule o 13º salário de 2026: 1ª parcela até 30/11, 2ª até 20/12 com INSS e IR, e os meses proporcionais. Um 13º de {salary} dá {net} líquidos.",
    eyebrow: "13º salário",
    h1: "Calculadora de décimo terceiro salário 2026",
    lead: "Digite o salário e os meses trabalhados no ano e veja o 13º bruto, a 1ª parcela sem descontos, o INSS e o imposto de renda, já com a redução de 2026, e a 2ª parcela.",
    form: {
      title: "Calcule o seu 13º",
      fields: {
        b: "Salário bruto com médias (R$)",
        n: "Meses trabalhados no ano",
        d: "Dependentes",
      },
      hint: "Conta como mês inteiro o mês com 15 dias ou mais de trabalho (Lei 4.090/1962).",
    },
    rows: {
      gross: "13º bruto",
      first: "1ª parcela (até 30/11)",
      inss: "INSS",
      irrf: "Imposto de renda (IRRF)",
      second: "2ª parcela (até 20/12)",
      net: "13º líquido",
    },
    exampleTitle: "Exemplo: 13º de quem ganha {salary} e trabalhou o ano todo",
    exampleSteps: [
      "13º bruto: {salary} ÷ 12 × 12 meses = {gross}.",
      "1ª parcela, até 30 de novembro: metade, {first}, sem descontos (Lei 4.749/1965, art. 2º).",
      "INSS sobre o 13º inteiro, separado do salário de dezembro: {inss}.",
      "IR: {gross} − desconto simplificado de {simplified} = {base}, dentro da faixa isenta: {irrf}.",
      "2ª parcela, até 20 de dezembro: {gross} − {first} − {inss} − {irrf} = {second}.",
      "Com {salary6}: INSS de {inss6}, IR de {table6} pela tabela menos a redução de {reduction6} = {irrf6}, e 2ª parcela de {second6}.",
    ],
    rulesTitle: "Regras do 13º salário",
    rulesHead: BR_LABOR_COMMON.rulesHead,
    rules: [
      [
        "Valor",
        "1/12 da remuneração de dezembro por mês trabalhado; 15 dias ou mais contam como mês (Lei 4.090/1962)",
      ],
      [
        "1ª parcela",
        "Metade, de fevereiro a 30 de novembro, ou com as férias se pedida em janeiro, sem descontos (Lei 4.749/1965, art. 2º)",
      ],
      ["2ª parcela", "Até 20 de dezembro, com INSS e IR do 13º inteiro (Lei 4.749/1965, art. 1º)"],
      ["INSS", "Tabela de 2026 sobre o 13º, em separado do salário do mês"],
      [
        "IR",
        "Tabela mensal só sobre o 13º, com a redução de 2026 (Lei 9.250/1995, art. 3º-A, § 3º)",
      ],
      [
        "Médias",
        "Horas extras, adicional noturno e comissões habituais entram pela média (Súmula 45 do TST)",
      ],
      [
        "Justa causa",
        "Quem é demitido por justa causa perde o 13º proporcional (Lei 4.090/1962, art. 3º)",
      ],
    ],
    faq: [
      {
        question: "Como calcular o 13º proporcional?",
        answer:
          "Divida o salário por 12 e multiplique pelos meses do ano em que trabalhou 15 dias ou mais. Admitido em 10 de março, você conta de março a dezembro: 10/12.",
      },
      {
        question: "A 1ª parcela do 13º tem desconto?",
        answer:
          "Não. O INSS e o imposto de renda saem todos da 2ª parcela, calculados sobre o 13º inteiro; por isso ela é menor que a primeira.",
      },
      {
        question: "O 13º tem a isenção do IR até R$ 5.000?",
        answer:
          "Sim. A Lei 15.270/2025 aplica a redução de 2026 também ao imposto do 13º, medida pelo valor do próprio 13º: até {exempt}, o IR fica zerado; de {from} a {upTo}, a redução diminui até acabar.",
      },
      {
        question: "Quem é demitido recebe o 13º?",
        answer:
          "Sim, proporcional aos meses do ano, junto com a rescisão, salvo na justa causa. A calculadora de rescisão faz essa conta.",
      },
      {
        question: "Horas extras entram no 13º?",
        answer:
          "Entram pela média do ano, quando são habituais (Súmula 45 do TST). Some a média ao salário no campo de cima.",
      },
    ],
    sources: [SOURCES.decimo, SOURCES.parcelas, SOURCES.reduction, SOURCES.inss, SOURCES.irrf],
    link: "Calculadora de décimo terceiro 2026",
    linkText: "13º com a 1ª e a 2ª parcela, INSS, imposto de renda e meses proporcionais.",
  },
};
