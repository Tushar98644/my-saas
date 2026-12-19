import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  signOff: "{mascot}, de {brand}",
  linkLine: "{label}: {url}",
  unsubscribe: "Cancelar suscripción",
  unsubscribeLine: "Cancela la suscripción con un clic: {url}",
  emailSettings: "Ajustes de correo",
  signInCode: {
    subject: "Tu código de Otto Sensei: {token}",
    lead: "Tu código de Otto Sensei es",
    expires: "Vence en 10 minutos.",
    ignore: "Si no lo pediste, puedes ignorar este correo.",
  },
  trialEnding: {
    subject: "Tu prueba de {plan} termina el {day}",
    at: "{day} a las {time}",
    price: { "2week": "{price}/2 semanas", month: "{price} al mes", "3month": "{price}/3 meses" },
    lead: "Un aviso rápido: tu prueba de {plan} termina el {when}.",
    charge:
      "Después, {plan} cuesta {price} (en dólares estadounidenses, más el impuesto sobre las ventas o IVA de donde vives) hasta que canceles. Si quieres quedarte con {plan}, no tienes que hacer nada.",
    cancel:
      "Si no quieres continuar, puedes cancelar cuando quieras antes de esa fecha desde la página de tu cuenta, y no se te cobrará nada más.",
    account: "Tu cuenta",
    button: "Ir a tu cuenta",
    footer:
      "Recibes este correo porque tu prueba de {plan} está por terminar. Es un aviso de facturación, así que llega aunque hayas desactivado los correos de recordatorio.",
  },
  processorNotice: {
    subject: "Dodo Payments recibe los pagos de {brand} desde el {day}",
    intro:
      "Un aviso breve sobre pagos: Dodo Payments ahora gestiona el pago de {brand} en lugar de Paddle, y recibe pagos reales desde el {day}.",
    reseller:
      "Dodo Payments es nuestro revendedor en línea y comerciante registrado (merchant of record). Cobra el pago cuando compras un plan y se encarga de los recibos, el impuesto sobre las ventas o IVA, los reembolsos y el soporte de facturación.",
    data: "Cuando inicias un pago, enviamos a Dodo Payments el correo de tu cuenta, nuestro identificador aleatorio de tu cuenta y el plan que eliges, los mismos datos que recibía Paddle. Dodo Payments trata tus datos de pago según su propia política de privacidad.",
    nothing:
      "No tienes que hacer nada. Todo lo que creaste en {brand} queda como está, y nuestros precios no cambian.",
    updated:
      "Actualizamos nuestros términos, la política de privacidad y la página de reembolsos para reflejarlo:",
    terms: "Términos",
    privacy: "Política de privacidad",
    refunds: "Reembolsos",
    questions: "¿Preguntas? Escribe a {email}.",
    footer:
      "Recibes este correo porque tienes una cuenta de {brand}. Es un aviso único sobre un cambio en nuestros términos y política de privacidad, así que llega aunque tengas desactivados otros correos.",
  },
  unsubscribePage: {
    title: "Cancelar suscripción",
    invalid: "Ese enlace ya no es válido. Otto ya no envía estos correos.",
    failed: "No se pudieron desactivar esos correos. Inténtalo de nuevo.",
    lists: {
      reminders: {
        name: "Correos de recordatorio de seguimiento",
        ask: "¿Desactivar los correos de recordatorio de seguimiento? Tus fechas de seguimiento siguen en tu tablero de postulaciones.",
        press: "Desactivar los correos de recordatorio",
        done: "Listo. Ya no recibirás correos de recordatorio de seguimiento. Tus fechas de seguimiento siguen en tu tablero de postulaciones.",
      },
      jobs: {
        name: "El correo semanal de empleos",
        ask: "¿Detener el correo semanal sobre empleos nuevos que coinciden con tu currículum? La pestaña Empleos los sigue mostrando.",
        press: "Detener el correo semanal",
        done: "Listo. Ya no recibirás el correo semanal de empleos. Las coincidencias nuevas aparecen en la pestaña Empleos.",
      },
      tips: {
        name: "Consejos y recordatorios",
        ask: "¿Detener los correos de consejos y recordatorios, como el aviso cuando vuelven las correcciones de línea de Free? Los avisos de facturación de una prueba siguen llegando.",
        press: "Detener consejos y recordatorios",
        done: "Listo. Ya no recibirás correos de consejos y recordatorios.",
      },
      views: {
        name: "Correos de visitas",
        ask: "¿Detener los correos de visitas? Otto ya no los envía.",
        press: "Detener los correos de visitas",
        done: "Listo. Ya no recibirás correos de visitas.",
      },
      career: {
        name: "Correos del diario de carrera",
        ask: "¿Detener los correos del diario de carrera? Otto ya no los envía.",
        press: "Detener los correos del diario",
        done: "Listo. No recibirás correos del diario de carrera.",
      },
      updates: {
        name: "Correos de coincidencias",
        ask: "¿Dejar de recibir el correo semanal de coincidencias y los avisos ocasionales de Otto? Tus coincidencias siguen en Empleos.",
        press: "Dejar de recibirlos",
        done: "Listo. Ya no recibirás estos correos. Puedes volver a activarlos en los ajustes de tu cuenta.",
      },
    },
  },
  // The optional emails, only for accounts that opted in (lib/notifications/updates-emails.ts).
  updates: {
    reason: "Te llega porque pediste a {brand} que te enviara coincidencias nuevas.",
    trial: "Prueba Pro por {price} durante {days} días",
    weekly: {
      subject: {
        one: "Un empleo nuevo encaja contigo esta semana",
        other: "{count} empleos nuevos encajan contigo esta semana",
      },
      lead: {
        one: "Un empleo publicado esta semana encaja con tu currículum.",
        other: "{count} empleos publicados esta semana encajan con tu currículum.",
      },
      closest: { one: "Este es el más cercano.", other: "Estos son los {count} más cercanos." },
      more: {
        one: "+{count} coincidencia más en Pro.",
        other: "+{count} coincidencias más en Pro.",
      },
      tailor: "Adapta tu currículum",
      post: "Ver la oferta",
      remote: "Remoto",
      button: "Ver tus coincidencias",
    },
    january: {
      subject: "Enero es la semana con más búsquedas de empleo",
      lead: "Después de las fiestas se reactiva la contratación, y esta es la semana en que más gente empieza a buscar.",
      here: "Estas son tus coincidencias más cercanas ahora mismo.",
      none: "Abre Empleos para ver qué encaja hoy con tu currículum.",
      button: "Ver tus coincidencias",
    },
  },
  jobs: {
    title: {
      one: "{count} coincidencia nueva esta semana",
      other: "{count} coincidencias nuevas esta semana",
    },
    job: "{title} en {company}",
    andMore: "{names} y {count} más.",
    pair: "{first} y {second}.",
    single: "{name}.",
    free: "En Free, Empleos muestra tus coincidencias más cercanas.",
    alert: {
      one: "{count} empleo nuevo para «{name}»",
      other: "{count} empleos nuevos para «{name}»",
    },
  },
  companyAlerts: {
    confirm: {
      subject: "Confirma tus emails de empleos en {company}",
      lead: "Pulsa el botón y te escribiremos cuando {company} publique empleos nuevos, como máximo una vez al día.",
      ignore: "¿No lo pediste tú? Ignora este email y no te llegará nada más.",
      button: "Confirmar",
      reason:
        "Te llega porque alguien escribió esta dirección en la página de empleos de {company} de {brand}.",
    },
    digest: {
      subject: {
        one: "{count} empleo nuevo en {company}",
        other: "{count} empleos nuevos en {company}",
      },
      subjectMany: {
        one: "{count} empleo nuevo en empresas que sigues",
        other: "{count} empleos nuevos en empresas que sigues",
      },
      lead: "Nuevos desde el último email. Mira cuánto encaja tu currículum antes de postularte.",
      match: "Ver si encajas",
      post: "Ver la oferta",
      remote: "Remoto",
      button: "Ver todos los empleos de {company}",
      reason:
        "Te llega porque pediste a {brand} que te enviara los empleos nuevos de estas empresas.",
    },
    page: {
      confirmTitle: "Confirmar emails de empleos",
      confirmAsk:
        "¿Quieres un email cuando {company} publique empleos nuevos, como máximo uno al día?",
      confirmPress: "Sí, avísame",
      confirmDone: "Listo. Te escribiremos cuando {company} publique empleos nuevos.",
      stopTitle: "Dejar de recibir emails de empleos",
      stopAsk: "¿Dejar de enviar a esta dirección todos los emails de empleos de empresas?",
      stopPress: "Darme de baja",
      stopDone: "Listo. No te enviaremos más emails de empleos de empresas.",
      invalid: "Ese enlace ya no es válido.",
      failed: "Algo salió mal. Inténtalo de nuevo.",
    },
  },
} satisfies Translation<Messages["emails"]>;
