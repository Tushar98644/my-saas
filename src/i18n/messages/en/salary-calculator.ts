// The free salary to hourly calculator page and its tool.
export default {
  meta: {
    title: "Salary to hourly calculator, free",
    description:
      "Turn a yearly salary into an hourly, daily, weekly or monthly wage, or an hourly rate into a salary. Set your own hours and weeks. Free, no sign-up.",
  },
  toolName: "{brand} salary to hourly calculator",
  eyebrow: "Free, no sign-in",
  title: "Turn your salary into",
  titleEm: "an hourly wage.",
  intro:
    "Enter your pay for any period and see it per hour, day, week, two weeks, month and year. Set your own hours and weeks. It all runs in your browser.",
  tool: {
    amount: "Your pay",
    amountPlaceholder: "52,000",
    period: "Paid per",
    currency: "Currency",
    hours: "Hours a week",
    days: "Days a week",
    weeks: "Paid weeks a year",
    weeksHint: "52 if your time off is paid. Take away the weeks you're not paid for.",
    periods: {
      hour: "Hour",
      day: "Day",
      week: "Week",
      biweek: "Two weeks",
      month: "Month",
      year: "Year",
    },
    result: {
      title: "Your pay, before tax",
      rows: {
        hour: "Hourly",
        day: "Daily",
        week: "Weekly",
        biweek: "Every two weeks",
        month: "Monthly",
        year: "Yearly",
      },
      note: "Before tax and deductions, at {hours} hours a week for {weeks} weeks. Overtime and bonuses aren't counted.",
    },
    empty: "Enter your pay to see it in every period.",
    invalid: "Use 1 to 100 hours a week, 1 to 7 days and 1 to 52 weeks.",
  },
  faqTitle: "How the calculator works",
  faq: {
    formula: {
      question: "How do I turn a salary into an hourly wage?",
      answer:
        "Divide the yearly salary by the hours you work in a year. At 40 hours a week for 52 weeks that's 2,080 hours, so $52,000 a year is $25 an hour.",
    },
    quick: {
      question: "Is there a quick way to do it in my head?",
      answer:
        "Halve the salary and drop three zeros: $60,000 a year is about $30 an hour. Going the other way, double the hourly rate and add three zeros. It assumes about 2,000 hours a year.",
    },
    weeks: {
      question: "What should I put for paid weeks?",
      answer:
        "52 if your holidays and time off are paid, as on most salaries. If you're paid by the hour and take two unpaid weeks off, use 50.",
    },
    monthly: {
      question: "Why isn't monthly pay four times weekly pay?",
      answer:
        "A month is a bit longer than four weeks. A year has 52 weeks and 12 months, so a month holds about 4.33 weeks of pay.",
    },
    tax: {
      question: "Does it take off tax?",
      answer:
        "No. Every number is before tax, insurance and other deductions, because those depend on where you live and how you're paid.",
    },
    stored: {
      question: "Is my pay stored?",
      answer:
        "No. The sums run in your browser, and nothing you type leaves it. You don't need an account.",
    },
  },
  common: {
    title: "Common amounts",
    hourly: "Hourly to yearly",
    yearly: "Yearly to hourly",
    monthly: "Monthly pay to hourly",
  },
  amount: {
    titleHour: "{amount} an hour is how much a year?",
    titleYear: "{amount} a year is how much an hour?",
    titleMonth: "{amount} a month is how much an hour?",
    descriptionHour:
      "{amount} an hour is {answer} a year, or {month} a month, at 40 hours a week. See it per day, week and two weeks, and at part-time hours, before tax.",
    descriptionYear:
      "{amount} a year is {answer} an hour, or {month} a month, at 40 hours a week. See it per day, week and two weeks, and at part-time hours, before tax.",
    descriptionMonth:
      "{amount} a month is {answer} an hour, or {year} a year, at 40 hours a week. See it per day, week and two weeks, and at part-time hours, before tax.",
    labelHour: "{amount} an hour",
    labelYear: "{amount} a year",
    labelMonth: "{amount} a month",
    answerHour: "{amount} an hour is {answer} a year, or {month} a month.",
    answerYear: "{amount} a year is {answer} an hour, or {month} a month.",
    answerMonth: "{amount} a month is {answer} an hour, or {year} a year.",
    basis: "Before tax, at 40 hours a week for 52 weeks: 2,080 hours a year.",
    periodsTitle: "Every pay period",
    hoursTitle: "At other hours a week",
    hoursHead: "Hours a week",
    hoursHour: "A year",
    hoursMonth: "A month",
    hoursYear: "An hour",
    calcTitle: "Try your own hours and weeks",
    nearbyTitle: "Nearby amounts",
    back: "All amounts in the salary to hourly calculator",
    faq: {
      tax: {
        question: "Is that before or after tax?",
        answer:
          "Before. Tax, insurance and retirement savings come out of it, and how much depends on where you live and how you're paid.",
      },
      partTime: {
        questionHour: "How much is {amount} an hour part time?",
        questionYear: "How much an hour is {amount} a year part time?",
        questionMonth: "How much an hour is {amount} a month at part-time hours?",
        answer:
          "At {hours} hours a week for 52 weeks, it's {answer}. The table above shows other hours.",
      },
      month: {
        question: "How much is that a month?",
        answer:
          "{answer} a month, before tax. A year has 12 months and 52 weeks, so a month holds about 4.33 weeks of pay.",
      },
    },
  },
  closing: {
    otto: "Otto the otter, reading a resume",
    title: "Aiming for a better rate? Find jobs that fit your resume.",
    cta: "See jobs that fit your resume",
    note: "Otto finds jobs that fit your resume every day.",
  },
} as const;
