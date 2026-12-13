import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "resume-for-ai-screening",
  title: "Cómo hacer un CV para los filtros de IA en 2026",
  crumb: "CV para filtros de IA",
  description:
    "Qué revisa la IA que filtra currículums en Workday, Greenhouse, Ashby y otros, según sus manuales, y cómo escribir un CV que pruebe cada requisito.",
  topic: "Currículum",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "La IA de los programas de selección reales hace sobre todo una cosa: compara tu currículum con los requisitos de la oferta, uno a uno, y le enseña el resultado a un reclutador. Así que el CV que funciona es el que tiene una línea clara y cierta para cada requisito imprescindible, con las mismas palabras de la oferta.",
  top: {
    kind: "template",
    title: "El mapa de requisitos",
    intro:
      "Rellena un bloque como este por cada requisito imprescindible de la oferta, normalmente entre tres y seis. Un requisito sin línea que lo pruebe es un hueco que arreglar o sobre el que ser honesto.",
    parts: [
      {
        label: "Requisito",
        hint: "Copiado de la oferta, palabra por palabra",
        text: "[el requisito tal como lo escribe la oferta, por ejemplo “3 años o más de SQL” o “experiencia gestionando proveedores”]",
      },
      {
        label: "Línea de prueba",
        hint: "La línea del CV que lo demuestra",
        text: "[verbo de acción] [qué hiciste con ello] [para quién o a qué escala], [el resultado], usando [la palabra de la oferta para esa habilidad]",
      },
      {
        label: "Dónde va",
        hint: "Para que quien lee la encuentre rápido",
        text: "[puesto, empresa y fechas, o el proyecto al que pertenece]",
      },
      {
        label: "Hueco",
        hint: "Solo si no hay línea de prueba",
        text: "[un ejemplo real que dejaste fuera y puedes añadir, o bien: todavía no, así que apréndelo o descarta esta oferta]",
      },
    ],
  },
  sections: [
    {
      id: "what-ai-screening-means",
      title: "Qué significa “filtro con IA” en los productos reales",
      blocks: [
        {
          type: "p",
          text: "Los artículos sobre filtros con IA suelen quedarse en lo vago. Los fabricantes del software son más concretos. Esto es lo que dice su propia documentación (en inglés) sobre lo que hace su IA:",
        },
        {
          type: "table",
          caption: "Funciones de filtro con IA, según la documentación de cada fabricante",
          head: ["Producto", "Qué hace la IA", "Fuente"],
          rows: [
            [
              "Workday HiredScore",
              "Si la empresa activa la calificación nueva, compara cada requisito de la oferta con tu currículum; cumplir todos los básicos te da una A o una B.",
              "[Workday](https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html)",
            ],
            [
              "Greenhouse Talent Matching",
              "Etiqueta a cada candidato desde **Strong match** hasta **Limited match**. Greenhouse dice que nunca hace avanzar ni descarta a nadie por sí sola.",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching)",
            ],
            [
              "Revisión con IA de Ashby",
              "Marca cada criterio del equipo como cumplido, no cumplido o sin decidir; los reclutadores pueden ordenar por la parte cumplida.",
              "[Ashby](https://docs.ashbyhq.com/ai-assisted-application-review)",
            ],
            [
              "Workable Agent",
              "Te puntúa según los requisitos del equipo, y los imprescindibles cuentan doble. Marca un requisito como **Unknown** cuando tu currículum no dice lo suficiente.",
              "[Workable](https://help.workable.com/hc/en-us/articles/38381544828695-Using-the-Workable-Agent)",
            ],
            [
              "SAP SuccessFactors",
              "Saca las habilidades de tu currículum y las separa en coincidencias exactas y habilidades que faltan.",
              "[SAP Learning](https://learning.sap.com/courses/sap-successfactors-recruiting-recruiter-experience-academy/using-ai-in-sap-successfactors-recruiting_fe692003-a8d0-4160-81fa-687a6a82b3a8)",
            ],
            [
              "Teamtailor Co-pilot",
              "Te compara con los criterios que escribe el equipo: cumplido, no cumplido o un guion cuando hay muy poca información.",
              "[Teamtailor](https://support.teamtailor.com/en/articles/10209597-co-pilot-candidate-screening)",
            ],
          ],
        },
        {
          type: "p",
          text: "Se ven dos patrones. Primero, casi todas son funciones que la empresa decide activar, así que dos empresas con el mismo sistema pueden filtrar de forma distinta. Segundo, revisan los requisitos uno a uno y marcan lo que no encuentran como ausente o desconocido.",
        },
      ],
    },
    {
      id: "one-line-per-requirement",
      title: "Dale a cada requisito imprescindible su propia línea",
      blocks: [
        {
          type: "p",
          text: "Si la IA revisa “experiencia gestionando proveedores” como un criterio, busca pruebas exactamente de eso. Un CV que solo menciona proveedores dentro de un párrafo largo sobre operaciones puede volver como desconocido. Usa el mapa de requisitos de arriba: un requisito, una línea de prueba.",
        },
        {
          type: "example",
          title: "Un requisito, una línea",
          context: "Inventado: una oferta pide “experiencia gestionando proveedores”",
          text: "Gestioné 6 proveedores de limpieza y seguridad en 3 oficinas, renegocié 2 contratos y reduje el presupuesto de instalaciones en 40.000 dólares al año.",
          why: "Usa la expresión de la oferta (“gestionando proveedores”), da la escala y termina en un resultado, así que una persona o una IA puede relacionarla con el requisito de una sola lectura.",
        },
        {
          type: "p",
          text: `Para un patrón rápido con el que escribir líneas así, mira la [fórmula XYZ para el currículum](${blogPath("xyz-resume-formula")}).`,
        },
      ],
    },
    {
      id: "exact-words",
      title: "Las palabras exactas siguen importando",
      blocks: [
        {
          type: "p",
          text: "Las calificaciones con IA conviven con la búsqueda por palabras clave de siempre; no la sustituyen. El filtro de palabras clave de Greenhouse solo cuenta una palabra si coincide exactamente con la que busca el reclutador ([Greenhouse](https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering)), y Taleo busca palabras exactas salvo que el reclutador active los términos relacionados (Related Terms) ([Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html)).",
        },
        {
          type: "p",
          text: "Así que escribe la habilidad como la escribe la oferta. Si la oferta dice “Google Analytics 4” y tú pusiste “GA”, usa la versión de la oferta, al menos una vez. Y si la oferta está en inglés aunque el puesto sea en tu país, usa sus términos en inglés para las habilidades técnicas.",
        },
      ],
    },
    {
      id: "skills-list-is-not-proof",
      title: "Una lista de habilidades no es una prueba",
      blocks: [
        {
          type: "p",
          text: "Un bloque de 30 habilidades al final de la página ayuda un poco a la búsqueda por palabras clave y muy poco a la calificación con IA. El lector de currículums de Workday nunca rellena el campo de habilidades (Skills) a partir de tu CV ([Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html)), y Winston, de SmartRecruiters, deduce habilidades a partir de tus puestos ([SAP Learning](https://learning.sap.com/courses/smartrecruiters-for-sap-successfactors-academy/introducing-winston-match_f55ee6b8-e404-4ef4-87fa-056cab22f2ef)).",
        },
        {
          type: "p",
          text: "Mantén una sección corta de habilidades si quieres, pero mete cada habilidad importante en una línea que te muestre usándola. Los nombres de tus puestos también cuentan: si el tuyo era poco habitual, añade el nombre común entre paréntesis, por ejemplo “Héroe del cliente (Especialista de atención al cliente)”.",
        },
      ],
    },
    {
      id: "no-stuffing",
      title: "Nada de rellenar con palabras clave ni de texto en blanco",
      blocks: [
        {
          type: "p",
          text: `Esconder la descripción del puesto en texto blanco, o repetir una palabra clave diez veces, es un truco viejo que sale mal. El software de selección copia el texto de tu archivo, oculto o no, así que el reclutador puede acabar leyendo tu bloque oculto como texto normal. Sube tu archivo al [revisor de currículum](${SEO_PATHS.resumeChecker}) gratuito para ver exactamente qué extrae el software.`,
        },
        {
          type: "p",
          text: "Rellenar tampoco sirve para el filtro de IA que intentas pasar: un criterio como “experiencia gestionando proveedores” pide pruebas, y una frase repetida no es una prueba.",
        },
      ],
    },
    {
      id: "used-ai-to-write-it",
      title: "¿Notan los reclutadores que usaste IA para escribirlo?",
      blocks: [
        {
          type: "p",
          text: `No hay un detector fiable para eso, y ninguno de los fabricantes de arriba dice que su filtro lo busque. Los riesgos reales son más simples: líneas que suenan igual que las de todo el mundo y logros que no sabes explicar en una entrevista de trabajo. Si una herramienta de IA escribió una línea, comprueba que es cierta, que puedes hablar de ella dos minutos y que suena a ti. Para instrucciones que lo mantengan honesto, mira [cómo adaptar tu currículum con ChatGPT](${blogPath("tailor-resume-with-chatgpt")}).`,
        },
        {
          type: "tool",
          tool: "aiResumeCheck",
          text: "Pega tu currículum en el revisor gratuito de CV escrito con IA para ver qué líneas suenan a texto genérico de IA y cómo hacer que suenen a ti.",
        },
      ],
    },
    {
      id: "layout",
      title: "El diseño sigue importando",
      blocks: [
        {
          type: "p",
          text: `La IA solo puede calificar lo que el software consiguió leer. Greenhouse dice que las columnas, las tablas y los datos de contacto en el encabezado, el pie de página o un cuadro de texto confunden a su lector de currículums ([Greenhouse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)), y Lever no puede leer imágenes ([Lever](https://help.lever.co/s/article/Understanding-Resume-Parsing)). Un archivo de una sola columna con texto real es la opción segura. En España y Latinoamérica es habitual poner foto en el CV; en una candidatura por ATS o para una empresa de fuera, mejor déjala fuera, porque no se lee como texto. Más en [¿puede un ATS leer un CV en PDF, de Canva o a dos columnas?](${blogPath("can-ats-read-pdf")}).`,
        },
        {
          type: "p",
          text: `Para ver qué documenta cada sistema de selección, mira nuestra [guía de sistemas de selección](${SEO_PATHS.ats}), empezando por [Workday](${atsPath("workday")}) y [Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "check-it",
      title: "Compáralo con la oferta antes de postularte",
      blocks: [
        {
          type: "tool",
          tool: "jobMatch",
          text: "Pega la oferta y tu currículum en la comparación gratuita con la oferta. Te enumera las habilidades que nombra la oferta y cuáles muestra tu CV, lo que te rellena casi todo el mapa de requisitos.",
        },
        {
          type: "p",
          text: `Después lee [cómo pasar los filtros del ATS](${blogPath("how-to-get-past-ats")}) para las partes del filtro que no tienen nada de IA, como las preguntas eliminatorias del formulario.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿La IA lee ahora los currículums?",
      answer:
        "En muchos sistemas sí, pero normalmente solo cuando la empresa lo activa. Workday HiredScore, Greenhouse, Ashby, Workable, SAP y Teamtailor documentan funciones de IA que comparan tu currículum con los requisitos de la oferta y muestran el resultado a un reclutador.",
    },
    {
      question: "¿Me puede descartar automáticamente un filtro con IA?",
      answer:
        "Los fabricantes describen la IA sobre todo como una ayuda que califica o etiqueta para el reclutador. Greenhouse dice que su Talent Matching nunca hace avanzar ni descarta a nadie por sí solo. Los descartes automáticos están documentados sobre todo para las respuestas del formulario, como las preguntas eliminatorias.",
    },
    {
      question: "¿Qué palabras clave debo usar para los filtros de IA?",
      answer:
        "Las de la oferta, para habilidades que tengas de verdad, escritas como las escribe la oferta. Pon cada una en una línea que te muestre usándola, no solo en una lista de habilidades.",
    },
    {
      question: "¿Necesito un currículum distinto para cada oferta?",
      answer:
        "Necesitas una versión distinta de las primeras líneas y de cómo redactas los requisitos imprescindibles. Tu trayectoria es la misma; qué líneas pones primero y qué palabras usas deben seguir a la oferta.",
    },
    {
      question: "¿Está bien usar ChatGPT para escribir mi CV?",
      answer:
        "Sí, como borrador. Comprueba que cada línea es cierta, que puedes explicarla en una entrevista y que no suena a texto genérico de IA. Una línea que no puedes respaldar hace más daño que una sencilla.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "aiResumeCheck"],
  related: ["tailor-resume-with-chatgpt", "how-to-get-past-ats", "xyz-resume-formula"],
};

export default article;
