import type { Messages } from "..";
import type { Translation } from "../../types";

// La página para estudiantes y recién egresados (/students), en español.
export default {
  meta: {
    title: "Herramientas gratis de empleo para estudiantes y egresados",
    description:
      "Herramientas gratis para estudiantes y recién egresados: revisión ATS de tu currículum, {matches} empleos compatibles al día y {tailor} versiones adaptadas al mes.",
  },
  crumb: "Estudiantes",
  eyebrow: "Para estudiantes y recién egresados",
  title: "Herramientas gratis de búsqueda de empleo para estudiantes",
  titleEm: "y recién egresados",
  intro:
    "Mira cómo lee tu currículum el software de selección, encuentra empleos que encajan con él, adáptalo a una oferta y lleva el seguimiento de lo que envías. Gratis para empezar, sin tarjeta y sin límite de tiempo.",
  action: "Subir mi currículum",
  actionNote: "La revisión del currículum no necesita cuenta. Lo demás necesita una cuenta gratis.",
  toolsTitle: "Lo que tienes gratis",
  noAccount: "Sin cuenta",
  freeAccount: "Cuenta gratis",
  tools: {
    checker: {
      title: "Revisión ATS del currículum",
      text: "Sube tu currículum en PDF o Word para ver el texto que extrae el software de selección y qué revisiones del archivo pasa o no.",
    },
    jobs: {
      title: "Empleos a la medida de tu currículum",
      text: "Tus {matches} empleos más compatibles cada día, de una tarjeta en una. Desliza a la derecha para guardar un empleo, a la izquierda para pasar, y Otto aprende qué descartar.",
    },
    tailor: {
      title: "Tu currículum, adaptado a una oferta",
      text: "Otto corrige las líneas flojas y adapta tu currículum a una oferta, solo con datos que tú le das: {tailor} versiones adaptadas y {fix} correcciones de línea al mes.",
    },
    tracker: {
      title: "Seguimiento de postulaciones",
      text: "Ten todas tus postulaciones en un solo tablero, con el currículum que enviaste, recordatorios para hacer seguimiento y fechas de entrevista.",
    },
    templates: {
      title: "Plantillas de currículum",
      text: "{freeFormats} se descargan gratis en PDF: una sola columna de texto real que el software de selección puede leer.",
    },
    example: {
      title: "Ejemplo de currículum de recién egresado",
      text: "Un currículum completo de una página para un primer empleo, basado en proyectos y una pasantía, con los errores que conviene evitar.",
    },
  },
  centres: {
    title: "Para centros de orientación profesional",
    intro:
      "Puedes enlazar esta página desde tu página de herramientas para el empleo o recomendar {brand} a tus estudiantes. Es gratis para empezar, sin tarjeta y sin límite de tiempo.",
    blurbTitle: "Una descripción breve para copiar",
    blurbHint: "Pégala tal cual en tu página de herramientas o cámbiala a tu gusto.",
    blurb:
      "{brand} ({url}) ofrece herramientas gratis de búsqueda de empleo para estudiantes y recién egresados. Revisa cómo lee tu currículum el software de selección sin crear una cuenta; luego regístrate gratis para ver cada día empleos a la medida de tu currículum, adaptarlo a una oferta y llevar el seguimiento de tus postulaciones.",
    contact: "¿Preguntas, o algo que necesiten tus estudiantes? Escríbenos a <link>{email}</link>.",
  },
  faqTitle: "Preguntas de estudiantes",
  faq: {
    free: {
      question: "¿De verdad es gratis para estudiantes?",
      answer:
        "Sí. El plan Free no cuesta nada, no pide tarjeta y no tiene límite de tiempo. Incluye la revisión del currículum, {matches} empleos compatibles al día, {tailor} versiones adaptadas y {fix} correcciones de línea al mes, {resumes} currículum y el seguimiento de postulaciones. {pro} añade todos los empleos compatibles y más ayuda de Otto, solo si la quieres.",
    },
    account: {
      question: "¿Necesito una cuenta?",
      answer:
        "Para la revisión del currículum, no: sube tu archivo y mira lo que lee el software de selección, sin cuenta ni correo. Los empleos compatibles, las versiones adaptadas y el seguimiento necesitan una cuenta gratis, para que Otto guarde tu currículum y tus postulaciones.",
    },
    internships: {
      question: "¿Sirve para pasantías y primeros empleos?",
      answer:
        "Sí. Otto lee el nivel de cada empleo, pasantías incluidas. Elige Pasantía o Nivel inicial en Nivel, dentro de tu tarjeta Lo que buscas, para ver esos empleos. El <link>ejemplo de currículum de recién egresado</link> muestra un currículum basado en proyectos y una pasantía.",
    },
    data: {
      question: "¿Qué pasa con mi currículum y mis datos?",
      answer:
        "La revisión del currículum lee tu archivo y luego lo descarta. Con una cuenta, tu currículum y tus postulaciones se guardan para que puedas editarlos y seguirlos, y puedes borrar tu cuenta y todo lo guardado en ella cuando quieras. La <link>política de privacidad</link> tiene los detalles.",
    },
  },
  closing: {
    title: "Empieza con tu currículum.",
    otto: "Otto leyendo un currículum",
    note: "Gratis, sin tarjeta. La revisión del currículum funciona sin cuenta.",
  },
} satisfies Translation<Messages["students"]>;
