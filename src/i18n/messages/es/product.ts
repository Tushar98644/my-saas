import type { Messages } from "..";
import type { Translation } from "../../types";

// Product and tool pages (resume builder, tracker), in Spanish.
export default {
  common: {
    breadcrumb: "Ruta de navegación",
    home: "Inicio",
    howItWorks: "Cómo funciona",
    questions: "Preguntas",
    keepReading: "Sigue leyendo",
    seePlan: "Mira lo que incluye {pro}",
    trialFor: "{headline} por {price}.",
    checkButtons: { match: "Comparar mi currículum con un empleo", check: "Revisar mi currículum" },
  },
  related: {
    examples: {
      title: "Ejemplos de currículum",
      text: "{count} ejemplos completos por empleo, cada uno con líneas más sólidas, habilidades y errores comunes.",
    },
    templates: {
      title: "Plantillas de currículum",
      text: "{count} formatos, cada uno en una columna de texto real. {free} son gratis.",
    },
    jobMatch: {
      title: "Verificación de compatibilidad",
      text: "Pega tu currículum y una oferta de empleo para ver cuáles de sus habilidades muestras. Gratis, sin iniciar sesión.",
    },
    ats: {
      title: "Guías de ATS",
      text: "Notas con fuentes sobre {count} sistemas de selección: cómo leen los archivos, filtran a los candidatos y los clasifican con IA.",
    },
    compare: {
      title: "Compara Otto Sensei",
      text: "En qué se diferencia Otto de {names}, según las páginas de cada producto.",
    },
    tracker: {
      title: "Seguimiento de postulaciones",
      text: "Tus postulaciones en un tablero, con el currículum que enviaste, recordatorios de seguimiento y fechas de entrevista.",
    },
  },
  builder: {
    meta: {
      title: "Creador de currículum gratis con IA y revisión ATS",
      description:
        "Crea tu currículum gratis: empieza de cero o con un archivo, mira lo que lee el software de selección, corrige líneas débiles con la IA de Otto y descarga un PDF limpio.",
    },
    crumb: "Creador de currículum",
    eyebrow: "Creador de currículum gratis",
    title: "Un creador de currículum",
    titleEm: "que muestra lo que lee el software.",
    intro:
      "Empieza desde un archivo, una página en blanco o un ejemplo. Otto revisa cada línea, te muestra el texto que el software de selección extrae de tu archivo, y el PDF se descarga gratis.",
    action: "Crear mi currículum",
    seeExamples: "Ver ejemplos de currículum",
    stepsTitle: "Cómo Otto crea y revisa un currículum",
    stepsIntro:
      "Cinco pasos en el estudio. Puedes parar después de cualquiera; tu currículum se guarda en tu navegador a medida que avanzas.",
    steps: {
      start: {
        title: "Empieza con lo que tienes",
        text: "Sube un archivo PDF o Word, importa la exportación de datos de LinkedIn o un archivo JSON Resume, empieza desde una página en blanco o abre uno de los <link>ejemplos de currículum</link>. Con {pro}, Crear con Otto escribe un primer borrador a partir de unas pocas respuestas sobre tus empleos.",
      },
      read: {
        title: "Mira lo que lee el software de selección",
        text: "La vista del reclutador muestra el texto que un sistema de selección extrae de tu archivo, en orden, con revisiones claras de datos de contacto, títulos, columnas, tablas, íconos, fechas y extensión. Cada problema viene con su motivo.",
      },
      fix: {
        title: "Corrige líneas débiles con Otto",
        text: "La revisión de líneas de Otto marca las líneas que suenan a lista de tareas, no muestran un resultado o se apoyan en frases hechas. Pídele que corrija una y primero te pedirá el dato que falta; luego escribirá la línea a partir de tu respuesta. Tú conservas, editas u omites cada sugerencia. {free} incluye {fixes} correcciones de línea al mes.",
      },
      match: {
        title: "Compáralo con un empleo",
        text: "Pega una oferta de empleo o su enlace para ver qué habilidades menciona, cuáles muestra tu currículum y cuáles faltan. La <link>verificación de compatibilidad</link> funciona sin iniciar sesión. Inicia sesión y Otto adapta una copia de tu currículum a la oferta.",
      },
      download: {
        title: "Descarga un PDF limpio",
        text: "Elige un formato y papel Carta o A4, y descarga. Cada formato es una columna de texto real, probada leyendo de nuevo el PDF. {freeFormats} son gratis y sin límite de descargas; los otros {proFormats} formatos y las descargas en Word vienen con {pro}.",
      },
    },
    plans: {
      title: "Qué es gratis y qué suma {pro}",
      intro:
        "Precios en dólares estadounidenses. Pueden aplicar impuestos. {max} cuesta {price} al mes para tener más ayuda de Otto cada mes.",
      freeCta: "Crear mi currículum",
      freeNote: "Sin tarjeta",
      paidCta: "Ver {pro} y {max}",
      cancelAnytime: "Cancela cuando quieras",
    },
    audiencesTitle: "Para quién es",
    audiences: {
      newGrads: {
        title: "Recién egresados y estudiantes",
        text: "Pon Educación primero, escribe los proyectos como si fueran empleos y mantenlo en una página. El <link>ejemplo para recién egresados</link> muestra la estructura para un B.Tech o cualquier otro graduado, y revisar y descargar PDF no cuesta nada.",
      },
      changing: {
        title: "Cambiar de empleo",
        text: "Sube el currículum que tienes. La vista del reclutador muestra qué corregir primero, y la verificación de compatibilidad muestra qué habilidades pide el siguiente empleo que tu currículum aún no muestra.",
      },
      abroad: {
        title: "Postular en el extranjero",
        text: "Elige papel Carta para EE. UU. y Canadá, y A4 para la mayoría de los demás lugares. No incluyas foto, fecha de nacimiento ni estado civil, y escribe los montos en la moneda del empleador.",
      },
      many: {
        title: "Postular a muchos empleos",
        text: "{pro} guarda una copia adaptada para cada empleo, escribe cartas de presentación y respuestas a preguntas de postulación, y sigue hasta {tracked} postulaciones con recordatorios de seguimiento.",
      },
    },
    indiaTitle: "Currículums para empleos en India",
    indiaIntro:
      "CTC, período de preaviso, Naukri y los hábitos de biodata de las plantillas antiguas: dónde va cada cosa y qué dejar fuera.",
    india: {
      ctc: {
        title: "Deja el CTC fuera del currículum",
        text: "Los reclutadores piden el CTC actual y el esperado en el formulario de postulación, en tu perfil de Naukri o en la primera llamada. Déjalo fuera de la página, para que un solo currículum sirva para todas las postulaciones. Con {pro}, cuando Otto redacta una respuesta a una pregunta sobre salario, deja un espacio en blanco para que lo completes.",
      },
      notice: {
        title: "Indica tu período de preaviso donde te lo pidan",
        text: "Ponlo en el formulario de postulación o en tu nota de presentación, no debajo de tu nombre. Otto nunca lo adivina: con {pro}, una respuesta redactada que necesite tu período de preaviso lleva un espacio en blanco entre corchetes para que lo completes.",
      },
      naukri: {
        title: "Cuenta la misma historia en Naukri",
        text: "Sube a tu perfil de Naukri el PDF que descargues aquí, y usa en el perfil el mismo título de puesto y las mismas habilidades clave que en el currículum. Así, un reclutador que te encuentre ahí verá la misma historia dos veces.",
      },
      biodata: {
        title: "Olvida los viejos datos de biodata",
        text: "La foto, la fecha de nacimiento, el estado civil, el nombre del padre y una declaración firmada vienen de plantillas antiguas. La mayoría de los empleadores no los pide, y los formatos de Otto no tienen lugar para una foto.",
      },
      marks: {
        title: "Muestra tus notas mientras importen",
        text: "Para recién egresados, el CGPA y las notas de Class XII todavía cuentan, porque muchas ofertas de campus y de trainee fijan una nota mínima. Después de unos años de trabajo, basta con el título y la universidad.",
      },
    },
    examplesTitle: "Empieza con un ejemplo",
    examplesIntro:
      "Cada uno es un currículum completo que puedes abrir en el estudio y hacer tuyo. <link>Ver los {count} ejemplos</link>.",
    faq: {
      free: {
        question: "¿Este creador de currículum es realmente gratis?",
        answer:
          "Sí. Crear, revisar y descargar un currículum en PDF es gratis, en {freeFormats}, sin límite de descargas y sin tarjeta. {free} también incluye {fixes} correcciones de línea y {tailors} versiones adaptadas de Otto al mes. {pro} cuesta {price} al mes con más adaptaciones, cartas de presentación, todos los formatos y descargas en Word.",
      },
      ai: {
        question: "¿Es un creador de currículum con IA?",
        answer:
          "Sí, con límites a propósito. La IA de Otto corrige líneas, adapta currículums y escribe cartas de presentación, pero solo a partir de los datos que le das: te pide cifras en vez de inventarlas, y tú apruebas cada cambio. La vista del reclutador y la revisión de líneas son reglas simples, no IA.",
      },
      ats: {
        question: "¿Mi currículum pasará un ATS?",
        answer:
          "Nadie puede prometerlo, porque cada empleador configura su sistema de selección de forma distinta. Otto te muestra el texto que un sistema extrae de tu archivo y señala lo que suele fallar, como columnas, tablas, íconos y cuadros de texto. Las <link>guías de ATS</link> muestran lo que se sabe que hacen los sistemas comunes.",
      },
      newGrads: {
        question: "¿Sirve para recién egresados?",
        answer:
          "Sí. Empieza con el ejemplo para recién egresados o con una página en blanco, pon Educación primero y mantenlo en una página. {freeFormats} son gratis y quedan bien en un primer currículum.",
      },
      ctc: {
        question: "¿Debo poner mi CTC y mi período de preaviso en el currículum?",
        answer:
          "No. Dalos cuando te los pida un formulario de postulación, un reclutador o tu perfil de Naukri. Un currículum sin ellos sirve para todas las postulaciones, y esas cifras cambian más seguido que tu trabajo.",
      },
      signUp: {
        question: "¿Tengo que registrarme?",
        answer:
          "No para crear, revisar o descargar: tu currículum se guarda en tu navegador. Una cuenta gratis lo respalda y activa las {fixes} correcciones de línea de Otto al mes. Inicia sesión con Google o con un código que te llega por correo, sin contraseña.",
      },
      paper: {
        question: "¿Carta o A4?",
        answer:
          "Están los dos. Elige Carta para empleos en EE. UU. y Canadá, y A4 para India, el Reino Unido, Europa y la mayoría de los demás lugares. Tus palabras no cambian en ningún caso.",
      },
      word: {
        question: "¿Puedo descargar mi currículum en Word?",
        answer:
          "Las descargas en Word (.docx) vienen con {pro}. En {free}, las descargas son en PDF, todas las que quieras. <link>Ver precios</link>.",
      },
    },
    closing: {
      otto: "Otto, la nutria, leyendo un currículum",
      title: "Créalo, revísalo, descárgalo.",
      cta: "Crear mi currículum",
      note: "Gratis y sin necesidad de cuenta.",
    },
  },
  tracker: {
    meta: {
      title: "Seguimiento de postulaciones con avisos por correo",
      description:
        "Sigue cada postulación en un tablero, con el currículum que enviaste, recordatorios de seguimiento y fechas de entrevista. En {pro}, se actualiza con tus correos de empleo.",
    },
    crumb: "Seguimiento de postulaciones",
    eyebrow: "Seguimiento de postulaciones",
    title: "Un seguimiento de postulaciones",
    titleEm: "que se mantiene al día con tu correo.",
    action: "Organizar mis postulaciones",
    planNote:
      "{free} sigue hasta {freeApplications}, {pro} suma avisos desde tus correos de empleo, y {max} sigue hasta {maxApplications}.",
    applications: { one: "{count} postulación", other: "{count} postulaciones" },
    check: {
      title: "Envía un currículum que se lea bien",
      text: "Antes de registrar la próxima postulación, mira cuáles de las habilidades de la oferta muestra tu currículum y qué lee el software de selección de tu archivo. Las dos revisiones son gratis.",
    },
    closing: {
      title: "Todas tus postulaciones, en un tablero.",
      art: "Otto, la nutria, leyendo una postulación",
    },
    intro:
      "Registra cada empleo al que postulas en un tablero, con el currículum que enviaste, un recordatorio para hacer seguimiento y la fecha de la entrevista. En {pro}, tus correos de empleo mueven cada tarjeta por ti.",
    featuresTitle: "Lo que el seguimiento guarda por ti",
    features: {
      board: {
        title: "Un tablero, de Por postular a Oferta",
        text: "Los empleos que guardas esperan en Por postular. Arrastra cada tarjeta a Postulado, Entrevistas y Oferta a medida que te responden, y a Cerrado cuando termine.",
      },
      resume: {
        title: "El currículum que enviaste",
        text: "Cada postulación guarda el currículum o la copia adaptada que enviaste, para que sepas qué leyeron. Cuando hayas enviado algunas, mira qué versión te consigue entrevistas.",
      },
      reminders: {
        title: "Recordatorios de seguimiento",
        text: "Otto te recuerda hacer seguimiento {followUp} días después de postular, o después de los días que elijas. Pospón uno {snooze} días o descártalo. Después de una entrevista, pone uno para {afterInterview} días hábiles más tarde.",
      },
      interviews: {
        title: "Fechas de entrevista",
        text: "Añade el día y la hora de la entrevista, y Otto te lo recuerda en la campana esa misma mañana.",
      },
      emails: {
        title: "Avisos desde tus correos de empleo ({pro})",
        text: "Obtén tu propia dirección de Otto y agrega un filtro de Gmail que le reenvíe los correos de empleo. Un correo de “gracias por postularte” agrega el empleo a Postulado, y una invitación a entrevista lo pasa a Entrevistas con la fecha.",
      },
      rules: {
        title: "Leído con reglas, guardando lo mínimo",
        text: "Otto lee cada correo reenviado con reglas fijas, no con IA. Guarda el dominio del remitente, el asunto y lo que encontró, y descarta el resto. El correo que no puede verificar espera a que lo revises.",
      },
    },
    steps: {
      add: {
        title: "Agrega una postulación",
        text: "Escribe la empresa, el título del puesto y el enlace, o marca un empleo guardado como postulado. Elige el currículum que enviaste.",
      },
      move: {
        title: "Avánzala",
        text: "Arrastra la tarjeta a medida que te responden, y agrega la fecha y las notas de la entrevista. En {pro}, tus correos de empleo lo hacen por ti.",
      },
      followUp: {
        title: "Haz seguimiento a tiempo",
        text: "Cuando venza un recordatorio, haz seguimiento, pospónlo o marca el empleo como sin respuesta. En {pro}, Otto escribe el mensaje de seguimiento a partir de tu currículum y el empleo.",
      },
    },
    faq: {
      free: {
        question: "¿El seguimiento de postulaciones es gratis?",
        answer:
          "Sí. {free} sigue hasta {freeApplications} con recordatorios de seguimiento. {pro} suma avisos desde tus correos de empleo, y {max} sigue hasta {maxApplications}. {pro} cuesta {price} al mes.",
      },
      email: {
        question: "¿Cómo se actualiza desde mi correo?",
        answer:
          "En {pro}, eliges un identificador para tu propia dirección de Otto, la agregas en la configuración de reenvío de Gmail, confirmas que es tu Gmail y luego agregas un filtro para los correos de empleo. Toma unos minutos y termina con un correo de prueba. Después, cada correo de empleo mueve su tarjeta, o espera a que lo revises.",
      },
      privacy: {
        question: "¿Otto lee todo mi correo?",
        answer:
          "No. Solo llegan a Otto los correos que reenvía tu filtro de Gmail. Lee cada uno con reglas fijas, no con IA, guarda el dominio del remitente, el asunto y lo que encontró en él, como la empresa, el título del puesto y la fecha de la entrevista, y descarta el resto. Estos registros se eliminan después de seis meses. La <link>política de privacidad</link> tiene los detalles.",
      },
      wrong: {
        question: "¿Y si Otto lee mal un correo?",
        answer:
          "Deshaz cualquier cambio desde la lista de correos que leyó Otto. Cuando no puede verificar quién envió un correo, nada se mueve hasta que lo revises.",
      },
      versions: {
        question: "¿Puedo ver qué currículum consigue entrevistas?",
        answer:
          "Sí. Cada postulación guarda el currículum que enviaste, así que el tablero cuenta las entrevistas y ofertas que consiguió cada versión. Cuando dos versiones tienen {minForRate} o más postulaciones cada una, Otto compara sus tasas de entrevista.",
      },
    },
  },
} satisfies Translation<Messages["product"]>;
