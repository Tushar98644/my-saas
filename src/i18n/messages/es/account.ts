import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  meta: { title: "Cuenta" },
  heading: "Tu cuenta",
  skeleton: {
    loading: "Cargando tu cuenta…",
    stillLoading: "¿Sigue cargando?",
    reload: "Recarga la página",
  },
  tryAgain: "Intentar de nuevo",
  checkConnection: "Revisa tu conexión y vuelve a intentarlo.",
  saveFailed: "No se pudo guardar",
  copied: "Copiado",
  view: {
    loadFailed: "No se pudo cargar tu cuenta",
    settingUp: "Preparando tu plan {plan}",
    settingUpNew: "Preparando tu nuevo plan",
    checkout: "Llevándote al pago de {plan}",
    signIn: "Iniciar sesión",
  },
  arrival: {
    thanks: "¡Gracias por mejorar tu plan!",
    thanksDetail: "Tu nuevo plan puede tardar un minuto en aparecer.",
    cancelled: "Pago cancelado",
    nothingCharged: "No se cobró nada.",
    credit: "¡Gracias! Tu crédito está en camino.",
    creditDetail: "Puede tardar un minuto en aparecer aquí.",
    goBack: "Volver",
    testMode: "Modo de prueba: volviste a Free.",
  },
  tabs: {
    label: "Cuenta",
    plan: "Plan y pagos",
    preferences: "Preferencias",
    profile: "Perfil",
    // Under each tab's name in the side menu, from lg up.
    about: {
      plan: "Tu plan, tu uso y tus pagos",
      preferences: "Búsqueda de empleo y correos",
      profile: "Tus datos e información",
    },
  },
  plan: {
    eyebrow: "Tu plan",
    srTitle: "Tu plan: ",
    pills: {
      current: "Plan actual",
      failed: "Pago fallido",
      ends: "Termina el {day}",
      trialLeft: "Prueba · {left}",
      trial: "Prueba",
      active: "Activo",
      setToEnd: "Programado para terminar",
    },
    endsToday: "termina hoy",
    daysLeft: { one: "queda {count} día", other: "quedan {count} días" },
    per: { "2week": "/2 semanas", month: "/mes", "3month": "/3 meses" },
    nothingMore: "Nada más que pagar",
    from: "desde el {day}",
    until: "hasta el {day}",
    renews: "se renueva el {day}",
    heldTitle: "Tu último pago no se procesó",
    heldDetail: "Por ahora estás en Free. Actualiza tu tarjeta para recuperar tu plan.",
    held: "{title}. {detail}",
    free: "Free incluye {fixes} correcciones de línea y {tailors} versiones adaptadas al mes.",
    tryPro: "Prueba {pro}: {trial}",
    trialSentence: {
      month: "{price} por {days} días, luego {plan} al mes.",
    },
    trialEnding: "Tu prueba termina el {day} y {name} no empezará, así que no pagarás nada más.",
    trialStarts: {
      "2week":
        "Pagaste {trial} por la prueba. El {day}, {name} empieza a {price} cada 2 semanas. Te avisamos el día anterior.",
      month:
        "Pagaste {trial} por la prueba. El {day}, {name} empieza a {price} al mes. Te avisamos el día anterior.",
      "3month":
        "Pagaste {trial} por la prueba. El {day}, {name} empieza a {price} cada 3 meses. Te avisamos el día anterior.",
    },
    endsOn:
      "Tu plan termina el {day} y tu cuenta pasa a Free en ese momento. No se te volverá a cobrar.",
    setToEnd:
      "Tu plan está programado para terminar y tu cuenta pasará a Free en ese momento. No se te volverá a cobrar.",
    renewsOn: {
      "2week":
        "Tu plan se renueva el {day} a {price} cada 2 semanas. Cancela cuando quieras antes de esa fecha.",
      month:
        "Tu plan se renueva el {day} a {price} al mes. Cancela cuando quieras antes de esa fecha.",
      "3month":
        "Tu plan se renueva el {day} a {price} cada 3 meses. Cancela cuando quieras antes de esa fecha.",
    },
    renewsEach: {
      "2week": "Tu plan se renueva cada 2 semanas a {price}. Cancela cuando quieras.",
      month: "Tu plan se renueva cada mes a {price} al mes. Cancela cuando quieras.",
      "3month": "Tu plan se renueva cada 3 meses a {price}. Cancela cuando quieras.",
    },
    longer: "Paga cada 3 meses: {price} por 3 meses.",
    longerSaves: "Paga cada 3 meses: {price}, {saved} menos que pagar mes a mes.",
    how: {
      trial:
        "Un plan no puede cambiar de duración a mitad de período. Cancela tu prueba y, cuando termine, elige 3 meses en la página de precios.",
      trialBefore:
        "Un plan no puede cambiar de duración a mitad de período. Cancela tu prueba antes del {day} y, cuando termine, elige 3 meses en la página de precios.",
      paid: "Un plan no puede cambiar de duración a mitad de período. Cancela y, cuando termine tu período actual, elige 3 meses en la página de precios.",
      paidBefore:
        "Un plan no puede cambiar de duración a mitad de período. Cancela antes del {day} y, cuando termine tu período actual, elige 3 meses en la página de precios.",
    },
    updateCard: "Actualizar tarjeta",
    howToSwitch: "Cómo cambiar",
    testMode: "Modo de prueba",
    testModeLine: "Cancelar o actualizar tu tarjeta te devuelve a Free.",
    compare: "Comparar planes",
    tryFor: "Prueba {plan} por {price}",
    upgradeTo: "Mejorar a {plan}",
    resumeTrial: "Reanudar la prueba",
    resumePlan: "Reanudar el plan",
    change: "Cambiar de plan",
    cancelTrial: "Cancelar la prueba",
    cancelPlan: "Cancelar el plan",
  },
  usage: {
    title: "Uso",
    meters: {
      tailor: "Versiones adaptadas",
      letter: "Cartas y respuestas",
      fix: "Correcciones de línea",
      import: "Lecturas de currículum con IA",
      draft: "Borradores con Otto",
    },
    trialEnds: "Esta prueba · termina el {day}",
    trial: "Esta prueba",
    monthResets: "Este mes · se reinicia el {day}",
    month: "Este mes",
    allUsed: "Todo usado por ahora.",
    allUsedTrial: "Todo usado. Tendrás más cuando termine la prueba, el {day}.",
    allUsedOn: "Todo usado. Tendrás más el {day}.",
    used: "{used} de {limit} usados",
    of: "de {limit}",
    proOnly: "Las cartas, las lecturas de currículum con IA y más adaptaciones vienen con {pro}.",
    hideRest: "Ocultar los demás límites",
    showRest: "Mostrar todos los límites",
    basicReader:
      "Las cargas siguen funcionando después de las lecturas con IA, con el lector básico.",
  },
  credit: {
    title: "Crédito",
    neverExpires: "No vence",
    about: {
      one: "aproximadamente {count} versión adaptada",
      other: "aproximadamente {count} versiones adaptadas",
    },
    none: "Aún no tienes crédito",
    usable: "Solo se usa cuando se agota lo incluido en tu plan este mes.",
    waits:
      "El crédito funciona en {pro}, una vez que termine cualquier prueba. Tu saldo espera hasta entonces.",
    add: "Agregar crédito",
    buys: "{price} = {list}",
    or: "{list} o {last}",
    from: "{buys}. Desde {min}, en dólares enteros.",
    hideHistory: "Ocultar el historial de crédito",
    showHistory: "Mostrar el historial de crédito",
    historyFailed: "No se pudo cargar tu historial de crédito",
    nothing: "Aún no hay nada.",
    added: "Crédito agregado",
    takenBack: "Crédito retirado tras un reembolso",
    aiHelp: "Ayuda de IA",
    labels: {
      tailor: { one: "{count} versión adaptada", other: "{count} versiones adaptadas" },
      letter: { one: "{count} carta", other: "{count} cartas" },
      fix: { one: "{count} corrección de línea", other: "{count} correcciones de línea" },
      import: {
        one: "{count} lectura de currículum con IA",
        other: "{count} lecturas de currículum con IA",
      },
      draft: { one: "{count} borrador con Otto", other: "{count} borradores con Otto" },
    },
  },
  payment: {
    title: "Método de pago",
    ending: "{brand} terminada en {last4}",
    expires: "Vence {date}",
    lastCard: "La tarjeta de tu último pago",
    keptBy: "Dodo Payments guarda tu tarjeta.",
    merchant:
      "Facturado por Dodo Payments, nuestro comerciante registrado. Los cargos aparecen como DODOPAY en tu estado de cuenta.",
  },
  history: {
    title: "Historial de facturación",
    loadFailed: "No se pudieron cargar tus pagos",
    none: "Aún no hay pagos.",
    date: "Fecha",
    item: "Concepto",
    amount: "Monto",
    status: "Estado",
    invoice: "Factura",
    plusTax: "más impuestos, si aplican",
    invoiceFailed: "No se pudo descargar esa factura",
    download: "Descargar la factura de {item}, {date}",
    statuses: {
      paid: "Pagado",
      processing: "En proceso",
      failed: "Fallido",
      refunded: "Reembolsado",
      upcoming: "Próximo",
    },
  },
  status: {
    pickUp: "Seguir donde lo dejaste",
    dashboard: "Ir a tu panel",
    stillShowing: "¿Sigue apareciendo {plan}?",
    checkAgain: "Volver a comprobar",
    slowFree:
      "Los pagos pueden tardar unos minutos en llegarnos. Vuelve a comprobar en un rato o escribe a <link>{email}</link>.",
    slowPaid:
      "Los pagos pueden tardar unos minutos en llegarnos, así que vuelve a comprobar en un rato. Si rechazaron tu tarjeta, sigues en {plan}: actualiza tu tarjeta abajo y vuelve a intentarlo, o escribe a <link>{email}</link>.",
    finishing: "Terminando la mejora de tu plan",
    finishingDetail:
      "Tu nuevo plan puede tardar un minuto en aparecer. Esta página vuelve a comprobar sola.",
  },
  preferences: {
    jobSearch: "Búsqueda de empleo",
    jobSearchIntro:
      "Dónde puedes trabajar y qué estás buscando, para que Empleos muestre primero las ofertas adecuadas.",
  },
  work: {
    title: "Dónde puedes trabajar",
    intro:
      "Dónde vives, tu zona horaria y tus necesidades de visa. Empleos marca las ofertas que dicen que no pueden contratarte y puede ocultarlas. Solo tú puedes ver esto.",
    loadFailed: "No se pudo cargar tu perfil laboral",
  },
  lookingFor: {
    title: "Lo que buscas",
    intro:
      "El puesto, el nivel y el lugar que Empleos pone primero. Se deduce de tu currículum hasta que elijas.",
    loadFailed: "No se pudo cargar lo que buscas",
    change: "Toca una parte para cambiarla. Se guarda solo.",
    pick: "Toca una parte para elegir un puesto y un nivel. Se guarda solo.",
  },
  // The switch for optional emails, in the Reminders group (components/notifications/email-updates.tsx).
  emailUpdates: {
    label: "Envíame coincidencias nuevas cada semana",
    hint: "Coincidencias nuevas los lunes y algún consejo ocasional, como el de enero. Puedes darte de baja aquí o desde cualquier correo.",
    on: "Los correos de coincidencias están activados.",
    off: "Los correos de coincidencias están desactivados.",
  },
  profile: {
    title: "Correo e inicio de sesión",
    google:
      "Inicias sesión con Google o con un código de 6 dígitos enviado a este correo. Sin contraseña.",
    code: "Inicias sesión con un código de 6 dígitos enviado a este correo. Sin contraseña.",
    signOut: "Cerrar sesión",
    signOutFailed: "No se pudo cerrar tu sesión",
    signedOut: "Cerraste sesión.",
  },
  data: {
    title: "Tus datos",
    intro:
      "Un archivo ZIP con los currículums guardados en tu cuenta, tus cartas, respuestas y mensajes, y los empleos que sigues.",
    download: "Descargar mis datos",
    failed: "No se pudieron descargar tus datos",
  },
  deleteAccount: {
    title: "Eliminar cuenta",
    intro: "Elimina tu cuenta y todo lo guardado en ella. No se puede deshacer.",
    alsoCancels: "Esto también cancela tu plan.",
    downloadFirst: "Descarga tus datos antes si quieres conservarlos.",
    failed: "No se pudo eliminar tu cuenta",
    dialogTitle: "¿Eliminar tu cuenta?",
    dialogIntro:
      "Esto elimina tu cuenta, los currículums respaldados en ella y tu historial de uso. No se puede deshacer.",
    cancel: "Cancelar",
    cancelsPlan: "Esto también cancela tu plan",
    endsNow: "Tu plan de pago termina de inmediato y no se te volverá a cobrar.",
    credit: "Tu crédito de {credit} se elimina con ella y no se podrá volver a usar.",
    browser: "Los currículums guardados en este navegador también se borran.",
    word: "ELIMINAR",
    type: "Escribe <b>{word}</b> para confirmar",
  },
  extension: {
    title: "Extensión de Chrome",
    connected:
      "Conectada desde el {date}. Compara las ofertas de empleo con tu currículum en la misma página y las guarda en tu tablero.",
    connectedIn:
      "Conectada en {count} navegadores desde el {date}. Compara las ofertas de empleo con tu currículum en la misma página y las guarda en tu tablero.",
    pitch:
      "Mira cómo encaja tu currículum con cualquier oferta de empleo, guarda empleos en tu tablero y completa postulaciones en un clic.",
    disconnected: "Otto para Chrome está desconectado",
    everyBrowser: "En todos los navegadores donde estaba.",
    disconnectFailed: "No se pudo desconectar",
    disconnect: "Desconectar",
    soon: "Muy pronto",
    soonStore: "Muy pronto en Chrome Web Store.",
    add: "Agregar a Chrome",
    connect: {
      meta: "Conecta la extensión de Otto",
      title: "Conecta la extensión de Otto",
      doneTitle: "Otto ya está en tu búsqueda de empleo",
      intro:
        "Un toque vincula la extensión a tu cuenta, para que la insignia compare las ofertas con tu currículum.",
      doneIntro:
        "Abre cualquier oferta de empleo. La insignia de Otto te muestra cómo encaja tu currículum, y si puedes aceptar el empleo, antes de que leas una palabra.",
      checkingAccount: "Revisando tu cuenta",
      looking: "Buscando la extensión",
      connecting: "Conectando",
      missing: "La extensión de Otto todavía no está en este navegador",
      added: "Ya la agregué",
      missingStore:
        "Agrega la extensión a Chrome y vuelve a esta pestaña. Si acabas de agregarla, recarga esta página.",
      missingSoon:
        "Otto para Chrome llega muy pronto a Chrome Web Store. Si ya la tienes, recarga esta página.",
      failed: "No se pudo conectar",
      tryAgain: "Intentar de nuevo",
      connectedAs: "Conectado como {email}",
      steps: {
        open: { title: "Abre una oferta", text: "La insignia de Otto te muestra tu encaje sola." },
        fill: {
          title: "Empieza la solicitud",
          text: "Pulsa Rellenar con Otto (Pro). Tus datos y tu currículum entran solos.",
        },
        send: { title: "Revisa y envía", text: "Lee cada respuesta y pulsa Enviar tú." },
      },
      allSites: {
        title: "Deja que Otto se abra solo en cualquier web de empleo",
        text: "Un clic en una ventanita de Otto. Después Otto aparece en las ofertas de cualquier web y no molesta en las demás.",
        button: "Activar",
        on: "Otto se abre solo en cualquier web de empleo.",
      },
      matches: "Ver tus empleos",
      close: "Cerrar esta pestaña",
    },
  },
} satisfies Translation<Messages["account"]>;
