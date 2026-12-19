import type { Messages } from "..";
import type { Translation } from "../../types";

// The upgrade and add-credit dialogs, in Spanish.
export default {
  otto: {
    pitch:
      "Todos los empleos compatibles, Rellenar con Otto en los formularios y más ayuda de Otto cada mes.",
    billingOff: "Los pagos aún no están activos, pero igual puedes escribirnos sobre un plan.",
    biggest: "Estás en {plan}, el plan más grande a la venta aquí. Escríbenos si necesitas más.",
    hasMore: "{line} {plan} tiene más.",
  },
  title: {
    reached: {
      month: "Llegaste al límite de este mes",
      trial: "Llegaste al límite de esta prueba",
    },
    onPlan: "Estás en {plan}",
    updateCard: "Actualiza tu tarjeta",
    upgradeTo: "Pásate a {plan}",
    choose: "Elige tu plan",
    trial: "Prueba {plan} por {days} días",
  },
  resets: "Se reinicia {when}. ¿Necesitas más antes? Escríbenos.",
  resetsCredit: "Se reinicia {when}. ¿Necesitas más antes? Agrega crédito o escríbenos.",
  cancelAnytime: "Cancela cuando quieras desde tu cuenta.",
  inPlace: "Tu suscripción cambia en el momento: solo pagas la diferencia, nunca dos veces.",
  creditFrom: "O agrega crédito desde {min}: {buys}.",
  balance: "Tu saldo: {balance}.",
  replace:
    "O reemplaza “{title}” por el nuevo. El anterior espera en Eliminados recientemente {days} días, solo en este navegador.",
  buttons: {
    addCredit: "Agregar crédito",
    replace: "Reemplazarlo",
    notNow: "Ahora no",
    close: "Cerrar",
    emailUs: "Escríbenos",
    back: "Atrás",
    manageBilling: "Gestionar pagos",
  },
  toast: {
    alreadyOn: "Ya estás en {plan}.",
    backOn: "Estás en {plan}. Sigamos donde lo dejaste.",
  },
  trial: {
    notice: "{plan} empieza ahora y tu prueba de {trialPlan} termina. {charge}",
    charge:
      "Pagas {price} (más impuestos, si aplican) de inmediato, con la tarjeta que tienes registrada. El cargo de {trial} de la prueba no se descuenta.",
    paymentIssue:
      "Tu último pago no se procesó, así que por ahora estás en Free. Actualiza tu tarjeta en Gestionar pagos para recuperar tu plan.",
    resumeTrial:
      "Tu prueba está programada para terminar. Reanúdala en Gestionar pagos y luego empieza {plan}.",
    resumePlan:
      "Tu plan está programado para terminar. Reanúdalo en Gestionar pagos para cambiar de plan.",
  },
  offer: {
    howOften: "Cada cuánto pagar",
    intervals: { "2week": "2 semanas", month: "1 mes", "3month": "3 meses" },
    spoken: { "2week": "cada 2 semanas", month: "al mes", "3month": "cada 3 meses" },
    per: { "2week": "/2 semanas", month: "/mes", "3month": "/3 meses" },
    current: "Plan actual",
    popular: "La más elegida",
    save: "Ahorra {amount}",
    // Under the plan picker's button.
    noCommitment: {
      trial: "Sin compromiso. Cancela cuando quieras antes de que acabe la prueba.",
      plan: "Sin compromiso. Cancela cuando quieras desde tu cuenta.",
    },
    monthlyOnly: "Por ahora solo se vende mensual.",
    aboutMonth: "Unos {price} al mes.",
    highlight: {
      month: "{count} {label} al mes",
      trial: "{count} {label} durante la prueba",
    },
    labels: {
      fix: "correcciones de línea",
      tailor: "versiones adaptadas",
      letter: "cartas de presentación y respuestas",
      import: "lecturas con IA de un currículum subido",
      draft: "borradores de Construir con Otto",
    },
    // Pro's card, in the pricing page's words.
    // The plan picker: each plan's one line, and the side panel's heading.
    summary: {
      pro: "Todos los empleos compatibles, y formularios rellenados para ti.",
    },
    gets: "Lo que te da {plan}",
    proPoints: {
      tailor: "Otto adapta tu currículum a cada empleo y escribe cartas de presentación",
      apply:
        "Rellenar con Otto completa los formularios de postulación, y Redactar con Otto escribe las respuestas",
      jobs: "Vacantes que encajan con tu currículum, con filtros y empleos guardados",
      links: "El enlace para postular de cada empleo",
    },
    tryPlan: "Prueba {plan} {days} días por {price}",
    upgradeTo: "Pásate a {plan}",
    startNow: "Empezar {plan} ahora",
    // The trial card's price, big, then its terms under it.
    trialFor: "por {days} días",
    trialThen: "Luego {planPrice} {perInterval}.",
    trialSentence:
      "{price} por {days} días, luego {planPrice} {perInterval}. Cancela cuando quieras antes de que termine la prueba.",
    perInterval: { "2week": "cada 2 semanas", month: "al mes", "3month": "cada 3 meses" },
    endsTrial: "Termina hoy tu prueba de {trialPlan} y empieza {plan} a {priceLabel}.",
    monthly: "{price} al mes. Cancela cuando quieras.",
    twoWeeks: "{price} cada 2 semanas. Cancela cuando quieras.",
    threeMonths: "{price} cada 3 meses, unos {perMonth} al mes. {saved} menos que pagar mes a mes.",
    threeMonthsFlat: "{price} cada 3 meses. Cancela cuando quieras.",
  },
  billing: {
    testMode: "Modo de prueba",
    mockPlan: "Sin pago real. Tu plan cambia de inmediato.",
    offTitle: "Los pagos aún no están activos",
    off: "¿Quieres un plan de pago ya? Escribe a <link>{email}</link> y te lo activamos.",
  },
  credit: {
    title: "Agregar crédito",
    description:
      "Solo se usa cuando se agota lo incluido en tu plan del mes. No vence mientras exista tu cuenta.",
    amount: "Monto",
    other: "Otro",
    amountLabel: "Monto en dólares",
    hint: "Dólares enteros, de {min} a {max}.",
    add: "Agregar {amount}",
    pick: "Elige un monto en dólares enteros de {min} a {max}.",
    room: "Tu saldo admite hasta {cap}, así que ahora puedes agregar hasta {room}.",
    full: "Tu saldo admite hasta {cap}. Usa una parte y luego agrega más.",
    failed: "No se pudo agregar crédito",
    balanceNow: "Tu saldo ahora: {balance}.",
    mock: "Sin pago real. El crédito se agrega de inmediato.",
    tax: "Más impuestos al pagar, si aplican. Prepago y no reembolsable una vez usado.",
    buys: "{usd} = {list}",
    item: "{count} {label}",
    labels: {
      tailor: "versiones adaptadas",
      letter: "cartas",
      fix: "correcciones de línea",
      import: "lecturas de currículum con IA",
      draft: "borradores de Construir con Otto",
    },
  },
} satisfies Translation<Messages["upgrade"]>;
