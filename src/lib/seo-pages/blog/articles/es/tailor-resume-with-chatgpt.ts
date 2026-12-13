import { PLANS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const OPENAI_DATA_CONTROLS = "https://help.openai.com/en/articles/7730893-data-controls-faq";
const GREENHOUSE_FILTER =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";

const article: BlogArticle = {
  slug: "tailor-resume-with-chatgpt",
  title: "Cómo adaptar tu CV a una oferta con ChatGPT (sin mentir)",
  crumb: "Adaptar el CV con ChatGPT",
  description:
    "Tres prompts para copiar y adaptar tu currículum a una oferta de empleo con ChatGPT, Claude o Gemini, sin cifras inventadas, y cómo revisar el resultado.",
  topic: "Currículum",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Pídele a ChatGPT que “adapte mi currículum a esta oferta” y lo hará, a menudo inventando una herramienta que nunca usaste o una cifra que no sabes explicar. Divide el trabajo en tres prompts más pequeños y hará la parte útil: usar las palabras de la oferta para lo que has hecho de verdad, sin tocar lo demás.",
  top: {
    kind: "template",
    title: "Tres prompts, en orden",
    intro:
      "Úsalos en el mismo chat para que cada paso vea el anterior. Funcionan en ChatGPT, Claude o Gemini. Rellena los corchetes.",
    parts: [
      {
        label: "Prompt 1",
        hint: "Enumera los requisitos imprescindibles",
        text: "Aquí tienes una oferta de empleo. Enumera sus requisitos en dos grupos: imprescindibles (todo lo que diga que es obligatorio, mínimo o esencial) y deseables. Usa las palabras exactas de la oferta para cada habilidad, herramienta y certificación. No añadas nada que la oferta no diga. [pega la oferta de empleo]",
      },
      {
        label: "Prompt 2",
        hint: "Relaciona cada uno con una línea real",
        text: "Aquí tienes mi currículum. Para cada requisito imprescindible de tu lista, cita palabra por palabra la línea de mi currículum que lo demuestra. Si ninguna línea lo demuestra, escribe HUECO. No reescribas nada todavía y no supongas experiencia que no he mencionado. [pega tu currículum, sin los datos de contacto]",
      },
      {
        label: "Prompt 3",
        hint: "Reescribe solo las líneas citadas",
        text: "Reescribe solo las líneas que has citado, para que cada una use la palabra exacta de la oferta para la habilidad que demuestra. Mantén cada cifra, herramienta, empresa y fecha tal como yo las escribí. No añadas hechos, cifras ni herramientas nuevas. Si una línea no puede usar la palabra de la oferta sin faltar a la verdad, déjala como está y explícame por qué. Muestra cada línea antes y después.",
      },
    ],
  },
  sections: [
    {
      id: "why-three-prompts",
      title: "Por qué tres prompts funcionan mejor que uno",
      blocks: [
        {
          type: "p",
          text: "Un único prompt de “adapta esto” le pide a la IA tres trabajos a la vez: leer la oferta, juzgar si encajas y redactar. Y rellena los huecos entre ellos con suposiciones. Separarlo hace que puedas comprobar cada paso:",
        },
        {
          type: "ul",
          items: [
            "**El prompt 1** te da los requisitos imprescindibles de la oferta con sus propias palabras. Usarás esa lista dos veces: una para relacionar y otra para comprobar.",
            "**El prompt 2** te enseña, línea a línea, lo que tu currículum ya demuestra y dónde están los HUECOS. Un HUECO es información, no un problema que tapar.",
            "**El prompt 3** solo cambia la redacción. Tus hechos siguen siendo tuyos.",
          ],
        },
        {
          type: "p",
          text: "Después editas tú. Lee en voz alta cada línea reescrita y pregúntate: ¿podría explicar esto en una entrevista de trabajo? Si no, vuelve a la versión anterior.",
        },
      ],
    },
    {
      id: "what-to-remove",
      title: "Qué quitar antes de pegar",
      blocks: [
        {
          type: "ul",
          items: [
            "Tu teléfono, tu correo y tu dirección. La IA no los necesita. Lo mismo vale para la foto, el DNI o documento de identidad y la fecha de nacimiento, que en España y Latinoamérica muchos aún ponen en el CV.",
            "Nombres de otras personas, como referencias o jefes.",
            "Nombres de clientes, nombres internos de proyectos y todo lo que esté bajo un acuerdo de confidencialidad.",
            "Cifras exactas que tu empresa considere privadas, como la facturación. Usa un rango o describe la escala.",
          ],
        },
        {
          type: "p",
          text: `En ChatGPT puedes evitar que tus chats se usen para entrenar modelos: desactiva “Mejorar el modelo para todos” (“Improve the model for everyone” si lo usas en inglés) en Configuración, Controles de datos, o usa un chat temporal ([ayuda de OpenAI](${OPENAI_DATA_CONTROLS})). Claude y Gemini tienen sus propios ajustes de privacidad; revísalos antes de pegar nada.`,
        },
      ],
    },
    {
      id: "worked-example",
      title: "Un ejemplo resuelto",
      blocks: [
        {
          type: "note",
          text: "La oferta, la persona y las líneas de abajo son inventadas, para mostrar el método.",
        },
        {
          type: "p",
          text: "**La oferta:** un puesto de analista de datos junior. El prompt 1 devuelve estos requisitos imprescindibles: SQL, Tableau, “informes para stakeholders” y “controles de calidad de datos”. Deseables: Python, Salesforce.",
        },
        {
          type: "p",
          text: "**La relación:** el prompt 2 encuentra líneas para SQL, los informes y la calidad de datos. Tableau vuelve como HUECO: el currículum dice Power BI.",
        },
        {
          type: "example",
          title: "Antes",
          context: "La línea original",
          text: "Preparé informes semanales para el equipo de ventas con SQL y Power BI, y limpié registros duplicados en nuestro CRM.",
          why: "Es correcta, pero esconde dos requisitos imprescindibles de la oferta bajo palabras genéricas: “informes para el equipo de ventas” y “limpié registros duplicados”.",
        },
        {
          type: "example",
          title: "Después",
          context: "Reescrita con el prompt 3 y luego editada",
          text: "Preparé informes semanales para stakeholders de un equipo de ventas de 12 personas con SQL y Power BI; hice controles de calidad de datos que eliminaron unos 900 registros duplicados del CRM.",
          why: "Los mismos hechos, pero ahora con las palabras de la oferta: “informes para stakeholders” y “controles de calidad de datos”. Power BI sigue siendo Power BI: quien escribe nunca usó Tableau, así que no lo afirma.",
        },
        {
          type: "p",
          text: "¿Y el HUECO de Tableau? No escribas Tableau. Si has usado una herramienta parecida, la línea de arriba ya lo muestra; en la entrevista puedes decir que has usado Power BI y que estás listo para aprender Tableau. Si la oferta marca Tableau como requisito indispensable, es una cuestión de encaje, no de redacción.",
        },
      ],
    },
    {
      id: "what-ai-gets-wrong",
      title: "Lo que la IA hace mal al adaptar",
      blocks: [
        {
          type: "ul",
          items: [
            "**Inventa.** Herramientas nuevas, cifras más redondas, un equipo que no dirigiste. Son justo las líneas que se caen en una entrevista.",
            "**Infla los verbos.** “Colaboré en” se convierte en “lideré”, y “di soporte” en “fui responsable de”. Devuélvelos a su sitio salvo que sean ciertos.",
            "**Cambia palabras exactas por otras parecidas.** “K8s” por “Kubernetes”, “JS” por “JavaScript”. Eso importa para las búsquedas, como verás abajo.",
            "**Suena a IA.** Frases hechas como “impulsé sinergias transversales” llaman la atención de quien lee currículums todo el día.",
          ],
        },
        {
          type: "p",
          text: `El problema de las palabras exactas es real en algunos sistemas de selección (ATS). En el filtro de palabras clave de Greenhouse, una palabra de tu candidatura solo cuenta si coincide exactamente con la que busca el reclutador ([ayuda de Greenhouse](${GREENHOUSE_FILTER})). La búsqueda por palabras clave de Taleo también busca palabras exactas, salvo que el reclutador active los términos relacionados ([documentación de Oracle](${TALEO_SEARCH})). Usa la forma de escribir de la oferta y pon las abreviaturas de las dos maneras una vez: “Kubernetes (K8s)”. Más en las guías de [Greenhouse](${atsPath("greenhouse")}) y [Taleo](${atsPath("taleo")}).`,
        },
        {
          type: "tool",
          tool: "aiResumeCheck",
          text: "Pega el currículum reescrito en el revisor gratuito de CV escrito con IA para ver qué líneas suenan a texto genérico de IA y cómo hacer que vuelvan a sonar a ti.",
        },
      ],
    },
    {
      id: "check-the-result",
      title: "Compara el resultado con la oferta",
      blocks: [
        {
          type: "p",
          text: "Vuelve a la lista de requisitos imprescindibles del prompt 1. Cada requisito que cumples de verdad debería tener ahora al menos una línea que lo muestre, con las palabras de la oferta. Después compruébalo con una herramienta que no haya escrito el currículum:",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Pega la oferta y tu currículum adaptado en la comparación gratuita con la oferta. Te enumera las habilidades que nombra la oferta y cuáles muestra tu CV. Lo que siga faltando es un HUECO o una línea que necesita la palabra de la oferta.",
        },
        {
          type: "p",
          text: `Luego pasa las líneas que cambiaste por el [revisor de logros del currículum](${SEO_PATHS.bulletChecker}) gratuito para detectar comienzos flojos y líneas sin resultado.`,
        },
      ],
    },
    {
      id: "save-versions",
      title: "Guarda cada versión y apunta cuál enviaste",
      blocks: [
        {
          type: "p",
          text: `Nombra cada archivo según la oferta, por ejemplo “CV-AnalistaDatos-Acme-v2.pdf”, y apunta el nombre del archivo donde lleves el seguimiento de tus candidaturas. Cuando el reclutador te llame dos semanas después, querrás tener delante la versión que leyó. La [plantilla gratuita de seguimiento en Google Sheets](${blogPath("job-application-tracker-google-sheets")}) tiene una columna para la versión del currículum.`,
        },
      ],
    },
    {
      id: "when-to-stop",
      title: "Cuánto tiempo dedicarle y cuándo parar",
      blocks: [
        {
          type: "p",
          text: "Con los prompts guardados, adaptar le lleva a la IA unos minutos y a tu revisión algo más. Dedica ese tiempo a ofertas en las que encajas. No adaptes cuando:",
        },
        {
          type: "ul",
          items: [
            `**Un requisito imprescindible es un no rotundo**, como una licencia que no tienes o un país en el que no puedes trabajar. Lo más probable es que el formulario te descarte de todos modos; mira [las preguntas eliminatorias](${blogPath("instant-rejection-knockout-questions")}).`,
            "**El prompt 2 encuentra sobre todo HUECOS.** Cambiar la redacción no arregla un problema de encaje.",
            "**Estás reescribiendo el currículum entero.** Adaptar debería cambiar unas pocas líneas, no tu historia.",
          ],
        },
      ],
    },
    {
      id: "the-shortcut",
      title: "El atajo",
      blocks: [
        {
          type: "p",
          text: `Con ${PLANS.pro.name}, Otto adapta por ti una copia de tu currículum a una oferta, con ${PLANS.pro.limits.tailor} versiones adaptadas al mes, y tú sigues leyendo cada línea antes de enviarla. Fill with Otto, de Otto para Chrome, también en ${PLANS.pro.name}, rellena después los formularios de Workday, Greenhouse, Lever y Ashby con ese currículum y nunca pulsa Enviar ([ver planes](/pricing)). La comparación con la oferta y los demás revisores de este artículo siguen siendo gratis.`,
        },
        {
          type: "p",
          text: "¿Aún comparas herramientas de IA para tu búsqueda de empleo? Directorios como [AIMYTOOL](https://aimytool.com/) las ordenan por categoría, y Otto Sensei también aparece ahí.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Está bien usar ChatGPT para adaptar mi currículum?",
      answer:
        "Sí, siempre que cada línea siga siendo cierta. Usar la IA para contar tu experiencia real con las palabras de la oferta es editar. Dejar que añada herramientas, cifras o cargos que no tienes es donde se tuerce.",
    },
    {
      question: "¿Notan los reclutadores si usé ChatGPT en mi CV?",
      answer:
        "Suelen notar las frases hechas y las líneas que suenan todas igual, más que la herramienta en sí. Pasa el resultado a tu propia voz, mantén tus cifras reales y revísalo con un detector de texto escrito con IA antes de enviarlo.",
    },
    {
      question: "¿Debo pegar la oferta de empleo entera en ChatGPT?",
      answer:
        "Sí, la oferta entera, con los requisitos y la parte de “sobre el puesto”. Deja fuera el texto legal de la empresa si es largo. El primer prompt saca lo que importa.",
    },
    {
      question: "¿Funciona en Claude o Gemini?",
      answer:
        "Sí. Los prompts son instrucciones sencillas y funcionan en cualquiera de los grandes asistentes de chat. Haz los tres pasos en el mismo chat para que cada uno vea las respuestas anteriores.",
    },
    {
      question: "¿Qué hago con los HUECOS?",
      answer:
        "Déjalos fuera del currículum. Si tienes algo parecido, cuéntalo tal cual, con sus propias palabras. Si un HUECO es un requisito imprescindible, decide si la oferta encaja contigo antes de dedicarle más tiempo.",
    },
  ],
  tools: ["jobMatch", "aiResumeCheck", "bulletChecker"],
  related: [
    "quantify-resume-without-numbers",
    "instant-rejection-knockout-questions",
    "can-ats-read-pdf",
  ],
};

export default article;
