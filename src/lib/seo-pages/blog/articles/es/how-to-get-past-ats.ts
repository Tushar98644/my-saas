import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, comparePath } from "../../../paths";

const article: BlogArticle = {
  slug: "how-to-get-past-ats",
  title: "Cómo pasar el filtro ATS: lo que dicen sus fabricantes",
  crumb: "Cómo pasar el filtro ATS",
  description:
    "Cómo pasar el filtro ATS según sus propios fabricantes: qué filtran de verdad Greenhouse, Workday y Taleo, qué es un mito y las 4 cosas que controlas.",
  topic: "ATS",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Un sistema de seguimiento de candidatos (ATS) sobre todo guarda, busca y ordena candidaturas; la mayoría de las decisiones las siguen tomando personas. Los rechazos automáticos que sí existen vienen sobre todo de las respuestas del formulario. Para pasar el filtro, dale un archivo que pueda leer, las palabras exactas de las habilidades que de verdad tienes y respuestas honestas en el formulario.",
  top: {
    kind: "tool",
    tool: "resumeChecker",
    title: "Primero, mira lo que lee el software",
    intro:
      "Sube tu currículum al revisor de currículum gratuito para ver el texto que el software de selección extrae de él y qué comprobaciones del archivo pasa. No hace falta cuenta.",
  },
  sections: [
    {
      id: "what-an-ats-does",
      title: "Qué hace realmente un ATS",
      blocks: [
        {
          type: "p",
          text: "Un ATS es la base de datos de candidatos de la empresa. Según las páginas de ayuda de sus propios fabricantes, hace cuatro cosas:",
        },
        {
          type: "ol",
          items: [
            "**Guarda** tu candidatura: copia el texto de tu currículum en campos y conserva el archivo.",
            "**Gestiona el formulario:** las preguntas de la solicitud, incluidas algunas que pueden rechazar ciertas respuestas automáticamente.",
            "**Busca:** los reclutadores filtran candidatos por palabras clave, ubicación y respuestas.",
            "**Ordena:** algunos sistemas clasifican o puntúan a los candidatos frente al puesto, a menudo con IA que la empresa activa.",
          ],
        },
        {
          type: "p",
          text: "Solo la segunda, el formulario, dice que no de forma habitual sin que intervenga una persona. El resto decide a quién se lee primero y quién aparece en una búsqueda.",
        },
      ],
    },
    {
      id: "myth-vs-fact",
      title: "Mito y realidad, según la documentación de los fabricantes",
      blocks: [
        {
          type: "table",
          caption:
            "Afirmaciones habituales sobre el ATS, contrastadas con la documentación de sus fabricantes (en inglés)",
          head: ["Mito", "Qué dice la documentación", "Fuente"],
          rows: [
            [
              "El ATS lee tu currículum y descarta la mayoría",
              "La IA de Greenhouse etiqueta a los candidatos desde Strong match hasta Limited match y, según Greenhouse, nunca hace avanzar ni rechaza a nadie por sí sola.",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching)",
            ],
            [
              "Nunca se rechaza nada automáticamente",
              "La empresa puede configurar el formulario para rechazar automáticamente algunas respuestas a preguntas de sí/no o de elegir de una lista.",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject)",
            ],
            [
              "Las palabras parecidas también cuentan",
              "En el filtro por palabras clave de Greenhouse, una palabra solo cuenta si coincide exactamente con la que buscó el reclutador. Taleo busca palabras exactas salvo que el reclutador active Related Terms (términos relacionados).",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering), [Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html)",
            ],
            [
              "Los PDF no se pueden leer",
              "La búsqueda por palabras clave de Taleo lee archivos PDF, Word, RTF, texto y HTML. El problema son los escaneos y las imágenes, no los PDF en sí.",
              "[Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html), [SAP](https://userapps.support.sap.com/sap/support/knowledge/en/2081576)",
            ],
            [
              "Ya vale cualquier diseño",
              "Greenhouse dice que las columnas, las tablas y los datos de contacto en el encabezado, el pie de página o un cuadro de texto confunden a su lector de currículums.",
              "[Greenhouse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)",
            ],
            [
              "Basta con una sección de habilidades",
              "El lector de currículums de Workday nunca rellena el campo Habilidades a partir de tu currículum.",
              "[Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html)",
            ],
          ],
        },
        {
          type: "note",
          text: "**Sobre la famosa estadística de rechazos.** Leerás a menudo que el software rechaza la mayoría de los currículums antes de que los vea una persona. Hiration rastreó esa cifra hasta un estudio que nunca se publicó, de una empresa de redacción de currículums que ya no existe, hacia 2012 ([Hiration](https://www.hiration.com/blog/ats-auto-reject-resume-myth/), en inglés). Tampoco encontramos ninguna documentación de fabricante que la respalde.",
        },
      ],
    },
    {
      id: "where-rejection-is-automatic",
      title: "Dónde el rechazo automático es real: el formulario",
      blocks: [
        {
          type: "p",
          text: `Casi todos los fabricantes documentan las preguntas eliminatorias. Una respuesta equivocada a una pregunta descalificante te rechaza en SAP SuccessFactors, y la empresa puede fijar una puntuación mínima en las preguntas puntuadas ([SAP](https://userapps.support.sap.com/sap/support/knowledge/en/2204476)). Las respuestas eliminatorias de Workable te descalifican sin avisarte ([Workable](https://help.workable.com/hc/en-us/articles/115012238688)). Ashby puede rechazar una candidatura en el momento en que se envía, según sus respuestas ([Ashby](https://docs.ashbyhq.com/auto-reject-applications)). Más en [rechazado minutos después de postularte](${blogPath("instant-rejection-knockout-questions")}).`,
        },
        {
          type: "ul",
          items: [
            "Lee dos veces cada pregunta de sí/no. “¿Necesitas, ahora o en el futuro, patrocinio de visado?” no es lo mismo que “¿Tienes permiso para trabajar?”.",
            "Responde con la verdad. Un “sí” falso para pasar una pregunta eliminatoria puede salir a la luz más tarde, en la oferta o en una verificación de antecedentes, y eso es peor.",
            "Mantén tus respuestas coherentes entre vacantes de la misma empresa. Muchos sistemas guardan un único perfil de candidato por persona en cada empresa.",
          ],
        },
      ],
    },
    {
      id: "search",
      title: "Búsqueda: las palabras exactas siguen importando",
      blocks: [
        {
          type: "p",
          text: "Cuando un reclutador filtra un montón de candidatos por palabra clave, el sistema busca la palabra que escribió. Si la oferta dice “Salesforce” y tu currículum dice “CRM”, puede que no aparezcas. Usa las palabras de la propia oferta para las habilidades que de verdad tienes, escritas igual, e incluye la forma corta y la larga cuando quede natural (“posicionamiento en buscadores (SEO)”). Si la oferta está en inglés, usa también los términos en inglés.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Pega la oferta y tu currículum en la comprobación de compatibilidad gratuita para ver qué habilidades nombra la oferta y cuáles aparecen en tu CV.",
        },
      ],
    },
    {
      id: "sorting-and-ai",
      title: "Clasificación y notas de IA: una línea por cada requisito",
      blocks: [
        {
          type: "p",
          text: "Las funciones de IA más recientes te comparan con los requisitos del puesto uno a uno, y normalmente es la empresa la que tiene que activarlas:",
        },
        {
          type: "ul",
          items: [
            "Cuando una empresa activa la nueva calificación de Workday HiredScore, esta compara cada requisito de la oferta con tu currículum; cumplir todos los básicos da una A o una B ([Workday](https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html)).",
            "La revisión con IA de Ashby marca cada criterio del equipo como cumplido, no cumplido o sin decidir, y los reclutadores pueden ordenar por la proporción de criterios cumplidos ([Ashby](https://docs.ashbyhq.com/ai-assisted-application-review)).",
            "El Workable Agent te puntúa frente a los requisitos del equipo, y los imprescindibles cuentan el doble ([Workable](https://help.workable.com/hc/en-us/articles/38381544828695-Using-the-Workable-Agent)).",
          ],
        },
        {
          type: "p",
          text: `La lección es la misma en todos: si cumples un requisito, dale una línea en tu currículum que lo demuestre. Más en [cómo escribir un currículum para la selección con IA](${blogPath("resume-for-ai-screening")}).`,
        },
      ],
    },
    {
      id: "what-you-control",
      title: "Lo que tú controlas",
      blocks: [
        {
          type: "ol",
          items: [
            `**Un archivo que el software pueda leer.** Una columna, datos de contacto en el cuerpo, texto real en lugar de imágenes. Si tu CV lleva foto, como es habitual en España y Latinoamérica, que no tape ni sustituya ningún texto. Compruébalo con el [revisor de currículum](${SEO_PATHS.resumeChecker}) gratuito y mira [si el ATS lee un CV en PDF o a dos columnas](${blogPath("can-ats-read-pdf")}).`,
            "**Las palabras exactas** de la oferta para las habilidades que de verdad tienes.",
            "**Una línea por cada requisito imprescindible**, con lo que hiciste y el resultado.",
            "**Respuestas honestas y cuidadosas en el formulario**, porque ahí es donde se producen la mayoría de los rechazos automáticos.",
          ],
        },
        {
          type: "p",
          text: `Cada sistema funciona un poco distinto. Nuestra [guía de sistemas de selección](${SEO_PATHS.ats}) reúne lo que documenta cada fabricante, como [Greenhouse](${atsPath("greenhouse")}), [Workday](${atsPath("workday")}) y [Taleo](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "ats-score-tools",
      title: "Qué miden las herramientas de “puntuación ATS”, y qué no",
      blocks: [
        {
          type: "p",
          text: "Muchas webs de currículums venden una “puntuación ATS”. Ninguno de los fabricantes de arriba publica una puntuación que puedas comprobar, así que estas herramientas miden su propia idea de coincidencia: normalmente cuántas palabras de la oferta aparecen en tu currículum, más algunas comprobaciones de formato. Eso puede ayudarte a detectar una habilidad que falta. No puede decirte cómo configuró su sistema una empresa concreta, qué funciones de IA activó ni qué buscará un reclutador.",
        },
        {
          type: "p",
          text: `Trata cualquier puntuación como una lista de tareas, no como un aprobado. Para ver cómo se compara una herramienta de puntuación conocida con Otto, mira [nuestra comparativa con Jobscan](${comparePath("jobscan")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿El ATS rechaza currículums automáticamente?",
      answer:
        "Rara vez por el currículum solo. Los rechazos automáticos documentados vienen de las respuestas del formulario, como preguntas eliminatorias sobre el permiso de trabajo o una licencia obligatoria. El currículum sobre todo se guarda, se busca y, si la empresa lo activa, se puntúa para un reclutador.",
    },
    {
      question: "¿Es verdad que la mayoría de los currículums nunca llegan a una persona?",
      answer:
        "No encontramos ninguna fuente que lo respalde. La estadística popular se remonta a una afirmación nunca publicada de una empresa que ya no existe, y la documentación de los fabricantes describe a reclutadores que buscan y ordenan candidaturas, no a un software que las borra.",
    },
    {
      question: "¿Debo copiar la descripción del puesto en mi currículum?",
      answer:
        "No. Usa las palabras exactas de la oferta para las habilidades y herramientas que de verdad tienes, en líneas que muestren cómo las usaste. Pegar la descripción, o esconderla en texto blanco, no demuestra nada a la persona que lee tu currículum.",
    },
    {
      question: "¿Qué es mejor para un ATS, PDF o Word?",
      answer:
        "Los dos funcionan en la mayoría de los sistemas si contienen texto real. La búsqueda de Taleo lee ambos. Evita los PDF escaneados y los archivos hechos con imágenes, que según SAP no se leen bien.",
    },
    {
      question: "¿Un ATS puede leer un currículum a dos columnas?",
      answer:
        "A menudo, mal. Greenhouse incluye las columnas y las tablas entre lo que confunde a su lector de currículums. Una sola columna es la opción más segura.",
    },
  ],
  tools: ["resumeChecker", "jobMatch", "bulletChecker"],
  related: ["instant-rejection-knockout-questions", "can-ats-read-pdf", "resume-for-ai-screening"],
};

export default article;
