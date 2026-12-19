import type { Messages } from "..";
import type { Translation } from "../../types";

// The pricing page, plan cards and shared price words, in Spanish; plan names stay as they are.
export default {
  prices: {
    cancelAnytime: "Cancela cuando quieras.",
    perInterval: { "2week": "cada 2 semanas", month: "al mes", "3month": "cada 3 meses" },
    priceLabel: { "2week": "{price}/2 semanas", month: "{price}/mes", "3month": "{price}/3 meses" },
    trialOffer: "{plan} {days} días",
    trialHeadline: "Prueba {offer}",
    trialSentence:
      "{price} por {days} días, luego {planPrice} {perInterval}. Cancela cuando quieras antes de que termine la prueba.",
    monthly: "{price} al mes. Cancela cuando quieras.",
    twoWeeks: "{price} cada 2 semanas. Cancela cuando quieras.",
    threeMonths: "{price} cada 3 meses, unos {perMonth} al mes. {saved} menos que pagar mes a mes.",
    threeMonthsFlat: "{price} cada 3 meses. Cancela cuando quieras.",
    perPeriod: { month: "al mes", trial: "durante la prueba" },
  },
  features: {
    fix: "correcciones de línea",
    tailor: "versiones adaptadas",
    letter: "cartas de presentación y respuestas",
    import: "lecturas con IA de un currículum subido",
    draft: "borradores de Crear con Otto",
  },
  credit: {
    buys: "{usd} = {list}",
    item: "{count} {label}",
    labels: {
      tailor: "versiones adaptadas",
      letter: "cartas",
      fix: "correcciones de línea",
      import: "lecturas de currículum con IA",
      draft: "borradores de Crear con Otto",
    },
    each: {
      tailor: "{price} por versión adaptada",
      letter: "{price} por carta",
      fix: "{price} por corrección de línea",
      import: "{price} por lectura de currículum con IA",
      draft: "{price} por borrador de Crear con Otto",
    },
    cents: "{cents} centavos",
  },
  plans: {
    period: {
      month: { short: "/mes", spoken: "por mes" },
    },
    free: "gratis",
  },
  copy: {
    free: {
      summary: "Tus empleos más compatibles, y un currículum para revisar y corregir.",
      note: "Sin tarjeta",
      outcomes: {
        upload: "Sube un currículum y mira lo que lee el software de selección",
        download: "Descarga un PDF limpio en {formats}",
        matches: "Tus {count} empleos más compatibles, buscados cada día",
        extension: "Tu compatibilidad en cualquier oferta de empleo, con Otto para Chrome",
        tailor: {
          one: "Otto corrige líneas y adapta tu currículum a {count} empleo al mes",
          other: "Otto corrige líneas y adapta tu currículum a {count} empleos al mes",
        },
        track: "Sigue todas tus postulaciones, con recordatorios de seguimiento",
      },
    },
    pro: {
      summary: "Todos los empleos compatibles, y formularios rellenados para ti.",
      lead: "Todo lo de Free, y además:",
      note: "Cancela cuando quieras desde tu cuenta",
      ai: {
        tailor: "Otto adapta tu currículum a cada empleo y escribe cartas de presentación",
      },
      tools: {
        apply:
          "Rellenar con Otto completa los formularios de postulación, y Redactar con Otto escribe las respuestas",
        links: "El enlace para postular de cada empleo",
        formats: "Los {formats} formatos, hasta {resumes} currículums y descargas en Word",
        jobs: "Todos los empleos compatibles entre {open} vacantes, con filtros y empleos guardados",
        jobsNoCount: "Vacantes que encajan con tu currículum, con filtros y empleos guardados",
      },
    },
    resumes: { one: "{count} currículum", other: "{count} currículums" },
    trackedApplications: {
      one: "{count} postulación en seguimiento",
      other: "{count} postulaciones en seguimiento",
    },
    limit: "{count} {label} {period}",
    quota: {
      free: "{resumes} · {fix} {fixLabel} · {tailor} {tailorLabel} {period} con Otto",
      paid: "{items} {period}",
      item: "{count} {label}",
      letters: "cartas y mensajes",
    },
  },
  faq: {
    trial: {
      question: "¿Cómo funciona la prueba de Pro?",
      answer:
        "Las cuentas nuevas pueden probar Pro durante {days} días, una vez por persona. Agregas una tarjeta al pagar y pagas {price} (más los impuestos que apliquen) cuando empieza la prueba. Cuando termina, Pro empieza a {priceLabel}. Cancela cuando quieras antes de que termine la prueba y no pagas nada más.",
    },
    free: {
      question: "¿Qué sigue siendo gratis?",
      answer:
        "Tus {matches} empleos más compatibles, tu compatibilidad en ofertas de empleo con Otto para Chrome, subir archivos con el lector básico, la vista del reclutador, editar y corregir a mano, {fix} correcciones de línea y {tailor} versiones adaptadas al mes con Otto, {resumes}, los formatos Classic y Compact, las descargas en PDF y hasta {applications} con recordatorios de seguimiento. Sin tarjeta y sin límite de tiempo. La lista completa de empleos compatibles con filtros, Rellenar con Otto y Redactar con Otto, más correcciones de línea y versiones adaptadas, el resto de la ayuda con IA de Otto, los demás formatos, hasta {proResumes} currículums, las descargas en Word y la verificación del permiso de trabajo vienen con Pro. Si termina un plan de pago, todo lo que creaste se queda: puedes seguir abriéndolo, editándolo y descargándolo.",
    },
    payments: {
      question: "¿Quién gestiona los pagos?",
      answer:
        "{merchant}, nuestro comerciante registrado (merchant of record). Procesa tu pago en su propia página de pago, te envía los recibos y gestiona el impuesto sobre las ventas o el IVA, y en el estado de cuenta de tu tarjeta el cargo aparece a su nombre, empezando con {prefix}. Nunca vemos el número completo de tu tarjeta.",
    },
    tax: {
      question: "¿Pagaré impuestos aparte?",
      answer:
        "Según dónde vivas, se puede agregar el impuesto sobre las ventas o el IVA al pagar. Los precios están en dólares estadounidenses, y tu banco puede convertirlos a tu moneda.",
    },
    cancel: {
      question: "¿Cómo cancelo?",
      answer:
        "Desde la página de tu cuenta, cuando quieras. Conservas tu plan hasta el final del período que pagaste, y no se te volverá a cobrar.",
    },
    refund: {
      question: "¿Puedo obtener un reembolso?",
      answer:
        "Las solicitudes de reembolso las gestiona {merchant}, nuestro comerciante registrado, según sus <link>términos para compradores</link>. También puedes cancelar cuando quieras desde la página de tu cuenta y no se te volverá a cobrar. Consulta nuestra <link>política de reembolsos</link>.",
    },
    limits: {
      question: "¿Cuáles son los límites?",
      free: "Free tiene {fix} {fixLabel} (la ayuda con el resumen profesional cuenta como una) y {tailor} {tailorLabel} al mes, que se reinician al inicio de cada mes, y ninguna otra ayuda con IA.",
      monthly:
        "Los límites de Pro se reinician cuando se renueva tu plan (en el plan de 3 meses, cada mes el día en que empezó): {list}.",
      monthlyItem: "{label}: {pro} en Pro",
      trial:
        "La prueba de Pro de {days} días tiene su propia asignación para toda la prueba: {list}.",
      trialItem: "{count} {label}",
      kept: "Currículums: {freeResumes} en Free, más tus versiones adaptadas; {proResumes} en Pro y en la prueba, contando las versiones adaptadas. Postulaciones en seguimiento: {freeApplications} en Free, {proApplications} en Pro y en la prueba.",
      uploads:
        "Subir archivos siempre funciona: en Free, o pasadas las lecturas con IA, los lee el lector básico.",
    },
    switch: {
      question: "¿Puedo cambiar cada cuánto pago?",
      answer:
        "No a mitad de un período. Cancela desde la página de tu cuenta y conservas Pro hasta el final del período que pagaste. Después elige 2 semanas, 1 mes o 3 meses en la página de precios. Todo lo que creaste se queda.",
    },
    cancelled: {
      question: "¿Qué pasa con mis currículums si cancelo?",
      answer: "Nada. Siguen siendo tuyos, y puedes seguir editándolos y descargándolos gratis.",
    },
    credit: {
      question: "¿Y si se me acaba antes de que se renueve mi plan?",
      answer:
        "En {pro} puedes agregar crédito de {min} a {maxUsd} cada vez, en dólares enteros, más los impuestos que apliquen. {buys}: {prices}. El crédito se usa solo cuando se agota la asignación de ese mes para la función, o cuando se agota el presupuesto de IA, a los precios vigentes en el momento de usarlo. Es prepago y no es reembolsable una vez usado, nunca vence mientras exista tu cuenta, solo funciona en un plan de pago (no en Free ni en la prueba) y se elimina si borras tu cuenta. Un saldo puede llegar hasta {balance}.",
    },
  },
} satisfies Translation<Messages["pricing"]>;
