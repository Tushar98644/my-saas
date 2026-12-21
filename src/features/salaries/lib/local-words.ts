import type { Locale } from "@/i18n/config";

// Words for pay rules one country has alone, beside the salaryCalculator messages every language translates from
// English: Brazil's CLT divisor (pt-BR, src/features/salaries/lib/clt.ts) and Spain's 14 payments a year (es). Their templates
// take placeholders English has no use for: {hours} and {divisor} (the legal week), {hour}, {year}, {pagas}.

// Amount page sentences that replace the translated ones (src/features/salaries/lib/amount-copy.ts amountMeta).
export const LOCAL_AMOUNT_WORDS: Partial<Record<Locale, Record<string, string>>> = {
  "pt-BR": {
    answerHour:
      "{amount} por hora dão {month} por mês pela CLT, com jornada de {hours} horas semanais (divisor {divisor}), ou {year} por ano.",
    answerMonth:
      "Um salário de {amount} por mês dá {hour} por hora pela CLT, com jornada de {hours} horas semanais (divisor {divisor}).",
    answerYear:
      "{amount} por ano dão {month} por mês e {hour} por hora pela CLT, com jornada de {hours} horas semanais (divisor {divisor}).",
    descriptionHour:
      "{amount} por hora dão {month} por mês com jornada de {hours} horas (divisor {divisor}). Veja o salário com 44, 42 e 40 horas e por dia, semana e ano.",
    descriptionMonth:
      "Salário de {amount}: {hour} por hora com jornada de {hours} horas (divisor {divisor}). Veja o valor da hora e da hora extra com 44, 42 e 40 horas.",
    descriptionYear:
      "{amount} por ano dão {month} por mês e {hour} por hora com jornada de {hours} horas (divisor {divisor}). Veja com 44, 42 e 40 horas, valores brutos.",
  },
  // US: the take-home after federal tax for a single filer (src/features/salaries/lib/us-tax.ts).
  en: {
    descriptionHour:
      "{amount} an hour is {answer} a year, or {month} a month, before tax. After federal taxes a single filer takes home about {usNet} a year ({usNetMonth} a month).",
    descriptionYear:
      "{amount} a year is {answer} an hour, or {month} a month, before tax. After federal taxes a single filer takes home about {usNet} a year ({usNetMonth} a month).",
  },
  es: {
    answerYear:
      "{amount} brutos al año son {month} al mes en 12 pagas o {pagas} en 14 pagas, y {hour} la hora.",
    descriptionYear:
      "{amount} brutos al año son {month} al mes en 12 pagas, {pagas} en 14 pagas y {hour} la hora con 40 horas semanales. Por día, semana y a tiempo parcial.",
  },
};

// Spain: a year paid in 14 (12 months and two extra payments), on the pay list and in the calculator.
export const PAGAS_WORDS = { row: "Al mes, en 14 pagas" } as const;

// Brazil: the CLT's hourly pay on each legal week, on the amount pages, the hub and the calculator.
export const CLT_WORDS = {
  title: "Valor da hora pela CLT",
  intro:
    "Pela CLT, o valor da hora é o salário mensal dividido pelo divisor da jornada. O divisor conta 30 dias no mês e já inclui o descanso semanal remunerado.",
  introHour:
    "Pela CLT, quem recebe por hora tem como salário mensal o valor da hora vezes o divisor da jornada. O divisor conta 30 dias no mês e já inclui o descanso semanal remunerado.",
  week: "Jornada semanal",
  divisor: "Divisor",
  hour: "Valor da hora",
  overtime: "Hora extra (50%)",
  month: "Salário mensal",
  weeks: {
    44: "44 horas (até 15/12/2026)",
    42: "42 horas (a partir de 16/12/2026)",
    40: "40 horas (a partir de 16/12/2027)",
  },
  now: "regra atual",
  guide: "Como calcular o valor da hora com a jornada de 42 horas",
  calc: {
    label: "Jornada pela CLT",
    options: {
      44: "44 horas, divisor 220",
      42: "42 horas, divisor 210 (a partir de 16/12/2026)",
      40: "40 horas, divisor 200 (a partir de 16/12/2027)",
    },
    rows: "Valor da hora pela CLT (divisor {divisor})|Salário mensal pela CLT (divisor {divisor})",
  },
  faq: {
    question: "Por que o valor da hora pela CLT é diferente?",
    answer:
      "O divisor da CLT conta 30 dias no mês, com o descanso semanal remunerado: 220 horas com 44 horas por semana. A conta de 52 semanas soma só as horas trabalhadas, cerca de 191 por mês. Hora extra, faltas e o salário de quem recebe por hora usam o divisor.",
  },
  hub: {
    title: "Fim da escala 6x1: valor da hora com 42 horas",
    text: "A partir de 16/12/2026, a jornada máxima é de 42 horas por semana e o divisor do valor da hora passa de 220 para 210.",
    monthly: "De salário mensal para valor da hora",
  },
} as const;

