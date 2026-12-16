import type { Messages } from "..";
import type { Translation } from "../../types";

// The home page's hero, product window, open-jobs strip and Works-with marquee, in Spanish.
export default {
  announce: {
    tag: "Nuevo",
    text: "<b>Desliza</b> entre tus empleos compatibles",
  },
  title: { line1: "Encontrar empleo,", line2: "por fin divertido." },
  sub: "Desliza a la derecha los empleos que encajan con tu currículum. Otto adapta tu currículum y tu carta de presentación para cada sí, y rellena la solicitud. <b>Decides cada empleo en segundos.</b>",
  cta: {
    add: "Añadir mi currículum",
    continueWith: "Seguir con {title}",
    extension: "Instalar la extensión de Chrome",
  },
  assure: {
    card: "Sin tarjeta",
    direct: "Vacantes directas de las páginas de empleo de las empresas",
    submit: "Tú siempre pulsas Enviar",
    mcp: "Funciona en Claude y ChatGPT (MCP)",
  },
  tabs: {
    label: "Mira a Otto en acción",
    long: { jobs: "Empleos para ti", chrome: "Otto para Chrome" },
    short: { jobs: "Empleos", chrome: "Chrome" },
  },
  sample: {
    data: "Datos de ejemplo",
    tag: "Ejemplo",
    site: "Sitio de ejemplo",
    form: "Formulario de ejemplo",
  },
  // The app's own sidebar words (dashboard nav), so the sample screens match the app.
  app: {
    newResume: "Nuevo currículum",
    nav: {
      home: "Inicio",
      resumes: "Currículums",
      jobs: "Empleos",
      applications: "Postulaciones",
    },
  },
  jobs: {
    northwind: {
      title: "Diseñador de producto sénior",
      place: "Londres · Híbrido",
      why: "Pide sistemas de diseño, como tu último puesto.",
    },
    fabrikam: {
      title: "Diseñador de producto, Pagos",
      place: "Remoto (Reino Unido)",
      why: "El mismo tipo de puesto que el tuyo.",
    },
    tailspin: {
      title: "Diseñador UX, Crecimiento",
      place: "Londres · Presencial",
      why: "Busca investigación de usuarios, que tu currículum muestra.",
    },
  },
  match: {
    strong: "Coincidencia fuerte",
    good: "Buena coincidencia",
  },
  jobsView: {
    sr: "Ejemplo de la página de empleos de Otto: ofertas ordenadas según el currículum, cada una con el motivo por el que encaja, en una lista junto a un mapa.",
    eyebrow: "Tus coincidencias",
    open: "{count} vacantes abiertas",
    updated: "actualizado el {date}",
    ranked: "Ordenadas según tu currículum",
    title: "Empleos",
    lede: "Ofertas abiertas de las páginas de empleo de las empresas, ordenadas según cuánto encaja cada una con tu currículum.",
    cards: "Tarjetas",
    swipe: {
      sr: "Tarjetas de ejemplo: tres empleos de ejemplo para pasar o guardar, uno a uno.",
      hint: "Arrastra la tarjeta o toca un botón.",
      pass: "Pasar",
      save: "Guardar",
      stampYes: "ME INTERESA",
      stampNo: "PASO",
      picks: "Tus elegidos",
      picksEmpty: "Desliza a la derecha y el empleo llega aquí, listo para adaptar.",
      done: "Ese es el ejemplo. Sube tu currículum para deslizar tus empleos reales.",
      again: "Volver a empezar",
      left: "Quedan {count}",
    },
    map: "Mapa",
    found: "<b>Encontré 6 ofertas que encajan con tu currículum.</b> 6 son nuevas hoy.",
    looking: "Buscas:",
    chips: {
      level: "Sénior",
      field: "Diseñador de producto",
      place: "Londres o remoto",
    },
    tailor: "Adaptar mi currículum",
    save: "Guardar",
  },
  chrome: {
    sr: "Ejemplo de formulario de empleo en {site}, rellenado por Otto para Chrome con un currículum adaptado y respuestas guardadas. La pregunta del visado te espera a ti, y Otto nunca pulsa Enviar.",
    nav: { careers: "Empleo", teams: "Equipos", life: "La vida en {company}" },
    kicker: "Diseño · Londres · Híbrido",
    apply: "Postúlate ahora",
    fields: {
      name: "Nombre completo",
      email: "Correo electrónico",
      resume: "Currículum",
      visa: "¿Necesitas visado para trabajar en el Reino Unido?",
      select: "Selecciona…",
      why: "¿Por qué quieres trabajar aquí?",
    },
    needs: "Te necesita",
    answer:
      "Mi trabajo en el checkout de {before} trataba de sistemas de diseño que escalan, y ese es el trabajo para el que contrata {company}",
    fromSaved: "De tus respuestas guardadas",
    submit: "Enviar postulación",
    onlyYou: "Solo tú pulsas esto",
    filling: "<b>Rellenando este formulario.</b> Revisa cada respuesta antes de enviar.",
    steps: {
      contact: "Datos de contacto",
      resume: "Currículum adaptado",
      links: "Enlaces",
      answers: "Respuestas guardadas",
      visa: "Pregunta del visado",
      review: "Tu revisión",
    },
    never: "<b>Otto nunca pulsa Enviar.</b> Se detiene aquí y te espera.",
  },
  phone: {
    jobs: {
      sr: "Ejemplo de la página de empleos de Otto: ofertas ordenadas según el currículum, cada una con el motivo por el que encaja.",
    },
    chrome: {
      sr: "Ejemplo de formulario de empleo en {site}, rellenado por Otto para Chrome. La pregunta del visado te espera a ti, y solo tú pulsas Enviar.",
      lede: "<b>Rellenado por Otto.</b> Solo tú pulsas Enviar.",
      why: "Por qué {company}",
      saved: "Respuesta guardada",
    },
  },
  proof: {
    region: "Vacantes abiertas y dónde funciona Otto",
    label: "Vacantes abiertas que Otto puede ordenar para ti",
    count: "{count} vacantes abiertas",
    source: "De nuestra lista de empleos",
    updated: "· actualizado el {date}",
    worksWith: "Funciona con",
    fillsOn: "Rellena formularios en",
    findFrom: "Busca empleos desde",
  },
  promises: {
    submit: {
      title: "Tú pulsas Enviar.",
      text: "Otto rellena formularios y redacta notas. No sale nada hasta que tú lo envías.",
    },
    deleted: {
      title: "Se lee y se borra.",
      text: "La revisión gratis lee tu archivo y luego lo borra.",
    },
    numbers: {
      title: "Sin cifras inventadas.",
      text: "Cuando una línea necesita una cifra, Otto te pide la real.",
    },
  },
  marquee: {
    lead: {
      sites: "Otto funciona en <b>los portales de empleo que ya usas</b>",
      apps: "y dentro de <b>las apps de IA con las que chateas</b>.",
    },
    label: "Sitios y apps con los que funciona Otto",
    kinds: {
      fills: "Rellena formularios",
      inside: "Funciona dentro",
      matches: "Muestra vacantes",
      source: "Fuente de empleos",
    },
  },
} satisfies Translation<Messages["homeHero"]>;
