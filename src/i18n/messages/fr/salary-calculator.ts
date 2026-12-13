import type { Messages } from "..";
import type { Translation } from "../../types";

// The salary to hourly calculator page in French.
export default {
  meta: {
    title: "Convertir un salaire en taux horaire, gratuit",
    description:
      "Convertis un salaire annuel en taux horaire, journalier, hebdomadaire ou mensuel, ou un taux horaire en salaire, selon tes heures. Gratuit, sans compte.",
  },
  toolName: "Calculateur de salaire {brand}",
  eyebrow: "Gratuit, sans inscription",
  title: "Convertis ton salaire",
  titleEm: "en taux horaire.",
  intro:
    "Saisis ta paie pour une période et vois-la par heure, jour, semaine, deux semaines, mois et année. Avec tes propres heures et semaines, directement dans ton navigateur.",
  tool: {
    amount: "Ta paie",
    amountPlaceholder: "40 000",
    period: "Payé par",
    currency: "Devise",
    hours: "Heures par semaine",
    days: "Jours par semaine",
    weeks: "Semaines payées par an",
    weeksHint: "52 si tes congés sont payés. Retire les semaines où tu n'es pas payé.",
    periods: {
      hour: "Heure",
      day: "Jour",
      week: "Semaine",
      biweek: "Deux semaines",
      month: "Mois",
      year: "Année",
    },
    result: {
      title: "Ta paie, en brut",
      rows: {
        hour: "Par heure",
        day: "Par jour",
        week: "Par semaine",
        biweek: "Toutes les deux semaines",
        month: "Par mois",
        year: "Par an",
      },
      note: "En brut, avant impôts et cotisations, pour {hours} heures par semaine sur {weeks} semaines. Heures sup et primes non comprises.",
    },
    empty: "Saisis ta paie pour la voir sur chaque période.",
    invalid: "Utilise 1 à 100 heures par semaine, 1 à 7 jours et 1 à 52 semaines.",
  },
  faqTitle: "Comment marche le calculateur",
  faq: {
    formula: {
      question: "Comment convertir un salaire en taux horaire ?",
      answer:
        "Divise le salaire annuel par tes heures de travail sur l'année. À 35 heures par semaine sur 52 semaines, cela fait 1 820 heures, donc 36 400 € par an font 20 € de l'heure.",
    },
    quick: {
      question: "Existe-t-il un calcul rapide de tête ?",
      answer:
        "Divise le salaire annuel par deux et enlève trois zéros : 60 000 € par an font environ 30 € de l'heure. Dans l'autre sens, double le taux horaire et ajoute trois zéros. Cela suppose environ 2 000 heures par an.",
    },
    weeks: {
      question: "Que mettre pour les semaines payées ?",
      answer:
        "52 si tes congés et jours fériés sont payés, comme pour la plupart des salaires. Si tu es payé à l'heure et prends deux semaines sans solde, mets 50.",
    },
    monthly: {
      question: "Pourquoi la paie mensuelle ne fait-elle pas quatre fois la paie hebdomadaire ?",
      answer:
        "Un mois dure un peu plus de quatre semaines. Une année compte 52 semaines et 12 mois, donc un mois contient environ 4,33 semaines de paie.",
    },
    tax: {
      question: "Les impôts sont-ils déduits ?",
      answer:
        "Non. Tous les chiffres sont en brut, avant impôts, cotisations et autres retenues, car ils dépendent de l'endroit où tu vis et de la façon dont tu es payé.",
    },
    stored: {
      question: "Ma paie est-elle enregistrée ?",
      answer:
        "Non. Le calcul se fait dans ton navigateur, et rien de ce que tu saisis n'en sort. Tu n'as pas besoin de compte.",
    },
  },
  common: {
    title: "Montants courants",
    hourly: "Taux horaire en salaire annuel",
    yearly: "Salaire annuel en taux horaire",
    monthly: "Du salaire mensuel brut au taux horaire",
  },
  amount: {
    titleHour: "{amount} de l'heure, ça fait combien par mois ?",
    titleYear: "{amount} brut par an, ça fait combien par mois ?",
    titleMonth: "{amount} brut par mois, combien de l'heure ?",
    descriptionHour:
      "{amount} de l'heure font {month} par mois et {answer} par an à 35 heures par semaine. Vois le montant par jour et par semaine, et à temps partiel, en brut.",
    descriptionYear:
      "{amount} par an font {month} par mois et {answer} de l'heure à 35 heures par semaine. Vois le montant par jour et par semaine, et à temps partiel, en brut.",
    descriptionMonth:
      "{amount} brut par mois font {answer} de l'heure, ou {year} par an, à 35 heures par semaine. Vois le montant par jour et par semaine, et à temps partiel.",
    labelHour: "{amount} de l'heure",
    labelYear: "{amount} par an",
    labelMonth: "{amount} brut par mois",
    answerHour: "{amount} de l'heure font {month} par mois, ou {answer} par an.",
    answerYear: "{amount} par an font {month} par mois, ou {answer} de l'heure.",
    answerMonth: "{amount} brut par mois font {answer} de l'heure, ou {year} par an.",
    basis: "En brut, à 35 heures par semaine sur 52 semaines : 1 820 heures par an.",
    periodsTitle: "Chaque période de paie",
    hoursTitle: "À d'autres horaires",
    hoursHead: "Heures par semaine",
    hoursHour: "Par an",
    hoursMonth: "Par mois",
    hoursYear: "De l'heure",
    calcTitle: "Essaie avec tes propres heures et semaines",
    nearbyTitle: "Montants proches",
    back: "Tous les montants du calculateur de salaire",
    faq: {
      tax: {
        question: "C'est en brut ou en net ?",
        answer:
          "En brut. Les impôts, cotisations et l'épargne retraite en sont retirés, et leur montant dépend de l'endroit où tu vis et de la façon dont tu es payé.",
      },
      partTime: {
        questionHour: "Combien font {amount} de l'heure à temps partiel ?",
        questionYear: "Combien de l'heure font {amount} par an à temps partiel ?",
        questionMonth: "Combien de l'heure font {amount} brut par mois à temps partiel ?",
        answer:
          "À {hours} heures par semaine sur 52 semaines, cela fait {answer}. Le tableau ci-dessus montre d'autres horaires.",
      },
      month: {
        question: "Combien ça fait par mois ?",
        answer:
          "{answer} par mois, en brut. Une année compte 12 mois et 52 semaines, donc un mois contient environ 4,33 semaines de paie.",
      },
    },
  },
  closing: {
    otto: "Otto la loutre, en train de lire un CV",
    title: "Tu vises mieux payé ? Trouve des offres qui correspondent à ton CV.",
    cta: "Voir les offres qui correspondent à ton CV",
    note: "Otto trouve chaque jour des offres qui correspondent à ton CV.",
  },
} satisfies Translation<Messages["salaryCalculator"]>;
