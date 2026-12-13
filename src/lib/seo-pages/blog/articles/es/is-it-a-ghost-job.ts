import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";
const FTC_JOB_SCAMS = "https://consumer.ftc.gov/articles/job-scams";
const ONTARIO_POSTINGS =
  "https://www.ontario.ca/document/your-guide-employment-standards-act-0/requirements-related-publicly-advertised-job";
const LITTLER_ONTARIO =
  "https://www.littler.com/news-analysis/asap/canada-new-ontario-job-posting-requirements-force-january-1-2026";

const article: BlogArticle = {
  slug: "is-it-a-ghost-job",
  title: "¿Es una oferta fantasma? Cómo saber si de verdad contratan",
  crumb: "Ofertas fantasma",
  description:
    "Cómo detectar ofertas de trabajo fantasma: seis comprobaciones antes de postularte, desde la web de la empresa hasta sus contrataciones recientes.",
  topic: "Búsqueda de empleo",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Una oferta fantasma es un anuncio para un puesto que la empresa no está cubriendo de verdad, o que no piensa cubrir a corto plazo. Desde fuera no puedes demostrarlo, pero seis comprobaciones rápidas te dicen si una oferta merece tu mejor esfuerzo o una candidatura de dos minutos.",
  top: {
    kind: "checklist",
    title: "Seis señales de que la oferta es real",
    intro:
      "Cuantas más pase una oferta, más probable es que alguien esté contratando ahora. Una oferta que falla la mayoría merece menos de tu tiempo, no ninguno.",
    items: [
      "La misma oferta aparece en la página de empleo de la propia empresa.",
      "Se publicó hace poco, y no se ha vuelto a publicar una y otra vez durante meses.",
      "La empresa ha publicado otras vacantes en las últimas semanas.",
      "La oferta nombra un equipo, un responsable, una ubicación o un proyecto real, no solo funciones genéricas.",
      "Pide más o menos los mismos años y habilidades que ofertas parecidas abiertas.",
      "Hay un reclutador o un responsable con nombre al que puedes preguntar.",
    ],
  },
  sections: [
    {
      id: "ghost-job-vs-scam",
      title: "¿Oferta fantasma o estafa? Riesgos distintos",
      blocks: [
        {
          type: "p",
          text: `Indeed describe las ofertas fantasma como anuncios de empleo en línea para puestos que no existen, e incluye los que la empresa no piensa cubrir a corto plazo ([Indeed](${INDEED_GHOST_JOBS}), en inglés). Una oferta fantasma te hace perder tiempo. Una estafa es peor: está pensada para quedarse con tu dinero o tus datos personales.`,
        },
        {
          type: "table",
          caption: "En qué se diferencian",
          head: ["", "Oferta fantasma", "Oferta falsa (estafa)"],
          rows: [
            ["Quién la publica", "Una empresa real", "Alguien que finge contratar"],
            ["Qué pierdes", "Tiempo e ilusión", "Dinero, identidad o datos bancarios"],
            [
              "Señales típicas",
              "Antigua, republicada, vaga, nadie responde",
              "Pagar para empezar, entrevistas solo por chat, cheques para ingresar, piden tu documento de identidad muy pronto",
            ],
            ["Qué hacer", "Postúlate con poco esfuerzo o descártala", "No respondas; denúnciala"],
          ],
        },
        {
          type: "p",
          text: `Si un mensaje o una oferta te da mala espina, pégalo en el [detector de estafas de empleo](${SEO_PATHS.scamCheck}) gratuito para ver las señales de alerta antes de responder. En Estados Unidos, la Comisión Federal de Comercio (FTC) tiene una guía sobre [estafas de empleo](${FTC_JOB_SCAMS}) (en inglés); en otros países, la autoridad de consumo o la policía suelen recibir este tipo de denuncias.`,
        },
        {
          type: "p",
          text: "Tampoco toda oferta sin respuesta es fantasma. Indeed enumera motivos corrientes por los que puedes no recibir noticias: demasiadas candidaturas, calendarios que se retrasan, presupuestos aplazados y planes que cambian. Algunas empresas, además, mantienen ofertas abiertas todo el año a propósito para contratar de forma continua.",
        },
      ],
    },
    {
      id: "check-the-careers-page",
      title: "Comprobación 1: ¿está en la página de empleo de la propia empresa?",
      blocks: [
        {
          type: "p",
          text: "Los portales de empleo se copian ofertas entre sí, y las copias pueden seguir ahí cuando la empresa ya cerró el puesto. Entra en la web de la empresa, busca la sección Empleo, Trabaja con nosotros o Careers, y busca el puesto. Si está, la empresa al menos lo sigue anunciando. Si solo está en un portal, postúlate en la página de la empresa si encuentras el puesto ahí, o desconfía de la copia del portal.",
        },
        {
          type: "p",
          text: "Las ofertas de Otto vienen de las páginas de empleo de las propias empresas (como sus páginas de Greenhouse, Lever, Ashby y Workday), así que una oferta que encuentras en Otto enlaza al anuncio de la propia empresa.",
        },
      ],
    },
    {
      id: "check-the-date",
      title: "Comprobación 2: ¿qué antigüedad tiene y se ha vuelto a publicar?",
      blocks: [
        {
          type: "p",
          text: "Busca la fecha de publicación en la página de la empresa, no solo el “publicada hace 2 días” del portal, que puede contar desde que el portal la copió. Una oferta abierta durante meses, o que reaparece con fecha nueva cada pocas semanas, o es difícil de cubrir o no se está cubriendo. Las dos cosas conviene saberlas antes de dedicar una tarde a una candidatura personalizada.",
        },
      ],
    },
    {
      id: "check-recent-hiring",
      title: "Comprobación 3: ¿la empresa está contratando algo ahora?",
      blocks: [
        {
          type: "p",
          text: "Una empresa con la contratación congelada puede seguir teniendo ofertas antiguas publicadas. Una empresa que publicó varios puestos nuevos este mes tiene más probabilidades de estar cubriéndolos.",
        },
        {
          type: "p",
          text: `La página gratuita de [señales de contratación](${SEO_PATHS.hiringSignals}) de Otto muestra qué empresas publicaron ofertas para un puesto o una habilidad en las últimas semanas, contadas a partir de las páginas de empleo de las propias empresas. Busca el puesto que quieres y mira si aparece la empresa. También vale la pena buscar noticias recientes sobre despidos o una ronda de financiación.`,
        },
      ],
    },
    {
      id: "check-the-post",
      title: "Comprobación 4: ¿la oferta es concreta y pide cosas normales?",
      blocks: [
        {
          type: "p",
          text: "Las vacantes reales suelen nombrar algo concreto: el equipo, a quién reporta el puesto, una ciudad o zona horaria, las herramientas, un proyecto. Una oferta que podría describir el puesto en cualquier empresa puede haberse escrito para reunir currículums más que para cubrir una plaza.",
        },
        {
          type: "p",
          text: `Comprueba también que pide más o menos lo mismo que ofertas parecidas. El [revisor de ofertas de empleo](${SEO_PATHS.jobPostChecker}), gratuito, muestra cuántos años y qué habilidades piden las ofertas abiertas parecidas del mismo nivel. Un puesto junior que pide ocho años de experiencia es señal de que la oferta no se escribió con cuidado.`,
        },
      ],
    },
    {
      id: "ask-a-person",
      title: "Comprobación 5: ¿hay alguien a quien preguntar?",
      blocks: [
        {
          type: "p",
          text: "Si la oferta o la página de empleo de la empresa nombran a un reclutador, pregúntale directamente. Basta con una línea:",
        },
        {
          type: "example",
          title: "Una pregunta al reclutador",
          context: "Inventado; enviado antes de postularte",
          text: "Hola, Paula: me interesa el puesto de analista de operaciones publicado en la página de empleo de la empresa. Antes de postularme, ¿el equipo sigue entrevistando activamente para él? Gracias, Álex",
          why: "Es educado, se responde en una línea, y un reclutador real con una vacante activa suele decir que sí y contarte qué busca.",
        },
      ],
    },
    {
      id: "rules-on-ghost-jobs",
      title: "¿Son ilegales las ofertas fantasma?",
      blocks: [
        {
          type: "p",
          text: `En la mayoría de los lugares no hay ninguna norma que las prohíba. Una excepción que hemos verificado: en Ontario (Canadá), las empresas con 25 empleados o más deben indicar en sus ofertas públicas publicadas desde el 1 de enero de 2026 si la oferta corresponde a una vacante existente, y deben decir a quienes entrevistaron si se ha tomado una decisión en los 45 días siguientes a la última entrevista ([Gobierno de Ontario](${ONTARIO_POSTINGS}), [Littler](${LITTLER_ONTARIO}), en inglés).`,
        },
        {
          type: "p",
          text: "Las propuestas en otros lugares van y vienen, así que consulta el ministerio o la autoridad laboral de tu país antes de dar ninguna por hecha.",
        },
      ],
    },
    {
      id: "apply-anyway",
      title: "¿Te postulas igualmente?",
      blocks: [
        {
          type: "p",
          text: "Muchas veces sí, pero con menos esfuerzo. Si una oferta falla la mayoría de las comprobaciones, envía tu buen currículum estándar y sigue adelante; guarda las candidaturas personalizadas y los mensajes personales para las ofertas que las pasan. Así una oferta fantasma te cuesta minutos, no una tarde.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Para las ofertas que pasan, pega la oferta y tu currículum en la comprobación de compatibilidad gratuita para ver qué habilidades de la oferta aparecen en tu CV antes de adaptar nada.",
        },
        {
          type: "p",
          text: `Si tampoco recibes respuesta de ofertas reales, el problema puede ser el currículum, no el mercado: haz el [diagnóstico de currículum en 10 minutos](${blogPath("why-am-i-not-getting-interviews")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Qué es una oferta fantasma?",
      answer:
        "Una oferta de empleo para un puesto que la empresa no está cubriendo activamente, o que no piensa cubrir a corto plazo. Puede ser un anuncio antiguo que nadie retiró, uno que se mantiene para reunir currículums o un puesto que se pausó después de publicarse.",
    },
    {
      question: "¿Cómo sé si una empresa está contratando de verdad?",
      answer:
        "Comprueba que la oferta está en la página de empleo de la propia empresa, que se publicó hace poco y que la empresa ha publicado otros puestos últimamente. La página gratuita de señales de contratación de Otto muestra qué empresas publicaron ofertas para un puesto en las últimas semanas.",
    },
    {
      question: "¿Hay ofertas fantasma en LinkedIn, InfoJobs o Computrabajo?",
      answer:
        "Cualquier portal de empleo puede tenerlas, porque los portales copian ofertas y pueden mantenerlas publicadas después de que la empresa cierre el puesto. Revisar la página de empleo de la propia empresa es la forma más rápida de saberlo.",
    },
    {
      question: "¿Una oferta fantasma es lo mismo que una oferta falsa?",
      answer:
        "No. Una oferta fantasma viene de una empresa real que no está cubriendo el puesto. Una oferta falsa es una estafa pensada para quedarse con tu dinero o tus datos personales. Si alguien te pide pagar, ingresar un cheque o darle tus datos bancarios pronto, para y compruébalo.",
    },
    {
      question: "¿Son ilegales las ofertas fantasma?",
      answer:
        "Normalmente no. Ontario (Canadá) exige ahora a las empresas con 25 empleados o más que indiquen si una oferta pública corresponde a una vacante existente. Consulta las normas de tu país, porque cambian.",
    },
  ],
  tools: ["scamCheck", "jobMatch", "resumeChecker"],
  related: [
    "entry-level-jobs-requiring-experience",
    "why-am-i-not-getting-interviews",
    "follow-up-email-after-applying",
  ],
};

export default article;