// Brazil's 42-hour week guide (src/lean/pages/salary-week.tsx). {placeholders} are amounts the page works out.
export const WEEK_42_WORDS = {
  title: "Valor da hora com jornada de 42 horas: divisor 210",
  description:
    "A partir de 16/12/2026, a jornada máxima é de 42 horas e o valor da hora é o salário dividido por 210. Veja exemplos, a hora extra e as 40 horas de 2027.",
  eyebrow: "Fim da escala 6x1",
  h1: "Como calcular o valor da hora com a jornada de 42 horas",
  lead: "Divida o salário mensal bruto por 210. Um salário de {salary} dá {hour42} por hora, contra {hour44} com o divisor 220 da jornada de 44 horas.",
  updated:
    "Atualizado em 13/12/2026, com a Emenda Constitucional 141/2026 e o Decreto 13.173/2026.",
  changesTitle: "O que muda com o fim da escala 6x1",
  changes: [
    "A Emenda Constitucional 141/2026, publicada em 16/10/2026, reduz a jornada máxima de 44 para 42 horas semanais a partir de 16/12/2026, com dois dias de descanso semanal remunerado.",
    "A partir de 16/12/2027, a jornada máxima cai para 40 horas semanais.",
    "O salário não pode ser reduzido por causa da jornada menor (art. 2º da emenda).",
    "O Decreto 13.173/2026 fixa o divisor 210 para a jornada de 42 horas e o divisor 200 para a de 40 horas.",
  ],
  tableTitle: "Divisor e valor da hora em cada jornada",
  tableHour: "Valor da hora de {salary}",
  stepsTitle: "Passo a passo",
  steps: [
    "Pegue o salário mensal bruto, antes do INSS e do imposto de renda.",
    "Divida por 210: {salary} ÷ 210 = {hour42} por hora.",
    "Para a hora extra, some pelo menos 50%: {hour42} × 1,5 = {overtime42}.",
  ],
  salariesTitle: "Valor da hora por salário",
  salary: "Salário mensal",
  minimum: "{salary} (salário mínimo de 2026)",
  faqTitle: "Perguntas frequentes",
  faq: [
    {
      question: "O salário diminui com a jornada de 42 horas?",
      answer:
        "Não. A emenda proíbe reduzir o salário por causa da jornada menor. Com o mesmo salário e menos horas, o valor da hora sobe cerca de 4,8% com o divisor 210.",
    },
    {
      question: "Quando a jornada passa para 40 horas?",
      answer:
        "Em 16/12/2027, um ano depois da jornada de 42 horas. O divisor passa a ser 200: {salary} dão {hour40} por hora.",
    },
    {
      question: "Por que o divisor é 210, e não 182?",
      answer:
        "O divisor conta 30 dias no mês, com o descanso semanal remunerado: 42 horas ÷ 6 dias × 30 = 210. Somar só as horas trabalhadas (42 × 52 ÷ 12, cerca de 182) dá um valor da hora maior, que não é o da folha de pagamento.",
    },
    {
      question: "Quem fica de fora das novas regras?",
      answer:
        "Em regra, empregados com diploma de nível superior que ganham pelo menos duas vezes e meia o teto do INSS. Para eles, a jornada menor vale se o empregador conceder ou se um acordo ou convenção coletiva previr.",
    },
  ],
  sourcesTitle: "Fontes",
  sources: [
    {
      text: "Emenda Constitucional nº 141, de 16 de outubro de 2026 (Planalto)",
      href: "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc141.htm",
    },
    {
      text: "Decreto nº 13.173, de 19 de novembro de 2026 (Planalto)",
      href: "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d13173.htm",
    },
    {
      text: "Fim da escala 6x1: mudanças de jornada no eSocial (gov.br)",
      href: "https://www.gov.br/esocial/pt-br/noticias/fim-da-escala-6x1-empregadores-devem-informar-as-mudancas-nas-jornadas-de-trabalho-no-esocial-ate-15-de-janeiro",
    },
  ],
  calcLink: "Calcule o valor da hora com o seu salário",
} as const;
