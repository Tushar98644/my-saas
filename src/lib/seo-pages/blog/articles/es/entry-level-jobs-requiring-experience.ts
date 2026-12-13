import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, examplePath } from "../../../paths";

const SHRM_2018 =
  "https://www.shrm.org/mena/topics-tools/news/talent-acquisition/entry-level-experience-requirements-hurting-hiring";
const THRIVE_2018 =
  "https://community.thriveglobal.com/survey-61-of-entry-level-jobs-require-3-years-of-experience";
const TALEO_REQUIRED =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21b/otfru/prescreening-candidates.html";

const article: BlogArticle = {
  slug: "entry-level-jobs-requiring-experience",
  title: "Primer empleo y te piden experiencia: ¿te postulas igual?",
  crumb: "Primer empleo con experiencia",
  description:
    "Una oferta junior o sin experiencia pide 2 o 3 años. Cuándo es un requisito firme, cuándo postularte igual y cómo mostrar prácticas y proyectos en el CV.",
  topic: "Búsqueda de empleo",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Es habitual que una oferta para un primer empleo pida dos o tres años de experiencia, y esa cifra no siempre es una regla firme. Aquí verás cómo distinguir un requisito de un deseo, cuándo postularte igual y cómo mostrar la experiencia que sí tienes.",
  top: {
    kind: "checklist",
    title: "¿Te postulas o la descartas? Revisión de dos minutos",
    intro:
      "Repásala con la oferta de empleo abierta. Si la mayoría de las respuestas apuntan a “postularte”, envía tu candidatura y di con claridad lo que tienes.",
    items: [
      "¿Los años aparecen en “Requisitos” o “Requisitos mínimos”, o en “Se valorará” o “Deseable”? Si es deseable, postúlate.",
      "¿El formulario de solicitud te pregunta cuántos años tienes? Responde con la verdad. Esa sola pregunta puede descartarte.",
      "¿El requisito real es una licencia, un título o un permiso de trabajo? Eso suele ser firme.",
      "¿Puedes demostrar la mayoría de las habilidades con un ejemplo real de un trabajo, unas prácticas, un proyecto o una asignatura?",
      "¿Dice “o experiencia equivalente”? Entonces los proyectos, las prácticas y los trabajos a media jornada pueden contar.",
      "¿El título es junior pero las funciones son de alguien sénior, como dirigir un equipo o gestionar un presupuesto? El puesto está mal etiquetado. Descártalo.",
      "¿La oferta es reciente y la empresa parece real? Compruébalo antes de dedicar una hora al formulario.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "La respuesta corta: muchas veces, sí, postúlate",
      blocks: [
        {
          type: "p",
          text: "Los años que pide una oferta suelen ser una forma rápida de pedir habilidades. Si puedes hacer la mayor parte de lo que describe la oferta, los años aparecen como deseables y el formulario no te pide confirmarlos, postúlate. Si el formulario pregunta “¿Tienes al menos dos años de experiencia?” y la respuesta honesta es no, descártala o cuenta con un no rápido.",
        },
        {
          type: "p",
          text: `No es nuevo. En 2018, TalentWorks analizó más de 95.000 ofertas de empleo en Estados Unidos y encontró que la mayoría de las ofertas “de nivel inicial” a tiempo completo pedían al menos tres años de experiencia, según [publicó SHRM](${SHRM_2018}) (en inglés). Son datos antiguos y de otro mercado, pero quien mira portales de empleo hoy ve el mismo patrón.`,
        },
        {
          type: "p",
          text: `El mismo [artículo sobre ese estudio](${THRIVE_2018}) cita a Alison Green, de Ask a Manager, que describe los requisitos de una oferta más como una lista de deseos que como un reglamento: “Si crees que podrías hacer el trabajo, postúlate igualmente”.`,
        },
      ],
    },
    {
      id: "why-they-ask",
      title: "Por qué los primeros empleos piden experiencia",
      blocks: [
        {
          type: "ul",
          items: [
            "**La oferta es copiada.** Muchas ofertas parten de una anterior o de una plantilla, y la línea de los años viene incluida.",
            "**Es un filtro de volumen.** Una cifra reduce rápido un montón grande de candidaturas. Quien contrata puede hablar encantado con alguien que tiene unas buenas prácticas.",
            "**“Nivel inicial” significa otra cosa.** En algunos portales significa “sin personas a cargo”, no “sin experiencia”.",
            "**Quieren a alguien que arranque rápido.** Los años son una estimación de cuánta formación necesitarás. Demuestra que necesitas menos y la cifra pesará menos.",
          ],
        },
      ],
    },
    {
      id: "must-have-or-nice-to-have",
      title: "¿Requisito o deseable? Cómo leer la oferta",
      blocks: [
        {
          type: "p",
          text: "La mayoría de las ofertas dividen su lista, aunque no lo indiquen. Léela como lo haría un reclutador:",
        },
        {
          type: "table",
          caption: "¿Qué tan firme es cada requisito?",
          head: ["La oferta dice", "Qué tan firme suele ser", "Qué hacer"],
          rows: [
            [
              "Requisitos, Requisitos mínimos, Imprescindible",
              "Firme, sobre todo si el formulario lo pregunta",
              "Postúlate si lo cumples o te acercas con experiencia real",
            ],
            ["Se valorará, Deseable, Un plus", "Flexible", "Postúlate si cumples los requisitos"],
            [
              "“2 años o experiencia equivalente”",
              "Flexible en cuanto al origen de la experiencia",
              "Cuenta prácticas, proyectos, media jornada y voluntariado",
            ],
            [
              "Una licencia, certificación o título “obligatorio”",
              "A menudo firme, a veces lo exige la ley",
              "Descártala salvo que lo tengas o lo estés cursando y lo acepten",
            ],
            [
              "Permiso para trabajar en el país",
              "Firme",
              "Responde con la verdad a la pregunta del formulario",
            ],
          ],
        },
        {
          type: "p",
          text: `Algunos sistemas de selección hacen oficial esa división. En Oracle Taleo, la empresa marca habilidades y preguntas como Required (obligatoria) o Asset (valorable), y el reclutador puede listar solo a quienes cumplen todas las obligatorias ([documentación de Oracle](${TALEO_REQUIRED}), en inglés). Una valorable es un plus, no una barrera. La [guía de Taleo](${atsPath("taleo")}) tiene más detalles. Muchos portales de empleo en español también muestran un campo de “experiencia mínima” en la oferta: trátalo igual y fíjate en si el formulario te lo pregunta.`,
        },
      ],
    },
    {
      id: "the-years-question",
      title: "Atención a la pregunta de los años en el formulario",
      blocks: [
        {
          type: "p",
          text: "Una cosa es lo que dice la oferta y otra, una pregunta del formulario de solicitud. Cuando un formulario pregunta “¿Cuántos años de experiencia tienes con Salesforce?” o “¿Tienes dos o más años de experiencia en marketing?”, la empresa puede haber configurado el sistema para descartar ciertas respuestas automáticamente. Greenhouse, Workday, Taleo y otros lo permiten.",
        },
        {
          type: "p",
          text: `Responde con la verdad, siempre. Un rechazo por una respuesta honesta te cuesta una vacante; una respuesta falsa que salga a la luz en una entrevista o en una verificación de antecedentes puede costarte la oferta. [Por qué te rechazan minutos después de postularte](${blogPath("instant-rejection-knockout-questions")}) explica cómo funcionan estas preguntas eliminatorias en cada sistema.`,
        },
      ],
    },
    {
      id: "what-counts",
      title: "Qué cuenta como experiencia",
      blocks: [
        {
          type: "p",
          text: "Más de lo que crees, siempre que puedas describir lo que hiciste. Todo esto puede contar, sobre todo cuando la oferta dice “o equivalente”:",
        },
        {
          type: "ul",
          items: [
            "**Prácticas y becas de formación**, remuneradas o no.",
            "**Trabajos a media jornada**, incluso fuera de tu área, por habilidades como atención al cliente, organizar horarios o manejar dinero.",
            "**Proyectos**: un trabajo de fin de grado, una tesis, una pieza de portafolio, una app que creaste, una campaña que llevaste para una asociación.",
            "**Trabajo freelance o por encargo**, incluidos pequeños trabajos para negocios locales.",
            "**Voluntariado** en el que hiciste trabajo real, como organizar una recaudación de fondos o llevar las redes sociales de un grupo.",
            "**Puestos de asistente de investigación, trabajo de laboratorio y ayudantías docentes.**",
            "**Servicio militar.**",
          ],
        },
        {
          type: "note",
          text: "Cuando un formulario pregunta por años, cuenta solo lo que podrías explicar en una entrevista. Si la pregunta dice “experiencia profesional”, las prácticas suelen contar y los proyectos de clase no. Si dudas, redondea hacia abajo.",
        },
      ],
    },
    {
      id: "show-it",
      title: "Cómo mostrarlo en tu currículum",
      blocks: [
        {
          type: "p",
          text: "Ponlo como un empleo: un título, dónde, cuándo y dos o tres líneas sobre qué hiciste y qué resultado tuvo. Usa las mismas palabras de la oferta para las habilidades que de verdad usaste.",
        },
        {
          type: "example",
          title: "Un proyecto de clase, escrito como experiencia",
          context: "Inventado, para un puesto junior de marketing que pide 2 años",
          text: "Responsable de marketing, cafetería de estudiantes (voluntariado), septiembre de 2025 a mayo de 2026. Planifiqué y publiqué tres posts semanales en Instagram; la cuenta pasó de unos 300 a unos 1.100 seguidores en dos semestres. Lancé una tarjeta de fidelidad que la cafetería sigue usando.",
          why: "Se lee como un empleo, nombra el trabajo que pide la oferta y da cifras honestas y redondeadas que quien lo escribe podría explicar en una entrevista.",
        },
        {
          type: "p",
          text: `¿No tienes cifras que mostrar? [Cómo cuantificar tu currículum sin números](${blogPath("quantify-resume-without-numbers")}) muestra qué contar en su lugar. El [ejemplo de currículum para recién graduados](${examplePath("new-grad")}) enseña cómo encaja la página entera, y el [revisor de viñetas del currículum](${SEO_PATHS.bulletChecker}), gratuito, señala las líneas que empiezan flojas o no dicen el resultado.`,
        },
      ],
    },
    {
      id: "check-one-post",
      title: "Revisa la oferta antes de postularte",
      blocks: [
        {
          type: "p",
          text: `Pega una oferta en el [revisor de ofertas de empleo](${SEO_PATHS.jobPostChecker}), gratuito, para ver cómo se compara la experiencia y las habilidades que pide con ofertas parecidas abiertas. Si pide mucho más que el resto, suele ser señal de una oferta copiada o de un puesto mal etiquetado.`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Después pega tu currículum y la oferta en la comprobación de compatibilidad gratuita. Te muestra las habilidades que nombra la oferta y cuáles aparecen en tu CV, para que sepas qué añadir antes de enviar tu candidatura.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Me postulo si piden 2 años y tengo 1?",
      answer:
        "Normalmente sí, si cumples la mayoría de los demás requisitos y el formulario no te pide confirmar los dos años. Muestra con claridad el año que tienes, más las prácticas o proyectos que cubran las mismas habilidades.",
    },
    {
      question: "¿Las prácticas cuentan como experiencia?",
      answer:
        "Sí, en la mayoría de los casos. Ponlas como un empleo, con lo que hiciste y el resultado. Si un formulario pregunta específicamente por experiencia profesional a tiempo completo, responde a esa pregunta tal como está escrita.",
    },
    {
      question: "¿Es deshonesto postularme sin los años que piden?",
      answer:
        "No. Postularte es pedir que te tengan en cuenta. Solo es un problema si dices tener una experiencia que no tienes, en el CV o en una respuesta del formulario.",
    },
    {
      question: "¿Qué significa “o experiencia equivalente”?",
      answer:
        "Que la empresa acepta que las habilidades vengan de algo distinto a un empleo a tiempo completo, como prácticas, proyectos, trabajo freelance o estudios. Muestra de dónde sacaste cada habilidad que piden.",
    },
    {
      question: "¿Por qué los empleos para principiantes piden experiencia?",
      answer:
        "A menudo la oferta se copió de una anterior, la cifra es un filtro rápido para muchas candidaturas o el equipo espera a alguien que necesite menos formación. Las habilidades detrás de la cifra importan más que la cifra.",
    },
  ],
  tools: ["jobMatch", "bulletChecker", "resumeChecker"],
  related: [
    "instant-rejection-knockout-questions",
    "quantify-resume-without-numbers",
    "tailor-resume-with-chatgpt",
  ],
};

export default article;
