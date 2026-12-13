import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath, startupFacetPath } from "../../../paths";

const article: BlogArticle = {
  slug: "how-to-get-a-job-at-a-yc-startup",
  title: "Cómo conseguir trabajo en una startup de Y Combinator",
  crumb: "Trabajo en una startup de YC",
  description:
    "Cómo contratan las startups de Y Combinator, cómo usar Work at a Startup, qué buscan los fundadores en sus primeros empleados y qué mensaje enviarles.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "La mayoría de las startups de YC son pequeñas, y los fundadores contratan en persona. Las vías más directas son la bolsa de empleo de YC, Work at a Startup, donde los fundadores pueden encontrarte, y un mensaje breve y concreto a un fundador sobre su producto. Demuestra que ya has construido o hecho lo que necesitan, y que sería fácil trabajar contigo.",
  top: {
    kind: "template",
    title: "Un mensaje para un fundador de YC",
    intro:
      "Usa primero el producto y luego envía esto por correo o por LinkedIn. Que no pase de unas 100 palabras.",
    parts: [
      {
        label: "Gancho",
        hint: "Demuestra que conoces su producto",
        text: "Hola, [nombre]: llevo [usando / probando / leyendo sobre] [producto] [cuánto tiempo o para qué], y [algo concreto que notaste: una función que te gustó, un problema que resuelve, un detalle que mejorarías].",
      },
      {
        label: "Prueba",
        hint: "Un dato que demuestra que puedes ayudar",
        text: "Soy [tu puesto] y [lo más relevante que has construido, lanzado, vendido o arreglado, con una cifra si la tienes]. Vi que buscan [puesto] [en Work at a Startup / en su página de empleo].",
      },
      {
        label: "Petición",
        hint: "Pequeña y fácil de aceptar",
        text: "¿Te vendría bien una llamada de 15 minutos esta semana o la próxima? Aquí tienes [un enlace a tu trabajo, portafolio o GitHub]. Gracias, [tu nombre]",
      },
    ],
  },
  sections: [
    {
      id: "how-yc-startups-hire",
      title: "Cómo contratan las startups de YC",
      blocks: [
        {
          type: "p",
          text: "En una empresa de pocas personas no hay equipo de selección. Los fundadores escriben la oferta, leen las candidaturas y hacen las entrevistas. El consejo de YC a los fundadores, de Harj Taggar, pone la red de contactos personal en primer lugar: la llama, con diferencia, la fuente más importante, y dice que contratar a alguien con quien ya has trabajado es tu mejor opción ([Y Combinator](https://www.ycombinator.com/blog/how-to-hire-your-first-engineer), en inglés).",
        },
        {
          type: "p",
          text: "El mismo ensayo describe un proceso corto: una primera criba, entrevistas presenciales y después una oferta, con la rapidez como prioridad en cada paso. También señala que entrar como uno de los primeros empleados es un compromiso mucho mayor que entrar en una gran empresa, así que los fundadores se esfuerzan en convencer. Cuenta con que intenten venderte la empresa tanto como te evalúan.",
        },
        {
          type: "p",
          text: "Lo que significa para ti: ponte en el radar de los fundadores, a través de la bolsa de empleo de YC, un contacto en común o un mensaje directo, y pónselo fácil para decir que sí rápido.",
        },
      ],
    },
    {
      id: "work-at-a-startup",
      title: "Saca partido a Work at a Startup",
      blocks: [
        {
          type: "p",
          text: "Work at a Startup es la bolsa de empleo de YC y solo incluye empresas de YC. YC dice que puedes postularte a miles de ofertas de startups con un solo perfil y dejar que los fundadores te contacten, o ver empresas en privado ([Y Combinator](https://www.ycombinator.com/jobs), en inglés). Hay puestos de ingeniería, diseño, producto, ventas, marketing, soporte, operaciones, selección de personal y ciencia, con una sección de remoto. La plataforma y la mayoría de las ofertas están en inglés.",
        },
        {
          type: "ol",
          items: [
            "**Escribe el perfil para un fundador que lo lee rápido por la noche.** Empieza por lo que has construido, vendido o dirigido, en una o dos líneas con cifras.",
            "**Di lo que buscas.** Puesto, etapa, ubicación o remoto, y si necesitas patrocinio de visado. Los perfiles vagos reciben menos mensajes.",
            "**Enlaza pruebas.** Un GitHub, un portafolio, un producto lanzado, una presentación de ventas que escribiste. Los fundadores suelen hacer clic antes de leer.",
            "**Postúlate a una lista corta.** Lee la web de cada empresa y elige aquellas cuyo problema te gustaría trabajar durante años.",
            "**Responde rápido.** Cuando un fundador te escriba, contesta el mismo día si puedes.",
          ],
        },
        {
          type: "p",
          text: "El directorio público de empresas de YC también tiene un filtro para las que están contratando ([blog de YC](https://www.ycombinator.com/blog/the-yc-directory), en inglés). Úsalo para informarte sobre una empresa antes de postularte.",
        },
      ],
    },
    {
      id: "what-founders-look-for",
      title: "Qué buscan los fundadores",
      blocks: [
        {
          type: "p",
          text: "YC aconseja a los fundadores apuntar los criterios de su “contratación ideal” en dos grupos, con preguntas como “¿es buen ingeniero?” y “¿trabajaría bien con esta persona?”, y sopesar fortalezas y debilidades en lugar de exigirlo todo ([Y Combinator](https://www.ycombinator.com/blog/how-to-hire-your-first-engineer), en inglés). En la práctica, eso suele significar:",
        },
        {
          type: "ul",
          items: [
            "**Pruebas de que trabajas bien con poca dirección.** Cosas que lanzaste, cerraste o arreglaste tú, no solo lo que hizo tu equipo.",
            "**Versatilidad.** En una empresa pequeña harás partes de tres trabajos. Muestra los bordes: la ingeniera que hablaba con clientes, el profesional de marketing que escribía SQL.",
            "**Interés real por su problema.** Haber usado el producto, o haber trabajado en su sector, cuenta mucho.",
            "**Facilidad para trabajar contigo.** Escribir con claridad, responder rápido y contestar sin rodeos en la entrevista forman parte de la prueba.",
          ],
        },
        {
          type: "note",
          text: "Esta lista es nuestra lectura de los consejos de YC a los fundadores, no una lista que publique ninguna empresa de YC. Cada fundador contrata a su manera.",
        },
      ],
    },
    {
      id: "outreach-that-works",
      title: "Mensajes directos que funcionan",
      blocks: [
        {
          type: "ol",
          items: [
            "**Usa primero el producto,** o lee su documentación y sus anuncios de lanzamiento. Tu primera línea debe demostrarlo.",
            "**Busca al fundador adecuado.** El CTO para puestos de ingeniería, el CEO para casi todo lo demás. Los nombres están en la página de la empresa en el directorio de YC y en su web.",
            "**Envía el mensaje en tres partes de arriba.** Un gancho, una prueba, una petición pequeña.",
            "**Haz seguimiento una vez,** más o menos una semana después, con algo nuevo: una idea rápida, un error que encontraste, un pequeño trabajo.",
            "**Postúlate también por la vía normal.** El mensaje no sustituye a la candidatura; se asegura de que alguien la lea.",
          ],
        },
        {
          type: "example",
          title: "Un mensaje ya rellenado",
          context: "Inventado; un diseñador escribe a una fundadora de YC",
          text: "Hola, Sara: llevo un mes usando Tidepool para planificar los sprints de mi equipo, y la vista para arrastrar y reprogramar es la mejor que he visto; eso sí, la pantalla vacía de los proyectos nuevos confundió a dos compañeros. Soy diseñador de producto y rediseñé el onboarding en una empresa SaaS de 40 personas, lo que redujo más o menos a la mitad las consultas de configuración. Vi en Work at a Startup que buscan a su primer diseñador. ¿Una llamada de 15 minutos la semana que viene? Portafolio: [enlace]. Gracias, Leo",
          why: "Demuestra uso real, ofrece una observación pequeña y útil, da un resultado relevante y pide muy poco.",
        },
      ],
    },
    {
      id: "hacker-news",
      title: "No te saltes Hacker News",
      blocks: [
        {
          type: "p",
          text: "Y Combinator gestiona Hacker News, donde aparecen anuncios de empleo de startups financiadas por YC, con el resto en su [página de empleo](https://news.ycombinator.com/jobs) ([preguntas frecuentes de Hacker News](https://news.ycombinator.com/newsfaq.html), en inglés). El hilo mensual “Who is hiring?” también incluye muchas empresas de YC, a menudo con el correo de un fundador en la publicación.",
        },
        {
          type: "p",
          text: `Para otros sitios donde las startups publican ofertas, mira [cómo encontrar trabajo en startups](${blogPath("how-to-find-startup-jobs")}).`,
        },
      ],
    },
    {
      id: "the-application",
      title: "Haz que tu candidatura sea fácil de aceptar",
      blocks: [
        {
          type: "p",
          text: `Muchas empresas de YC reciben candidaturas en sus propias páginas de empleo sobre un software de selección; Otto reúne sus puestos abiertos en una página de [empleos en startups de Y Combinator](${startupFacetPath("yc")}). Mantén tu currículum corto y centrado en el puesto, con tu mejor resultado al principio de cada empleo. Si tu CV lleva foto y datos personales, algo habitual en España y Latinoamérica, para una startup de Estados Unidos es mejor quitarlos: allí no se esperan.`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Pega la oferta y tu currículum en la comprobación de compatibilidad gratuita para ver qué habilidades nombra la oferta y cuáles aparecen en tu CV.",
        },
        {
          type: "p",
          text: `Con ${PLANS.pro.name}, la extensión de Chrome de Otto rellena los formularios de Greenhouse, Lever, Ashby y Workday con tu CV y tus respuestas guardadas; tú revisas cada respuesta y pulsas Enviar. Consulta los [precios](/pricing). ¿Quieres revisar antes tu archivo? El [revisor de currículum](${SEO_PATHS.resumeChecker}) gratuito muestra lo que el software de selección lee de él.`,
        },
      ],
    },
    {
      id: "before-you-say-yes",
      title: "Antes de decir que sí",
      blocks: [
        {
          type: "p",
          text: `Que una empresa sea de YC dice que entró en un programa selectivo; no dice cuánto dinero le queda ni cómo funcionan tus acciones o stock options. Pregunta por el margen de caja (runway), la última ronda, el equipo y las condiciones de las acciones antes de aceptar. Nuestras [preguntas para hacerle a una startup antes de entrar](${blogPath("questions-to-ask-a-startup-before-joining")}) las cubren, y [startup o gran empresa](${blogPath("startup-vs-big-company")}) te ayuda si comparas ofertas de las dos.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Cómo me postulo a startups de YC?",
      answer:
        "Crea un perfil en Work at a Startup de YC, donde puedes postularte a ofertas de empresas de YC y dejar que los fundadores te contacten. También puedes postularte en la página de empleo de cada empresa y a través de los hilos de contratación de Hacker News.",
    },
    {
      question: "¿Las startups de YC contratan a gente sin experiencia en startups?",
      answer:
        "Sí. Lo que importa es demostrar que trabajas bien con poca dirección y que sería bueno trabajar contigo. Muestra cosas que construiste, vendiste o dirigiste tú, y por qué te interesa su problema.",
    },
    {
      question: "¿Work at a Startup es gratis para quien busca empleo?",
      answer:
        "No encontramos ninguna tarifa para candidatos en las páginas de empleo de YC; te registras con una cuenta de YC y te postulas. Consulta la propia web para ver las condiciones actuales.",
    },
    {
      question: "¿Debo escribir directamente a un fundador de YC?",
      answer:
        "Sí, en pocas líneas. Demuestra que has usado el producto, da un dato que pruebe que puedes ayudar y pide una llamada corta. Después postúlate también por la vía normal, para que tu candidatura quede registrada.",
    },
    {
      question: "¿Las startups de YC patrocinan visados?",
      answer:
        "Unas sí y otras no; depende de la empresa y del puesto. Indica en tu perfil si necesitas patrocinio y pregúntalo pronto en la primera conversación. Si vives fuera de Estados Unidos y buscas un puesto en remoto, pregunta también si contratan en tu país y de qué forma.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "bulletChecker"],
  related: [
    "how-to-find-startup-jobs",
    "questions-to-ask-a-startup-before-joining",
    "startup-vs-big-company",
  ],
};

export default article;
