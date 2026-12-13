import { PLANS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const NEVADA_NOTICE =
  "https://workday.nevada.edu/resume-parsing-on-the-career-site-is-not-functional/";
const WORKDAY_CANDIDATE_PROFILE = "https://blog.workday.com/en-us/workday-candidate-profile.html";

const article: BlogArticle = {
  slug: "workday-resume-autofill-not-working",
  title: "¿Workday no rellena bien tu CV? 7 soluciones",
  crumb: "Workday no rellena tu CV",
  description:
    "¿El autocompletado de Workday omitió tus habilidades o partió tus empleos? Siete soluciones según los manuales de Workday y una lista antes de pulsar Next.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Subiste tu currículum y Workday rellenó mal medio formulario: empleos fusionados, fechas que faltan, habilidades vacías. Parte de eso es intencionado, y casi todo lo demás viene del diseño del archivo. Aquí tienes siete soluciones, empezando por lo que dice la propia documentación de Workday.",
  top: {
    kind: "checklist",
    title: "Repasa esto antes de subir tu CV a Workday",
    intro: "Un punto por cada solución de abajo. A la mayoría le bastan los cinco primeros.",
    items: [
      "Cuenta con escribir a mano tus habilidades (Skills) e idiomas (Languages). El lector de Workday nunca los rellena.",
      "Usa un currículum de una sola columna, sin imágenes, tablas ni cuadros de texto.",
      "Da a cada empleo una línea clara: puesto, empresa y fechas como “mar. 2023 – actualidad”.",
      "Sube un PDF cuyo texto puedas seleccionar, o un DOCX.",
      "Revisa cada página rellenada antes de pulsar Next: empleos separados, fechas, titulación y centro de estudios.",
      "Ten un bloque para copiar y pegar con tus empleos y respuestas para las partes que tengas que reescribir.",
      "Si el autocompletado del navegador o del gestor de contraseñas choca con el formulario, desactívalo en esa página.",
    ],
  },
  sections: [
    {
      id: "two-problems",
      title: "Primero: ¿qué autocompletado está fallando?",
      blocks: [
        {
          type: "p",
          text: "“Autocompletar” significa dos cosas distintas en una solicitud de Workday, y las soluciones son distintas:",
        },
        {
          type: "ul",
          items: [
            "**El lector de currículums del propio Workday.** Muchos portales de empleo empiezan con la opción **Autofill with Resume** (autocompletar con el currículum). Workday lee tu archivo y rellena **My Experience**: empleos, estudios, etc. Aquí los problemas vienen del archivo.",
            "**Tu navegador, tu gestor de contraseñas o una extensión.** Rellenan casillas adivinando qué pide cada campo. Aquí los problemas vienen de la adivinanza: tu teléfono en el campo de la extensión, tu calle en la casilla de la ciudad.",
          ],
        },
        {
          type: "p",
          text: "Las soluciones 1 a 5 tratan del lector de Workday. La 6 y la 7 sirven para terminar el formulario más rápido cuando el lector no ayuda.",
        },
      ],
    },
    {
      id: "fix-1-skills",
      title: "Solución 1: escribe tú tus habilidades e idiomas",
      blocks: [
        {
          type: "p",
          text: `Esto no es un error. La guía de administración de Workday dice que su lector de currículums no rellena los campos **Skills** ni **Languages** en absoluto ([documentación de Workday](${WORKDAY_PARSING})). Si están vacíos después de subir el archivo, todo funciona como está previsto.`,
        },
        {
          type: "p",
          text: "Escribe las habilidades de tu currículum que también nombra la oferta de empleo, tal como las escribe la oferta. La casilla de habilidades suele sugerir opciones mientras escribes; elige la más parecida.",
        },
      ],
    },
    {
      id: "fix-2-layout",
      title: "Solución 2: una columna, sin imágenes, tablas ni cuadros de texto",
      blocks: [
        {
          type: "p",
          text: `La misma página de Workday dice que lo que extrae el lector depende del diseño del archivo y del orden de las palabras, y que los archivos sin imágenes funcionan mejor ([documentación de Workday](${WORKDAY_PARSING})). Una plantilla a dos columnas, una barra lateral con tus habilidades o empleos colocados en una tabla pueden salir en el orden equivocado. Lo mismo pasa con la foto: si tu CV la lleva, como es habitual en España y Latinoamérica, mejor quítala en la copia que subes a Workday.`,
        },
        {
          type: "p",
          text: `Si hiciste tu currículum con una herramienta de diseño, prepara una copia sencilla a una columna solo para candidaturas. Las [plantillas de currículum](${SEO_PATHS.resumeTemplates}) gratuitas incluyen dos formatos a una columna que puedes descargar en PDF. [¿Puede un ATS leer un CV en PDF, de Canva o a dos columnas?](${blogPath("can-ats-read-pdf")}) explica qué falla con cada diseño.`,
        },
      ],
    },
    {
      id: "fix-3-headers-dates",
      title: "Solución 3: encabezados de empleo claros y fechas sencillas",
      blocks: [
        {
          type: "p",
          text: "Esta no viene de la documentación de Workday; es la solución que más sugieren candidatos y servicios de orientación laboral. Un lector tiene que averiguar dónde acaba un empleo y empieza el siguiente, y para eso se apoya en el puesto, la empresa y las fechas.",
        },
        {
          type: "ul",
          items: [
            "Pon el puesto, la empresa y las fechas de cada empleo en una o dos líneas propias, siempre en el mismo orden.",
            "Escribe las fechas igual en todo el documento: “mar. 2023 – actualidad” o “03/2023 – 05/2025”. Evita las estaciones y los años sueltos.",
            "Si tuviste dos puestos en una misma empresa, da a cada uno su propio nombre y sus fechas.",
            "Usa títulos de sección sencillos: Experiencia, Formación, Habilidades.",
          ],
        },
      ],
    },
    {
      id: "fix-4-file",
      title: "Solución 4: un PDF con texto real, o un DOCX",
      blocks: [
        {
          type: "p",
          text: `Abre tu PDF e intenta seleccionar una frase. Si no puedes, el archivo es una imagen del texto y los lectores no pueden sacar nada de él. El centro de ayuda de Lever dice lo mismo de su propio lector: no puede leer imágenes, ni probablemente ningún archivo cuyo texto no puedas seleccionar ([ayuda de Lever](${LEVER_PARSING})). Vuelve a exportarlo desde Word o Google Docs, o sube un DOCX.`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Sube tu archivo al revisor de currículum gratuito para ver el texto que extrae el software de selección, en el orden en que lo lee. Si ahí tus empleos salen desordenados, lo más probable es que Workday también los desordene.",
        },
      ],
    },
    {
      id: "fix-5-check-each-page",
      title: "Solución 5: revisa cada página rellenada antes de pulsar Next",
      blocks: [
        {
          type: "p",
          text: "Incluso un archivo limpio necesita una revisión. Busca esto en la página **My Experience**:",
        },
        {
          type: "ul",
          items: [
            "Dos empleos fusionados en uno, o un empleo partido en dos.",
            "Viñetas pegadas en la descripción del empleo equivocado.",
            "Un empleo actual con fecha de fin, o un empleo pasado marcado como actual.",
            "La titulación y el área de estudios en blanco. Suelen ser listas desplegables, que los lectores no suelen rellenar.",
            "Tu nombre, correo o teléfono sacados del sitio equivocado.",
          ],
        },
        {
          type: "p",
          text: "Corrígelos en la página. Lo que lee el reclutador suele ser el formulario, no tu archivo.",
        },
      ],
    },
    {
      id: "fix-6-copy-paste-block",
      title: "Solución 6: ten un bloque para copiar y pegar",
      blocks: [
        {
          type: "p",
          text: "Los formularios de Workday piden siempre lo mismo. Ten una nota de texto plano con cada empleo y cada respuesta en el orden en que los pide el formulario, y pega campo a campo.",
        },
        {
          type: "example",
          title: "Un empleo, listo para pegar",
          context: "Datos inventados; pon los tuyos",
          text: "Puesto: Especialista de atención al cliente | Empresa: Brightline Software | Ubicación: Remoto | Desde: 04/2023 | Hasta: Actualidad | Descripción: Respondí unas 40 incidencias al día por chat y correo para una aplicación de reservas. Escribí 12 artículos de ayuda que el equipo sigue enlazando en sus respuestas. Formé a tres personas nuevas en nuestra herramienta de incidencias.",
          why: "Cada parte corresponde a un campo de Workday, las fechas usan un solo formato y la descripción se pega limpia en una sola casilla.",
        },
        {
          type: "p",
          text: "Añade a la misma nota tus respuestas habituales: permiso de trabajo, necesidad de patrocinio de visado, plazo de preaviso, expectativas salariales y cómo conociste la oferta. Responde siempre igual.",
        },
      ],
    },
    {
      id: "fix-7-extension",
      title: "Solución 7: usa una herramienta de autocompletado que conozca Workday",
      blocks: [
        {
          type: "p",
          text: "El autocompletado general del navegador se pensó para las páginas de pago, no para formularios de empleo de varias páginas, así que a menudo se equivoca. Si sigue rellenando las casillas equivocadas en una página de Workday, desactívalo en esa página y pega desde tu bloque.",
        },
        {
          type: "p",
          text: `Otto para Chrome está hecho para estos formularios. Con ${PLANS.pro.name}, Fill with Otto rellena las solicitudes de Workday, Greenhouse, Lever y Ashby con tu currículum y tus respuestas guardadas. Lo que no tiene claro te espera a ti, te deja las preguntas de autoidentificación y de consentimiento, y nunca pulsa Enviar ([ver planes](/pricing)). La insignia y la comparación de habilidades de Otto para Chrome son gratis ([herramientas gratuitas](${SEO_PATHS.freeTools})).`,
        },
      ],
    },
    {
      id: "when-the-site-is-broken",
      title: "Cuando no eres tú: el lector del portal está fallando",
      blocks: [
        {
          type: "p",
          text: `A veces la lectura de currículums está rota o desactivada en el portal de una empresa. La University of Nevada, por ejemplo, publicó un aviso de que la lectura de currículums de su portal de empleo no rellenaba nada y pidió a los candidatos que introdujeran sus datos a mano ([aviso](${NEVADA_NOTICE})). Si un archivo limpio a una columna no rellena nada en absoluto, sáltate el autocompletado y usa **Apply Manually** (postularte a mano) si el portal lo ofrece.`,
        },
      ],
    },
    {
      id: "keep-a-list",
      title: "Cada empresa es una cuenta nueva de Workday",
      blocks: [
        {
          type: "p",
          text: `Cada empresa tiene su propio portal de Workday, así que normalmente creas una cuenta y vuelves a subir tu currículum en cada una. Workday ha anunciado un [Candidate Profile](${WORKDAY_CANDIDATE_PROFILE}) reutilizable que rellenará los campos estándar con tus datos guardados, previsto para principios de 2027. Hasta entonces, lleva una lista de dónde te postulaste y con qué correo entraste en cada una. La [plantilla gratuita de seguimiento en Google Sheets](${blogPath("job-application-tracker-google-sheets")}) tiene una columna para el sistema de selección, y [qué significa cada estado de Workday](${blogPath("workday-application-status")}) explica lo que verás después de postularte.`,
        },
        {
          type: "p",
          text: `Más sobre lo que dice la documentación de Workday acerca de los currículums en la [guía de Workday](${atsPath("workday")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Por qué Workday no rellena mis habilidades?",
      answer:
        "Según la propia guía de administración de Workday, su lector de currículums no rellena los campos Skills ni Languages. Escríbelos tú, tal como los escribe la oferta.",
    },
    {
      question: "¿Por qué Workday fusiona o parte mis empleos?",
      answer:
        "El lector deduce dónde empieza cada empleo a partir del diseño, los puestos y las fechas. Las columnas, las tablas y los formatos de fecha mezclados lo confunden. Un archivo a una columna con una línea clara de puesto, empresa y fechas para cada empleo suele arreglarlo.",
    },
    {
      question: "¿Subo a Workday un PDF o un Word?",
      answer:
        "Los dos sirven si el texto es real. Comprueba que puedes seleccionar el texto de tu PDF; si no puedes, sube un DOCX. Si la oferta pide un formato concreto, usa ese.",
    },
    {
      question: "¿Puedo saltarme el autocompletado de currículum de Workday?",
      answer:
        "Normalmente sí. Muchos portales de Workday ofrecen la opción Apply Manually, y aun así puedes adjuntar tu currículum. Lleva más tiempo, pero controlas cada campo.",
    },
    {
      question: "¿Un autocompletado malo perjudica mi candidatura?",
      answer:
        "Puede, si dejas errores, porque los reclutadores suelen leer el formulario rellenado. Revisa cada página antes de pulsar Next y corrige lo que haya salido mal.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "can-ats-read-pdf",
    "workday-application-status",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
