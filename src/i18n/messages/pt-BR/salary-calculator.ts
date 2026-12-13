import type { Messages } from "..";
import type { Translation } from "../../types";

// The salary to hourly calculator page in Brazilian Portuguese.
export default {
  meta: {
    title: "Calculadora de valor da hora (divisor da CLT)",
    description:
      "Calcule o valor da hora pelo salário com o divisor da CLT: 220 (44 horas), 210 (42 horas, a partir de 16/12/2026) ou 200 (40 horas). Grátis, sem cadastro.",
  },
  toolName: "Calculadora de salário do {brand}",
  eyebrow: "Grátis, sem cadastro",
  title: "Converta o seu salário",
  titleEm: "em valor por hora.",
  intro:
    "Digite o seu salário de qualquer período e veja quanto é por hora, dia, semana, duas semanas, mês e ano. Com as suas horas e semanas, tudo no seu navegador.",
  tool: {
    amount: "Seu salário",
    amountPlaceholder: "60.000",
    period: "Pago por",
    currency: "Moeda",
    hours: "Horas por semana",
    days: "Dias por semana",
    weeks: "Semanas pagas por ano",
    weeksHint: "52 se as suas férias são pagas. Tire as semanas em que você não recebe.",
    periods: {
      hour: "Hora",
      day: "Dia",
      week: "Semana",
      biweek: "Duas semanas",
      month: "Mês",
      year: "Ano",
    },
    result: {
      title: "Seu salário, bruto",
      rows: {
        hour: "Por hora",
        day: "Por dia",
        week: "Por semana",
        biweek: "A cada duas semanas",
        month: "Por mês",
        year: "Por ano",
      },
      note: "Bruto, antes de impostos e descontos, com {hours} horas por semana durante {weeks} semanas. Horas extras e bônus não entram na conta.",
    },
    empty: "Digite o seu salário para ver o valor em cada período.",
    invalid: "Use de 1 a 100 horas por semana, de 1 a 7 dias e de 1 a 52 semanas.",
  },
  faqTitle: "Como a calculadora funciona",
  faq: {
    formula: {
      question: "Como converto um salário em valor por hora?",
      answer:
        "Pela CLT, divida o salário mensal pelo divisor da jornada: 220 com 44 horas por semana, 210 com 42 horas (a partir de 16/12/2026) e 200 com 40 horas. R$ 3.000 por mês dão R$ 13,64 por hora com divisor 220 e R$ 14,29 com divisor 210. Se o salário for anual, divida antes por 12.",
    },
    quick: {
      question: "Existe um jeito rápido de fazer a conta de cabeça?",
      answer:
        "Divida o salário anual por dois e tire três zeros: R$ 60.000 por ano dão cerca de R$ 30 por hora. No sentido contrário, dobre o valor por hora e acrescente três zeros. A conta supõe cerca de 2.000 horas por ano.",
    },
    weeks: {
      question: "O que coloco em semanas pagas?",
      answer:
        "52 se as suas férias e feriados são pagos, como na maioria dos salários. Se você recebe por hora e tira duas semanas sem pagamento, use 50.",
    },
    monthly: {
      question: "Por que o salário mensal não é quatro vezes o semanal?",
      answer:
        "Um mês é um pouco mais longo que quatro semanas. Um ano tem 52 semanas e 12 meses, então um mês tem cerca de 4,33 semanas de pagamento.",
    },
    tax: {
      question: "A calculadora desconta impostos?",
      answer:
        "Não. Todos os valores são brutos, antes de impostos, INSS e outros descontos, porque eles dependem de onde você mora e de como você é pago.",
    },
    stored: {
      question: "O meu salário fica salvo?",
      answer:
        "Não. As contas são feitas no seu navegador, e nada do que você digita sai dele. Você não precisa de conta.",
    },
  },
  common: {
    title: "Valores comuns",
    hourly: "De valor por hora para salário anual",
    yearly: "De salário anual para valor por hora",
    monthly: "De salário mensal para valor da hora",
  },
  amount: {
    titleHour: "{amount} por hora dá quanto por mês?",
    titleYear: "{amount} por ano dá quanto por mês?",
    titleMonth: "{amount} por mês dá quanto por hora?",
    descriptionHour:
      "{amount} por hora dão {month} por mês e {answer} por ano com 40 horas por semana. Veja quanto é por dia e por semana, e em meio período, valores brutos.",
    descriptionYear:
      "{amount} por ano dão {month} por mês e {answer} por hora com 40 horas por semana. Veja quanto é por dia e por semana, e em meio período, valores brutos.",
    descriptionMonth:
      "{amount} por mês dão {answer} por hora, ou {year} por ano, com 40 horas por semana. Veja quanto é por dia e por semana, e em meio período, valores brutos.",
    labelHour: "{amount} por hora",
    labelYear: "{amount} por ano",
    labelMonth: "{amount} por mês",
    answerHour: "{amount} por hora dão {month} por mês, ou {answer} por ano.",
    answerYear: "{amount} por ano dão {month} por mês, ou {answer} por hora.",
    answerMonth: "{amount} por mês dão {answer} por hora, ou {year} por ano.",
    basis:
      "Valores brutos. O valor da hora pela CLT usa o divisor da jornada; a lista de períodos e a tabela de horas contam 40 horas por semana durante 52 semanas (2.080 horas por ano), sem o descanso semanal remunerado.",
    periodsTitle: "Cada período de pagamento",
    hoursTitle: "Com outras horas por semana",
    hoursHead: "Horas por semana",
    hoursHour: "Por ano",
    hoursMonth: "Por mês",
    hoursYear: "Por hora",
    calcTitle: "Teste com as suas horas e semanas",
    nearbyTitle: "Valores próximos",
    back: "Todos os valores da calculadora de salário",
    faq: {
      tax: {
        question: "Esse valor é bruto ou líquido?",
        answer:
          "Bruto. Impostos, INSS e previdência ainda saem dele, e quanto depende de onde você mora e de como você é pago.",
      },
      partTime: {
        questionHour: "Quanto dão {amount} por hora em meio período?",
        questionYear: "Quanto por hora dão {amount} por ano em meio período?",
        questionMonth: "Quanto por hora dá um salário de {amount} por mês em meio período?",
        answer:
          "Com {hours} horas por semana durante 52 semanas, dá {answer}. A tabela acima mostra outras horas.",
      },
      month: {
        question: "Quanto dá por mês?",
        answer:
          "{answer} por mês, valor bruto. Um salário anual é dividido por 12; um valor por hora é multiplicado pelo divisor da jornada da CLT (220, 210 ou 200), que já inclui o descanso semanal remunerado.",
      },
    },
  },
  closing: {
    otto: "Otto, a lontra, lendo um currículo",
    title: "Quer ganhar mais por hora? Encontre vagas que combinam com seu currículo.",
    cta: "Ver vagas que combinam com seu currículo",
    note: "O Otto encontra todo dia vagas que combinam com seu currículo.",
  },
} satisfies Translation<Messages["salaryCalculator"]>;
