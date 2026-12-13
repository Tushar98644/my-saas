import { FREE_JOB_MATCHES, PLANS, TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "why-am-i-not-getting-interviews",
  title: "¿Por qué no me llaman para entrevistas? Revisa tu CV",
  crumb: "Por qué no me llaman",
  description:
    "¿No te llaman para entrevistas? Haz cuatro revisiones gratis en 10 minutos: si el software lee tu CV, si muestras resultados, si encajas y tu nivel.",
  topic: "Búsqueda de empleo",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Cuando envías candidaturas y no vuelve nada, la causa suele ser una de cuatro: el software no puede leer tu archivo, tus líneas no muestran resultados, tu currículum no muestra los requisitos imprescindibles de la oferta o apuntas al nivel equivocado. Puedes comprobar las cuatro en unos diez minutos, gratis.",
  top: {
    kind: "checklist",
    title: "El diagnóstico de 10 minutos",
    intro:
      "Elige una oferta que de verdad te interese y haz estas cuatro revisiones en orden. Para en la primera que falle, arréglala y pasa a la siguiente.",
    items: [
      "¿Puede el software leer tu archivo? Súbelo al revisor de currículum gratuito y compara el texto que extrae con lo que escribiste. (2 minutos)",
      "¿Tus líneas muestran resultados? Pega tus logros en el revisor de logros gratuito y reescribe los que marque. (3 minutos)",
      "¿Tu currículum muestra los requisitos imprescindibles de esta oferta? Pega la oferta y tu CV en la comparación gratuita con la oferta y lee las habilidades que faltan. (3 minutos)",
      "¿Apuntas al nivel adecuado? Pega la oferta en el revisor de ofertas gratuito para ver qué piden ofertas abiertas parecidas. (2 minutos)",
    ],
  },
  sections: [
    {
      id: "start-with-your-numbers",
      title: "Empieza por tus propias cifras",
      blocks: [
        {
          type: "p",
          text: "Antes de cambiar nada, cuenta dos cosas del último mes: cuántas candidaturas enviaste y cuántas recibieron respuesta de una persona (un correo de un reclutador, una llamada de preselección, una invitación a una entrevista de trabajo). Los correos automáticos de “hemos recibido tu candidatura” no cuentan. El patrón te dice dónde mirar primero.",
        },
        {
          type: "table",
          caption: "A qué suele apuntar tu patrón",
          head: ["Lo que ves", "Causa probable", "Empieza por"],
          rows: [
            [
              "Ninguna respuesta, en ningún tipo de oferta",
              "El archivo, las líneas o el encaje",
              "Revisiones 1, 2 y 3",
            ],
            [
              "Rechazos en minutos u horas",
              "Una respuesta del formulario, no tu currículum",
              "Las respuestas del formulario, en la revisión 3",
            ],
            [
              "Te llaman reclutadores, pero no hay entrevistas después",
              "El nivel, el sueldo o cómo cuentas tu historia",
              "La revisión 4 y luego tu presentación",
            ],
            [
              "Solo te responden en un tipo de oferta",
              "Ahí encajas mejor",
              "Postúlate a más ofertas como esas",
            ],
          ],
        },
        {
          type: "p",
          text: `Una cosa más que descartar: algunas ofertas no son vacantes reales. Si casi todo tu silencio viene de unas pocas empresas que parecen publicar la misma oferta una y otra vez, lee [cómo saber si es una oferta fantasma](${blogPath("is-it-a-ghost-job")}).`,
        },
      ],
    },
    {
      id: "check-1-reading",
      title: "Revisión 1: ¿puede el software leer tu archivo?",
      blocks: [
        {
          type: "p",
          text: "Los sistemas de selección (ATS) copian el texto de tu archivo en sus propios campos, y luego los reclutadores buscan en ese texto. Si la copia sale desordenada, puede que un reclutador que busca tus habilidades nunca te vea. Los fabricantes lo dicen abiertamente:",
        },
        {
          type: "ul",
          items: [
            "**Greenhouse** no puede leer currículums de más de 2,5 MB, y las columnas, las tablas y los datos de contacto en el encabezado, el pie de página o un cuadro de texto le dan problemas ([centro de ayuda de Greenhouse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)).",
            "**Lever** no puede leer imágenes, ni probablemente ningún archivo cuyo texto no puedas seleccionar ([centro de ayuda de Lever](https://help.lever.co/s/article/Understanding-Resume-Parsing)).",
            "**Workday** dice que lo que lee depende del diseño del archivo y del orden de las palabras, y que los archivos sin imágenes funcionan mejor ([documentación de Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html)).",
          ],
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Sube tu currículum al revisor de currículum gratuito. Comprueba que tu nombre, correo y teléfono salen arriba, y que cada puesto aparece junto a su empresa y sus fechas. Si dos columnas salen mezcladas, ese es tu primer arreglo.",
        },
        {
          type: "p",
          text: "Los arreglos habituales: una sola columna, los datos de contacto en el cuerpo y no en el encabezado, nada de texto dentro de imágenes y un PDF exportado desde un procesador de textos, no escaneado. Si pones foto, como es habitual en España y Latinoamérica, que no contenga texto; para empresas de fuera o candidaturas por ATS, plantéate quitarla.",
        },
      ],
    },
    {
      id: "check-2-lines",
      title: "Revisión 2: ¿tus líneas muestran resultados?",
      blocks: [
        {
          type: "p",
          text: "Cuando una persona abre tu currículum, cada línea tiene unos segundos para decir qué hiciste y qué salió de ello. Las líneas que solo enumeran funciones (“Responsable de los correos de clientes”) suenan igual que las de todo el mundo.",
        },
        {
          type: "example",
          title: "Antes y después",
          context: "Una línea inventada de atención al cliente",
          text: "Antes: Responsable de responder las incidencias de clientes. Después: Respondí unas 60 incidencias al día por correo y chat, y escribí 12 artículos de ayuda que redujeron las preguntas repetidas sobre facturación.",
          why: "La segunda versión empieza con un verbo, da la escala y termina en un resultado que le importa a un responsable.",
        },
        {
          type: "p",
          text: `El [revisor de logros del currículum](${SEO_PATHS.bulletChecker}) gratuito marca las líneas que empiezan flojas, no dicen el resultado o tiran de frases hechas. Para un patrón sencillo con el que reescribirlas, mira la [fórmula XYZ para el currículum, con 30 ejemplos](${blogPath("xyz-resume-formula")}).`,
        },
      ],
    },
    {
      id: "check-3-must-haves",
      title: "Revisión 3: ¿tu CV muestra los requisitos de esta oferta?",
      blocks: [
        {
          type: "p",
          text: "Casi todas las ofertas de empleo tienen de tres a seis requisitos reales escondidos entre los deseables. El software de selección suele revisarlos uno a uno:",
        },
        {
          type: "ul",
          items: [
            "En el filtro de palabras clave de Greenhouse, una palabra de tu candidatura solo cuenta si coincide exactamente con la que busca el reclutador ([centro de ayuda de Greenhouse](https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering)).",
            "Cuando una empresa activa la calificación nueva de Workday HiredScore, esta compara cada requisito de la oferta con tu currículum, uno a uno ([notas de versión de Workday](https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html)).",
            "Con la revisión por IA activada, Ashby marca cada criterio del equipo como cumplido, no cumplido o sin decidir ([documentación de Ashby](https://docs.ashbyhq.com/ai-assisted-application-review)).",
          ],
        },
        {
          type: "p",
          text: "Así que cada requisito imprescindible que cumples de verdad necesita una línea que lo demuestre, con las palabras de la oferta. Si la oferta dice “gestión de stakeholders” y tu currículum dice “trabajé con otros equipos”, una búsqueda con la expresión de la oferta no te encontrará.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Pega la oferta y tu currículum en la comparación gratuita con la oferta. Te enumera las habilidades que nombra la oferta y cuáles muestra tu CV, así ves los huecos en una sola pantalla.",
        },
        {
          type: "note",
          text: `**Revisa también tus respuestas del formulario.** Muchos sistemas dejan que la empresa rechace candidaturas automáticamente según las respuestas a preguntas de sí o no, como el permiso de trabajo o una licencia obligatoria ([Greenhouse](https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject), [Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7)). Si te rechazan en unas horas, suele ser por una respuesta del formulario, no por tu currículum. Responde con la verdad, y siempre igual. Más en [rechazado minutos después de postularte](${blogPath("instant-rejection-knockout-questions")}).`,
        },
        {
          type: "p",
          text: `Para ver cómo leen los requisitos los filtros con IA, mira [cómo hacer un CV para los filtros de IA](${blogPath("resume-for-ai-screening")}).`,
        },
      ],
    },
    {
      id: "check-4-level",
      title: "Revisión 4: ¿apuntas al nivel adecuado?",
      blocks: [
        {
          type: "p",
          text: "Un buen currículum tampoco recibe respuestas si apunta al nivel equivocado: puestos sénior con dos años de experiencia, o puestos junior que en realidad esperan cinco. Lee en la oferta los años mínimos y las herramientas que nombra, y compárala con ofertas parecidas.",
        },
        {
          type: "p",
          text: `El [revisor de ofertas de empleo](${SEO_PATHS.jobPostChecker}) gratuito te muestra cuántos años piden ofertas abiertas parecidas del mismo nivel y qué habilidades nombran. Si esta oferta pide mucho más que las demás, quizá se te quede grande. Si estás justo en la media, el problema probablemente está en una de las tres primeras revisiones. Las ofertas para perfiles junior son un caso aparte; mira [ofertas sin experiencia que piden experiencia](${blogPath("entry-level-jobs-requiring-experience")}).`,
        },
      ],
    },
    {
      id: "fewer-better-matched-jobs",
      title: "Postúlate a menos ofertas, pero que encajen mejor",
      blocks: [
        {
          type: "p",
          text: "Enviar más candidaturas casi nunca arregla un problema de encaje; lo repite. El consejo de Indeed ante el silencio después de postularte es centrarse en menos puestos, que encajen mejor y en los que cumplas la mayoría de los requisitos ([Indeed](https://www.indeed.com/news/releases/ghost-jobs-explained)).",
        },
        {
          type: "p",
          text: `Otto lee ofertas abiertas de las propias páginas de empleo de las empresas y las ordena según tu currículum. Una cuenta gratuita te muestra tus ${FREE_JOB_MATCHES} ofertas más afines; ${PLANS.pro.name} te las muestra todas. Con ${PLANS.pro.name}, la extensión de Chrome de Otto también rellena los formularios de Greenhouse, Lever, Ashby y Workday con tu currículum y tus respuestas guardadas, y tú revisas cada respuesta y pulsas Enviar. Mira los [precios](/pricing) para ver qué incluye cada plan.`,
        },
      ],
    },
    {
      id: "apply-early",
      title: "Postúlate mientras la oferta es nueva",
      blocks: [
        {
          type: "p",
          text: `Greenhouse dice que la mayoría de los reclutadores revisan las candidaturas en el orden en que llegan ([blog de Greenhouse](https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job)). Una oferta de esta semana aprovecha mejor tu tiempo que una de hace dos meses, aunque la antigua siga abierta. Más sobre Greenhouse en nuestra [guía de Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "add-a-person",
      title: "Pon a una persona detrás de tu candidatura",
      blocks: [
        {
          type: "p",
          text: "Tu currículum no tiene por qué viajar solo. Después de postularte, busca al reclutador o al responsable del equipo y envíale una nota breve, por LinkedIn o por correo. Una recomendación de alguien de la empresa, aunque solo lo hayas visto una vez, pone un nombre junto a tu candidatura.",
        },
        {
          type: "example",
          title: "Una nota al responsable de contratación",
          context: "Inventada; enviada uno o dos días después de postularte",
          text: "Hola, Dana: acabo de postularme al puesto de analista de datos de tu equipo. Llevo dos años preparando los informes semanales de ventas de una cadena de tiendas regional con SQL y Looker, algo muy parecido a lo que describe la oferta. Si te sirve, puedo enseñarte un panel de ejemplo. Gracias, Sam",
          why: "Nombra el puesto, da una prueba que encaja con la oferta y ofrece algo útil sin pedir una llamada.",
        },
        {
          type: "p",
          text: `Si pasan una o dos semanas sin respuesta, usa una de estas [plantillas de correo de seguimiento](${blogPath("follow-up-email-after-applying")}).`,
        },
      ],
    },
    {
      id: "track-and-adjust",
      title: "Lleva un registro y cambia una cosa por semana",
      blocks: [
        {
          type: "p",
          text: `Ten todas tus candidaturas en una sola lista, con la fecha, el enlace de la oferta, la versión de tu currículum y cualquier respuesta. Cada semana, cambia una sola cosa (el archivo, tus primeras líneas, el tipo de oferta) y mira si las respuestas cambian. Si lo cambias todo a la vez, no sabrás qué funcionó. Para empezar basta una [plantilla gratuita de seguimiento de candidaturas](${blogPath("job-application-tracker-google-sheets")}) en Google Sheets.`,
        },
        {
          type: "p",
          text: `El [seguimiento de candidaturas](${SEO_PATHS.applicationTracker}) de Otto guarda ${TRACKER_LIMITS.free} candidatura con recordatorio de seguimiento en una cuenta gratuita. ${PLANS.pro.name} sigue hasta ${TRACKER_LIMITS.pro.toLocaleString("es")} y actualiza su estado con tus correos de empleo.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Por qué no me llaman para entrevistas si cumplo los requisitos?",
      answer:
        "Cumplir los requisitos y demostrarlo son cosas distintas. Los fallos habituales: el software lee mal tu archivo, tu currículum describe la habilidad con otras palabras que la oferta, o una respuesta del formulario te descartó antes de que nadie leyera tu CV. Haz las cuatro revisiones de arriba con una oferta en la que sepas que encajas.",
    },
    {
      question: "¿Cuántas candidaturas sin respuesta indican que algo falla?",
      answer:
        "No hay un número oficial. Si unas cuantas semanas de candidaturas constantes y bien elegidas no traen ninguna respuesta de una persona, da por hecho que algo de las cuatro revisiones falla y compruébalo antes de enviar más.",
    },
    {
      question: "¿Los sistemas de selección rechazan currículums automáticamente?",
      answer: `Sobre todo por las respuestas del formulario: la empresa puede poner preguntas eliminatorias que rechazan algunas respuestas automáticamente. El currículum en sí normalmente se guarda y se busca, y algunos sistemas añaden calificaciones con IA para los reclutadores. Mira [cómo pasar los filtros del ATS](${blogPath("how-to-get-past-ats")}) para ver qué dice la documentación de cada fabricante.`,
    },
    {
      question: "¿De verdad importa postularse pronto?",
      answer:
        "Puede importar. Greenhouse dice que la mayoría de los reclutadores revisan las candidaturas en el orden en que llegan, así que postularte en los primeros días de una oferta te da más opciones de que te lean antes de cerrar la lista de preseleccionados.",
    },
    {
      question: "¿Es mi currículum o es el mercado laboral?",
      answer:
        "Pueden ser las dos cosas, pero solo puedes cambiar una. Si tu archivo se lee bien, tus líneas muestran resultados y tu currículum cubre los requisitos imprescindibles, lo demás es puntería y momento: menos ofertas, que encajen mejor, enviadas pronto y con una persona de por medio.",
    },
  ],
  tools: ["resumeChecker", "bulletChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "how-to-get-past-ats",
    "resume-for-ai-screening",
  ],
};

export default article;
