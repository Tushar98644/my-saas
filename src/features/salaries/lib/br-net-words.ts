// Words for Brazil's salário líquido calculator (src/lean/pages/salary-net.tsx), its script
// (src/lean/client/br-net.ts), the line on each monthly amount page (src/lean/pages/salary-amount.tsx), the salary
// hub and the free tools page. Portuguese alone: the page has no other language. {placeholders} are amounts the
// pages work out from src/features/salaries/lib/br-net.ts.

// The calculator's slug under /pt-br/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const BR_NET_SLUG = "calculadora-salario-liquido";

export const BR_NET_WORDS = {
  title: "Calculadora de salário líquido 2026: INSS e IR",
  description:
    "Calcule o salário líquido de 2026 com o desconto do INSS, o imposto de renda, dependentes e a isenção até {exempt}. {gross} brutos dão {net}.",
  eyebrow: "Salário líquido CLT",
  h1: "Calculadora de salário líquido 2026",
  lead: "Digite o salário bruto e veja quanto sobra depois do INSS e do imposto de renda, com as tabelas de 2026 e a isenção do IR para quem ganha até {exempt} por mês.",
  updated:
    "Atualizado em 14/12/2026, com a Portaria Interministerial MPS/MF nº 13/2026 (INSS) e a Lei 15.270/2025 (imposto de renda).",
  form: {
    title: "Calcule o seu salário líquido",
    gross: "Salário bruto (R$)",
    dependents: "Dependentes",
    other: "Outros descontos (R$)",
    otherHint:
      "Opcional: vale-transporte, plano de saúde e outros descontos que não mudam o imposto.",
    result: "Resultado",
    empty: "Digite o salário bruto para ver o salário líquido.",
  },
  rows: {
    gross: "Salário bruto",
    inss: "INSS",
    irrf: "Imposto de renda (IRRF)",
    other: "Outros descontos",
    net: "Salário líquido",
  },
  notes: {
    simplified:
      "O IR usou o desconto simplificado de {deducted}, maior que as deduções legais. Base de cálculo: {base}.",
    legal:
      "O IR usou as deduções legais (INSS e dependentes): {deducted}. Base de cálculo: {base}.",
    zeroed: "A redução da Lei 15.270/2025 zerou o imposto da tabela, de {table}.",
    reduced: "A redução da Lei 15.270/2025 tirou {reduction} do imposto da tabela, de {table}.",
  },
  exampleTitle: "Exemplo: salário de {gross}",
  exampleSteps: [
    "INSS: 7,5% de {band1} + 9% de {band2} + 12% de {band3} = {inss}.",
    "Imposto de renda: o desconto simplificado de {simplified} é maior que o INSS, então a base é {gross} − {simplified} = {base}. Até {irExempt} a alíquota é zero, e o imposto é {tax}.",
    "Salário líquido: {gross} − {inss} = {net}.",
  ],
  tableTitle: "Salário líquido em 2026 por salário bruto",
  tableIntro:
    "Sem dependentes e sem outros descontos. Abra um salário para ver também o valor da hora e o salário por dia, semana e ano.",
  tableHead: {
    gross: "Salário bruto",
    inss: "INSS",
    irrf: "IR",
    net: "Salário líquido",
  },
  minimum: "{salary} (salário mínimo)",
  inssTitle: "Tabela do INSS 2026",
  inssIntro:
    "Cada alíquota vale só para a parte do salário dentro da faixa. O teto é {ceiling}, e o desconto máximo, {max}.",
  inssHead: { band: "Salário de contribuição", rate: "Alíquota" },
  bandFirst: "até {to}",
  band: "de {from} até {to}",
  bandTop: "acima de {from}",
  irrfTitle: "Tabela do imposto de renda 2026",
  irrfIntro:
    "Base de cálculo: salário bruto menos o INSS e {dependent} por dependente, ou menos o desconto simplificado de {simplified}, o que for maior.",
  irrfHead: { band: "Base de cálculo", rate: "Alíquota", deduct: "Parcela a deduzir" },
  exempt: "isento",
  reductionTitle: "Redução do IR em 2026 (Lei 15.270/2025)",
  reduction: [
    "Até {exemptUpTo} de salário por mês: redução de até {exemptMax}, e o imposto fica zero.",
    "De {from} a {upTo}: redução de {base} − {slope} × salário, que cai até zero.",
    "Acima de {upTo}: sem redução, vale a tabela normal.",
    "A redução é calculada sobre o salário bruto, não sobre a base de cálculo, e nunca passa do imposto da tabela.",
  ],
  faqTitle: "Perguntas frequentes",
  faq: [
    {
      question: "Quem ganha até R$ 5.000 paga imposto de renda em 2026?",
      answer:
        "Não. Desde janeiro de 2026, a Lei 15.270/2025 reduz a zero o imposto retido de quem ganha até {exemptUpTo} por mês. De {from} a {upTo}, o imposto diminui; acima disso, vale a tabela normal.",
    },
    {
      question: "Quanto é descontado de INSS em 2026?",
      answer:
        "De 7,5% a 14%, faixa por faixa: um salário de {gross} paga {inss}. O desconto máximo é {max}, para salários a partir do teto de {ceiling}.",
    },
    {
      question: "Quanto cada dependente reduz do imposto?",
      answer:
        "Cada dependente tira {dependent} por mês da base de cálculo do IR. Isso só faz diferença quando o INSS e os dependentes somam mais que o desconto simplificado de {simplified}.",
    },
    {
      question: "O que é o desconto simplificado?",
      answer:
        "Um desconto fixo de {simplified} por mês na base do IR, no lugar do INSS, dos dependentes e das outras deduções legais. A empresa usa o que for melhor para você.",
    },
    {
      question: "O que entra em outros descontos?",
      answer:
        "Descontos da folha que não mudam o imposto, como vale-transporte, plano de saúde ou empréstimo consignado: a calculadora só os tira do líquido. A pensão alimentícia judicial reduz a base do IR e fica fora desta conta.",
    },
    {
      question: "O salário líquido muda com a jornada de 42 horas?",
      answer:
        "Não por causa dela: a Emenda Constitucional 141/2026 proíbe reduzir o salário por causa da jornada menor, então o bruto, o INSS e o IR continuam iguais. O que muda é o valor da hora.",
    },
  ],
  linksTitle: "Veja também",
  hubLink: "Valor da hora pela CLT e salário por dia, semana e ano",
  weekLink: "Como calcular o valor da hora com a jornada de 42 horas",
  sourcesTitle: "Fontes",
  sources: [
    {
      text: "Portaria Interministerial MPS/MF nº 13/2026: tabela do INSS 2026 (gov.br/previdencia)",
      href: "https://www.gov.br/previdencia/pt-br/noticias/2026/janeiro/beneficios-com-valor-acima-do-salario-minimo-sao-reajustados-em-3-9",
    },
    {
      text: "Tributação de 2026: tabelas do imposto de renda (Receita Federal)",
      href: "https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026",
    },
    {
      text: "Exemplos de aplicação da Lei 15.270/2025 (Receita Federal)",
      href: "https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/exemplos-de-aplicacao-da-lei-15-270-2025",
    },
    {
      text: "Lei nº 15.270, de 26 de novembro de 2025 (Planalto)",
      href: "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm",
    },
  ],
  // The line on each monthly amount page.
  amount: {
    title: "Salário líquido",
    intro:
      "Sem dependentes e sem outros descontos, pelas tabelas de 2026 do INSS e do imposto de renda.",
    calc: "Calcule com dependentes e outros descontos",
  },
  // The salary hub's and the free tools page's link.
  link: "Calculadora de salário líquido 2026",
  linkText:
    "Do salário bruto ao líquido, com INSS, imposto de renda, dependentes e a isenção do IR até R$ 5.000.",
} as const;
