import type { Messages } from "..";
import type { Translation } from "../../types";

// The Tools page, in Spanish.
export default {
  h1: "Herramientas gratis para buscar empleo",
  lede: "¿En qué necesitas ayuda? Estas {count} herramientas funcionan sin cuenta, salvo que una diga lo contrario.",
  find: "Busca una herramienta",
  findHint: "Busca una herramienta, como estafa o sueldo",
  kinds: "Tipos de herramientas",
  all: "Todas",
  found: {
    one: "{count} herramienta encontrada",
    other: "{count} herramientas encontradas",
  },
  start: "Empieza con una de estas",
  add: "Tú pones",
  get: "Recibes",
  none: "Ninguna herramienta coincide con «{words}».",
  noneIn: "Ninguna herramienta coincide con «{words}» en {kind}.",
  lookAll: "Buscar en todas",
  tryThese: "Prueba con una de estas palabras:",
  try: {
    resume: "currículum",
    pay: "sueldo",
    letter: "carta",
    scam: "estafa",
  },
  showAll: "Ver las {count} herramientas",
  note: {
    account: "Cuenta gratis",
    accountPro: "Cuenta gratis, más con Pro",
    pro: "Gratis, más con Pro",
  },
  group: {
    resume: {
      short: "Mi currículum",
      title: "Prepara tu currículum",
    },
    job: {
      short: "Una oferta",
      title: "Revisa una oferta o una empresa",
    },
    pay: {
      short: "Mi sueldo",
      title: "Conoce tu sueldo",
    },
    apply: {
      short: "Postularme",
      title: "Postúlate y haz seguimiento",
    },
    leave: {
      short: "Dejar mi trabajo",
      title: "Renuncia en buenos términos",
    },
  },
  tools: {
    resumeChecker: {
      name: "Revisor de currículum",
      text: "Sube tu currículum. Mira el texto que lee el software de selección y qué corregir.",
      find: "ats cv hoja de vida puntuación analizar",
    },
    lineChecker: {
      name: "Revisor de líneas del currículum",
      text: "Pega tus líneas. Mira cuáles son débiles, vagas o demasiado largas.",
      find: "viñetas cv frase gramática",
    },
    aiCheck: {
      name: "¿Mi currículum suena a IA?",
      text: "Pega tu currículum. Mira qué suena escrito por un chatbot.",
      find: "chatgpt detector cv robot",
    },
    resumeBuilder: {
      name: "Creador de currículum",
      text: "Empieza con un archivo o una página en blanco. Descarga un PDF limpio.",
      find: "cv hacer crear escribir nuevo",
    },
    resumeTemplates: {
      name: "Plantillas de currículum",
      text: "Elige un formato. Pon en él tu currículum y descarga un PDF.",
      find: "cv diseño formato",
    },
    resumeExamples: {
      name: "Ejemplos de currículum",
      text: "Elige tu tipo de trabajo. Lee un currículum completo y úsalo como punto de partida.",
      find: "cv muestra modelo ideas",
    },
    jobMatch: {
      name: "Verificación de compatibilidad",
      text: "Pega tu currículum y una oferta. Mira qué habilidades coinciden.",
      find: "palabras clave ats encaje puntuación cv",
    },
    scamCheck: {
      name: "¿Esta oferta es una estafa?",
      text: "Pega una oferta o un mensaje. Mira las señales de alerta de los empleos falsos.",
      find: "falsa fraude reclutador telegram whatsapp segura",
    },
    jobPostChecker: {
      name: "Revisor de ofertas de empleo",
      text: "Pega una oferta. Mira cómo se compara con ofertas abiertas parecidas.",
      find: "requisitos experiencia descripción",
    },
    whoIsHiring: {
      name: "Quién contrata",
      text: "Di un puesto o una habilidad en Claude o ChatGPT. Mira quién contrata.",
      find: "empresas empleadores",
    },
    salaries: {
      name: "Sueldos por puesto",
      text: "Elige puesto, nivel y país. Mira cuánto pagan los empleos abiertos.",
      find: "salario pago comparar dinero",
    },
    salaryCalculator: {
      name: "Calculadora de sueldo a pago por hora",
      text: "Escribe tu sueldo. Míralo por hora, día, semana, mes y año.",
      find: "salario semanal mensual convertir dinero",
    },
    extension: {
      name: "Otto para Chrome",
      text: "Abre una oferta. Mira ahí tu compatibilidad. Con Pro, llena el formulario.",
      find: "extensión navegador autocompletar formulario",
    },
    tracker: {
      name: "Seguimiento de postulaciones",
      text: "Agrega los empleos a los que te postulaste. Míralos todos en un tablero.",
      find: "hoja de cálculo estado lista organizar",
    },
    interviewEmails: {
      name: "Correos tras una entrevista",
      text: "Completa unos datos. Copia un agradecimiento, un seguimiento o una consulta.",
      find: "carta mensaje reclutador agradecer",
    },
    aiApps: {
      name: "Buscar empleo en Claude y ChatGPT",
      text: "Agrega Otto Jobs a tu app de IA. Pídele empleos abiertos.",
      find: "mcp conector asistente",
    },
    resignationLetter: {
      name: "Carta de renuncia",
      text: "Completa unos datos. Copia una carta breve y cordial.",
      find: "dejar dimisión irme correo",
    },
    twoWeeksNotice: {
      name: "Carta de renuncia con dos semanas de aviso",
      text: "Completa unos datos. Copia una carta que avisa con dos semanas.",
      find: "renuncia dimisión dejar correo",
    },
    noticePeriod: {
      name: "Calculadora de preaviso",
      text: "Escribe el día en que renuncias. Mira tu último día de trabajo.",
      find: "renuncia dejar fecha",
    },
  },
  lead: {
    resumeChecker: {
      add: "Tu currículum, en PDF o Word",
      get: "13 revisiones, qué corregir y el texto que lee el software de selección",
      action: "Revisar mi currículum",
    },
    jobMatch: {
      add: "Tu currículum y una oferta",
      get: "Una puntuación sobre 100 y las habilidades que puedes agregar",
      action: "Ver mi compatibilidad",
    },
    scamCheck: {
      add: "Una oferta, una propuesta o un mensaje",
      get: "Sus señales de alerta y qué comprobar después",
      action: "Comprobar si es estafa",
    },
  },
  preview: {
    resume: {
      readable: "El texto se puede leer",
      email: "Correo encontrado",
      column: "Una sola columna",
      short: "Muy poco texto",
    },
    match: {
      score: "<b>{score}</b> sobre 100",
      must: "Habilidades clave",
      found: "{count} de {total}",
      add: "Agrega Copywriting, si lo has usado",
    },
    scam: {
      text: "Estás contratado, <b>sin entrevista</b>. Escribe a nuestro gerente de RR. HH. <b>por Telegram</b>. Te <b>enviaremos un cheque</b> para comprar el equipo.",
      flags: "3 señales de alerta",
    },
  },
  ai: {
    pick: "Tu app",
    copy: "Copiar",
    copied: "Copiado",
    cantCopy: "No se pudo copiar",
    selectText: "Selecciona el texto del cuadro y cópialo desde ahí.",
    example: "Un ejemplo",
    ask: "Busca empleos remotos de enfermería en México",
    answer: "Aquí tienes 3 empleos abiertos.",
    place: "Remoto, México",
    open: "Abrir el empleo",
    jobs: {
      one: "Enfermera general",
      two: "Enfermera de telesalud",
      three: "Gestora de casos",
    },
  },
} satisfies Translation<Messages["boardTools"]>;
