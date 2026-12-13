import { FREE_JOB_MATCHES, PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const article: BlogArticle = {
  slug: "how-to-find-startup-jobs",
  title: "Trabajo en startups: dónde buscar más allá de LinkedIn",
  crumb: "Trabajo en startups",
  description:
    "Dónde publican ofertas las startups: sus páginas en Ashby, Greenhouse y Lever, Work at a Startup de YC, Hacker News y webs de fondos. Y cómo valorarlas.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Las startups suelen publicar una oferta primero en su propia página de empleo, y muchas nunca pagan por anunciarla en otro sitio. Para encontrarlas, busca en el software de selección que usan (Ashby, Greenhouse, Lever), en Work at a Startup de YC, en el hilo mensual de contratación de Hacker News y en las bolsas de empleo de los inversores, y filtra por etapa antes de postularte.",
  top: {
    kind: "checklist",
    title: "Siete sitios donde las startups publican ofertas",
    intro:
      "Recorre la lista en orden. Los dos primeros cubren más startups; el resto encuentra las que nunca llegan a los grandes portales de empleo.",
    items: [
      "Sus propias páginas de empleo en Ashby, Greenhouse y Lever, encontradas con una búsqueda site: en Google",
      "Work at a Startup de YC, para ofertas en empresas financiadas por Y Combinator",
      "El hilo “Who is hiring?” de Hacker News, publicado el primer día laborable de cada mes",
      "Las bolsas de empleo de los inversores, donde los fondos de capital riesgo publican ofertas de sus participadas",
      "Portales de empleo centrados en startups, como Wellfound y Built In",
      "Noticias de rondas de financiación y formularios Form D de la SEC, para empresas que acaban de levantar dinero",
      "Fundadores y primeros empleados, con un mensaje directo y breve",
    ],
  },
  sections: [
    {
      id: "their-own-job-boards",
      title: "1. Busca en las páginas de empleo de las propias startups",
      blocks: [
        {
          type: "p",
          text: "La mayoría de las startups con capital riesgo montan su página de empleo sobre un software de selección, y las ofertas viven en la dirección de ese software. Puedes buscar en esas direcciones con el operador site: de Google, que permite pedir resultados de un dominio, una URL o un prefijo de URL concretos ([Google Search Central](https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site), en inglés).",
        },
        {
          type: "table",
          caption: "Dónde viven las ofertas de las startups, y una búsqueda para probar",
          head: ["Software de selección", "Las ofertas están en", "Búsqueda de ejemplo"],
          rows: [
            ["Ashby", "jobs.ashbyhq.com", "site:jobs.ashbyhq.com “founding engineer”"],
            [
              "Greenhouse",
              "job-boards.greenhouse.io",
              "site:job-boards.greenhouse.io “diseñador de producto” remoto",
            ],
            ["Lever", "jobs.lever.co", "site:jobs.lever.co “account executive” “Series A”"],
          ],
        },
        {
          type: "p",
          text: "Añade una ciudad, “remote” o “remoto”, o una palabra de etapa para acotar. Muchas startups publican sus ofertas en inglés aunque contraten en España o Latinoamérica, así que prueba en los dos idiomas. Los resultados salen directamente de la página de la empresa, así que están al día y te postulas en el sistema de la propia empresa, no a través de una copia.",
        },
        {
          type: "p",
          text: `Ahí es también donde mira Otto: lee las ofertas abiertas de las páginas de empleo de las propias empresas, lista las de startups en su [página de empleo en startups](${SEO_PATHS.startupJobs}) por puesto, ciudad y remoto, y las ordena según tu currículum. Una cuenta gratuita muestra tus ${FREE_JOB_MATCHES} coincidencias más cercanas, y ${PLANS.pro.name} las muestra todas. Con ${PLANS.pro.name}, la extensión de Chrome de Otto rellena los formularios de Greenhouse, Lever, Ashby y Workday con tu CV y tus respuestas guardadas, y eres tú quien pulsa Enviar. Consulta los [precios](/pricing).`,
        },
        {
          type: "p",
          text: `Para ver qué empresas tienen ofertas abiertas, recorre las [páginas de empresas](${SEO_PATHS.companies}) de Otto: cada una lista sus vacantes actuales, leídas de la propia página de empleo de la empresa.`,
        },
      ],
    },
    {
      id: "yc-work-at-a-startup",
      title: "2. Work at a Startup, de YC",
      blocks: [
        {
          type: "p",
          text: "Y Combinator tiene su propia bolsa de empleo para las empresas que ha financiado. YC dice que puedes postularte a miles de ofertas de startups con un solo perfil y dejar que los fundadores te contacten, o ver empresas en privado ([Y Combinator](https://www.ycombinator.com/jobs), en inglés). Los puestos van mucho más allá de la ingeniería: diseño, producto, ventas, marketing, soporte, operaciones, selección de personal y ciencia.",
        },
        {
          type: "p",
          text: "El directorio público de empresas de YC también tiene un filtro para las que están contratando ([blog de YC](https://www.ycombinator.com/blog/the-yc-directory), en inglés), útil para encontrar primero una empresa y revisar después sus ofertas.",
        },
        {
          type: "p",
          text: `Para saber cómo contratan las empresas de YC y cómo destacar, lee [cómo conseguir trabajo en una startup de YC](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
      ],
    },
    {
      id: "hacker-news-who-is-hiring",
      title: "3. El hilo “Who is hiring?” de Hacker News",
      blocks: [
        {
          type: "p",
          text: "El primer día laborable de cada mes, una cuenta llamada whoishiring publica un hilo “Ask HN: Who is hiring?”, y cada empresa responde con una publicación ([preguntas frecuentes de Hacker News](https://news.ycombinator.com/newsfaq.html), en inglés). Las normas piden que solo publique gente de la empresa que contrata, no agencias de selección ni portales, y que cada publicación indique la ubicación, con REMOTE u ONSITE. El hilo está en inglés.",
        },
        {
          type: "ul",
          items: [
            "Encuentra el último hilo en el [perfil de whoishiring](https://news.ycombinator.com/submitted?id=whoishiring).",
            "Usa la búsqueda del navegador (Ctrl+F o Cmd+F) para tu puesto y para REMOTE o tu ciudad.",
            "Muchas publicaciones dan el correo de un fundador o de un ingeniero. Escríbeles directamente, en pocas líneas, y menciona el hilo.",
            "Hacker News también muestra anuncios de empleo de startups financiadas por YC en su [página de empleo](https://news.ycombinator.com/jobs).",
          ],
        },
      ],
    },
    {
      id: "investor-job-boards",
      title: "4. Bolsas de empleo de inversores",
      blocks: [
        {
          type: "p",
          text: "Muchos fondos de capital riesgo tienen una bolsa de empleo para las empresas en las que han invertido. La de Andreessen Horowitz, por ejemplo, reúne ofertas de sus participadas ([a16z jobs](https://jobs.a16z.com/jobs)). Busca “[nombre del fondo] portfolio jobs” o “[nombre del fondo] empleo” para los fondos que conozcas.",
        },
        {
          type: "p",
          text: "Estas bolsas vienen con un filtro incorporado: ya sabes quién respalda a la empresa. Eso ayuda a adivinar su etapa y cuándo levantó dinero por última vez.",
        },
      ],
    },
    {
      id: "startup-job-boards",
      title: "5. Portales de empleo centrados en startups",
      blocks: [
        {
          type: "p",
          text: "Los portales especializados en startups, como [Wellfound](https://wellfound.com) (antes AngelList Talent) y [Built In](https://builtin.com), reúnen ofertas de muchas empresas jóvenes en un solo lugar. Sirven para explorar una ciudad o un puesto. Antes de postularte, abre la página de empleo de la propia empresa para comprobar que la oferta sigue publicada.",
        },
      ],
    },
    {
      id: "follow-the-funding",
      title: "6. Sigue el dinero",
      blocks: [
        {
          type: "p",
          text: "Una startup que acaba de cerrar una ronda de financiación suele contratar a continuación, a veces antes de publicar las ofertas. Dos formas de detectarla:",
        },
        {
          type: "ul",
          items: [
            "**Noticias de financiación:** los medios de tecnología y los anuncios de los inversores dan el nombre de la empresa, la ronda y los inversores.",
            "**Form D de la SEC (solo Estados Unidos):** muchas empresas estadounidenses presentan un aviso Form D en los 15 días siguientes a su primera venta de acciones en una ronda privada, y los registros son públicos ([SEC](https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/form-d), en inglés). Busca el nombre de una empresa en [EDGAR](https://www.sec.gov/edgar/search/) para ver cuándo presentó el último. No todas las rondas aparecen ahí.",
          ],
        },
        {
          type: "p",
          text: `La página gratuita de [señales de contratación](${SEO_PATHS.hiringSignals}) de Otto muestra qué empresas publicaron ofertas para un puesto o una habilidad en las últimas semanas, contadas a partir de las páginas de empleo de las propias empresas.`,
        },
      ],
    },
    {
      id: "reach-people-directly",
      title: "7. Escribe directamente a fundadores y primeros empleados",
      blocks: [
        {
          type: "p",
          text: "En una startup pequeña, quien lee las candidaturas suele ser un fundador. Harj Taggar, de YC, dice que la red de contactos personal es, con diferencia, la fuente más importante para las primeras contrataciones de una startup ([Y Combinator](https://www.ycombinator.com/blog/how-to-hire-your-first-engineer), en inglés). No puedes fingir una red de contactos, pero sí entrar en una: un mensaje breve y concreto a un fundador sobre su producto te mete en ella.",
        },
        {
          type: "example",
          title: "Un mensaje a una fundadora",
          context: "Inventado; enviado después de usar el producto",
          text: "Hola, Lucía: llevo dos meses usando Ledgerly para las facturas de nuestra panadería, y la conexión con el banco ha sido la más sencilla que he probado. Soy responsable de atención al cliente, con cuatro años en una empresa de pagos, y vi que la empresa busca a su primera persona de soporte. ¿Te vendría bien una llamada de 15 minutos? Gracias, Andrés",
          why: "Demuestra interés real por el producto, da un dato relevante sobre quien escribe y pide algo pequeño.",
        },
      ],
    },
    {
      id: "filter-by-stage",
      title: "Filtra por etapa antes de postularte",
      blocks: [
        {
          type: "p",
          text: "“Startup” incluye desde una empresa de tres personas hasta una a punto de salir a bolsa. Decide qué etapa te encaja y compruébala antes de dedicar tiempo a una candidatura.",
        },
        {
          type: "table",
          caption: "Las etapas de una startup, en palabras sencillas",
          head: ["Etapa", "Cómo suele ser", "Encaja si buscas"],
          rows: [
            [
              "Presemilla y semilla (pre-seed y seed)",
              "Fundadores y un equipo pequeño, un producto que aún cambia, dinero de los primeros inversores",
              "El puesto más amplio y el mayor riesgo",
            ],
            [
              "Serie A",
              "Un producto por el que algunos clientes pagan, los primeros equipos de verdad en formación",
              "Ser responsable de un área, con algo más de estabilidad",
            ],
            [
              "Serie B y posteriores",
              "Crecimiento rápido, más mandos y procesos, equipos más grandes",
              "Ritmo de startup con puestos y sueldos más claros",
            ],
          ],
        },
        {
          type: "p",
          text: "Encontrarás la etapa en las noticias de financiación, en las bolsas de empleo de los inversores, en los anuncios de la propia empresa o preguntando. El tamaño de las rondas varía mucho, así que toma las etiquetas como una guía aproximada.",
        },
      ],
    },
    {
      id: "judge-the-startup",
      title: "Cómo valorar una startup en diez minutos",
      blocks: [
        {
          type: "ul",
          items: [
            "**¿El producto está en marcha?** Regístrate o mira una demo. ¿Alguien lo usa?",
            "**¿Quién la respalda, y desde cuándo?** Una ronda reciente con inversores conocidos es mejor señal que una de hace tres años.",
            "**¿El equipo crece?** Mira a la gente de la empresa en LinkedIn y cuánto tiempo se queda.",
            "**¿Quiénes son los fundadores?** ¿Han trabajado antes en este problema?",
            "**¿La oferta es concreta?** Un primer proyecto claro es mejor que una lista con todas las habilidades imaginables.",
          ],
        },
        {
          type: "p",
          text: `Cuando llegues a la entrevista, usa nuestras [preguntas para hacerle a una startup antes de entrar](${blogPath("questions-to-ask-a-startup-before-joining")}). ¿Aún no sabes si una startup es para ti? Lee [startup o gran empresa](${blogPath("startup-vs-big-company")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Dónde publican sus ofertas las startups?",
      answer:
        "Sobre todo en su propia página de empleo, que suele funcionar con un software de selección como Ashby, Greenhouse o Lever. Muchas también publican en Work at a Startup de YC (si YC las financió), en el hilo “Who is hiring?” de Hacker News, en las bolsas de empleo de sus inversores y en portales centrados en startups.",
    },
    {
      question: "¿Cómo encuentro trabajo en remoto en startups?",
      answer:
        "Añade “remote” a una búsqueda site: en jobs.ashbyhq.com, job-boards.greenhouse.io o jobs.lever.co, busca REMOTE en el hilo de Hacker News y explora la sección de remoto de la bolsa de empleo de YC. Comprueba si el “remoto” se limita a un país.",
    },
    {
      question: "¿Las startups publican sus ofertas en LinkedIn?",
      answer:
        "Algunas sí, pero muchas startups en fase temprana publican solo en su propia página de empleo o en redes de fundadores. Buscar directamente en su software de selección encuentra ofertas que nunca llegan a LinkedIn.",
    },
    {
      question: "¿Cómo sé en qué etapa está una startup?",
      answer:
        "Busca su última ronda de financiación en las noticias o en los anuncios de la empresa, mira quién la respalda en las bolsas de empleo de los inversores, busca un Form D en EDGAR de la SEC si es una empresa de Estados Unidos, o pregúntaselo directamente al reclutador.",
    },
    {
      question: "¿Puedo escribir directamente al fundador de una startup?",
      answer:
        "Sí, si el mensaje es breve y concreto. Di qué te gusta del producto, un dato que muestre que puedes ayudar y pide algo pequeño. Los mensajes cortos son más fáciles de responder.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "scamCheck"],
  related: [
    "how-to-get-a-job-at-a-yc-startup",
    "questions-to-ask-a-startup-before-joining",
    "startup-vs-big-company",
  ],
};

export default article;
