import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, comparePath } from "../../../paths";

const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const WORKABLE_FILES =
  "https://help.workable.com/hc/en-us/articles/115012238108-What-types-of-files-can-be-uploaded-on-the-application-form";
const SAP_PARSING = "https://userapps.support.sap.com/sap/support/knowledge/en/2081576";
const RECRUITEE_PARSING = "https://support.recruitee.com/articles/4752121";

const article: BlogArticle = {
  slug: "can-ats-read-pdf",
  title: "¿El ATS lee tu CV en PDF, Canva o a dos columnas?",
  crumb: "¿El ATS lee tu currículum?",
  description:
    "¿Un ATS lee un currículum en PDF, hecho en Canva o a dos columnas? Lo que dicen Greenhouse, Workday, Lever y otros, y cómo probar tu CV gratis al momento.",
  topic: "Currículum",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Sí, los grandes sistemas de selección leen PDF, siempre que el texto sea texto de verdad. Los problemas vienen del diseño: imágenes, cuadros de texto, barras laterales y algunas columnas. Esto es lo que dice el fabricante de cada sistema, y cómo probar tu propio archivo en un minuto.",
  top: {
    kind: "tool",
    tool: "resumeChecker",
    title: "Prueba tu archivo en 60 segundos",
    intro:
      "Sube tu currículum en PDF o Word al revisor de currículum gratuito. Te muestra el texto que el software de selección extrae de tu archivo, en orden de lectura, y avisa de columnas, cuadros de texto y datos de contacto atrapados en el encabezado. No hace falta cuenta. ¿Prefieres no subirlo? Abre tu PDF, selecciona todo, copia y pega en un editor de texto plano: lo que ves es más o menos lo que recibe un lector automático.",
  },
  sections: [
    {
      id: "short-answer",
      title: "La respuesta corta",
      blocks: [
        {
          type: "ul",
          items: [
            "**PDF:** sí, si puedes seleccionar el texto. Un PDF escaneado o hecho solo de imagen no se puede leer.",
            "**Word (DOCX):** sí. Taleo y Workable incluyen los archivos de Word en su documentación.",
            "**Canva:** a menudo, pero sus barras laterales, marcos de texto e iconos pueden desordenar la lectura. Pruébalo.",
            "**Dos columnas:** a veces. Greenhouse y Recruitee dicen que las columnas confunden a sus lectores.",
          ],
        },
        {
          type: "p",
          text: "Cada empresa configura su sistema de seguimiento de candidatos (ATS) a su manera, así que nadie puede prometerte cómo tratará tu archivo una empresa concreta. Lo que sí puedes hacer es comprobar que tu archivo entrega su texto limpio y en el orden correcto.",
        },
      ],
    },
    {
      id: "by-system",
      title: "Qué dice cada sistema de selección sobre archivos y diseño",
      blocks: [
        {
          type: "p",
          text: "Cada fila sale de las páginas de ayuda o la documentación del propio fabricante (en inglés).",
        },
        {
          type: "table",
          caption: "Archivos y diseños de currículum, por sistema de selección",
          head: ["Sistema", "Qué dice su documentación", "Fuente"],
          rows: [
            [
              `[Greenhouse](${atsPath("greenhouse")})`,
              "No lee currículums de más de 2,5 MB. Las columnas, las tablas y los datos de contacto en el encabezado, el pie de página o un cuadro de texto le dan problemas.",
              `[Ayuda de Greenhouse](${GREENHOUSE_PARSE})`,
            ],
            [
              `[Lever](${atsPath("lever")})`,
              "No lee imágenes, ni probablemente ningún archivo cuyo texto no puedas seleccionar.",
              `[Ayuda de Lever](${LEVER_PARSING})`,
            ],
            [
              `[Workday](${atsPath("workday")})`,
              "Lo que lee cambia según el diseño y el orden de las palabras; los archivos sin imágenes funcionan mejor. Nunca rellena Habilidades ni Idiomas.",
              `[Documentación de Workday](${WORKDAY_PARSING})`,
            ],
            [
              `[Taleo](${atsPath("taleo")})`,
              "La búsqueda por palabras clave lee archivos adjuntos en PDF, Word, RTF, texto y HTML.",
              `[Documentación de Oracle](${TALEO_SEARCH})`,
            ],
            [
              `[Workable](${atsPath("workable")})`,
              "Acepta PDF, DOC, DOCX, RTF, HTML u ODT, hasta 5 MB.",
              `[Ayuda de Workable](${WORKABLE_FILES})`,
            ],
            [
              `[SAP SuccessFactors](${atsPath("successfactors")})`,
              "Los PDF escaneados o hechos a partir de imágenes no se leen bien. Los desplegables nunca se rellenan desde tu currículum.",
              `[Nota de SAP](${SAP_PARSING})`,
            ],
            [
              `[Recruitee](${atsPath("recruitee")})`,
              "Las columnas, los gráficos, el texto dentro de imágenes o un correo que solo aparece en el encabezado o el pie suelen darle problemas.",
              `[Ayuda de Recruitee](${RECRUITEE_PARSING})`,
            ],
          ],
        },
        {
          type: "p",
          text: `El patrón se repite en todos: texto real, un único orden de lectura y los datos de contacto en el cuerpo. Las [guías de ATS](${SEO_PATHS.ats}) tienen las notas completas de cada sistema.`,
        },
      ],
    },
    {
      id: "pdf-or-word",
      title: "¿PDF o Word? Cuál enviar",
      blocks: [
        {
          type: "ol",
          items: [
            "**Si la oferta de empleo o el formulario piden un formato, úsalo.** Con eso está decidido.",
            "**Si no, un PDF con texto real es una buena opción por defecto.** Se ve igual en cualquier pantalla y todos los sistemas de arriba lo leen.",
            "**Envía un DOCX** si tu PDF no pasa la prueba de seleccionar texto y no puedes arreglar la exportación, o si un reclutador te pide un archivo editable.",
            "**Que pese poco.** Greenhouse se detiene en 2,5 MB y Workable en 5 MB. Un currículum de texto suele pesar mucho menos; un archivo grande suele indicar una imagen o una fuente incrustada.",
          ],
        },
      ],
    },
    {
      id: "canva",
      title: "¿El ATS lee los currículums hechos en Canva?",
      blocks: [
        {
          type: "p",
          text: "Canva exporta texto real, así que las palabras suelen estar ahí. El problema es el orden. Un diseño de Canva es un conjunto de cajas colocadas en la página, y un lector puede tomarlas en el orden en que se añadieron, no en el que las lee tu vista. Una barra lateral de habilidades puede acabar en mitad de un empleo, o tu nombre puede caer al final.",
        },
        {
          type: "ul",
          items: [
            "Elige un diseño de una sola columna, o pasa el contenido de la barra lateral a la columna principal.",
            "Pon tu correo y tu teléfono en el cuerpo, no en una franja de encabezado ni dentro de una forma.",
            "Cambia los iconos (un teléfono, un sobre) por palabras: “Teléfono”, “Correo”.",
            "Descárgalo como PDF estándar y no elijas ninguna opción que convierta el archivo en una imagen.",
            "Haz la prueba de copiar y pegar, o pasa el archivo descargado por el revisor de currículum.",
          ],
        },
        {
          type: "p",
          text: `¿Quieres un diseño de una columna desde el principio? La [comparativa entre Otto y Canva](${comparePath("canva")}) muestra la diferencia en los currículums.`,
        },
      ],
    },
    {
      id: "two-columns",
      title: "¿El ATS lee un currículum a dos columnas?",
      blocks: [
        {
          type: "p",
          text: "A veces. Un lector que recorre la página de lado a lado mezcla las dos columnas línea a línea: medio puesto y luego media habilidad. Un lector que entiende las columnas lo hace bien. No puedes saber cuál usa cada empresa, y Greenhouse y Recruitee citan las columnas como un problema conocido.",
        },
        {
          type: "p",
          text: "El revisor de currículum avisa si tu diseño tiene dos columnas y muestra en qué orden lee tu texto. Si ahí el orden sale mal, da por hecho que también sale mal en algunos sistemas de selección. Si se lee limpio, vas mejor, pero una columna sigue siendo la opción más segura.",
        },
      ],
    },
    {
      id: "other-layout-details",
      title: "Encabezados, iconos, tablas, enlaces, fuentes y foto",
      blocks: [
        {
          type: "table",
          caption: "Decisiones de diseño más pequeñas y qué hacer",
          head: ["Elemento", "El riesgo", "Qué hacer"],
          rows: [
            [
              "Encabezado y pie de página",
              "Greenhouse y Recruitee dicen que los datos de contacto que solo están ahí pueden perderse",
              "Pon tu nombre, correo y teléfono en el cuerpo",
            ],
            [
              "Tablas",
              "Las celdas pueden leerse desordenadas",
              "Usa líneas simples y tabulaciones",
            ],
            [
              "Iconos y símbolos",
              "Se leen como caracteres raros o se saltan",
              "Usa palabras: Correo, Teléfono, LinkedIn",
            ],
            [
              "Enlaces",
              "Un enlace escondido detrás de una palabra puede perderse",
              "Muestra la dirección como texto, por ejemplo linkedin.com/in/tunombre",
            ],
            [
              "Fuentes",
              "Las fuentes poco comunes pueden convertir letras en caracteres equivocados",
              "Usa una fuente común y haz la prueba de copiar y pegar",
            ],
            [
              "Viñetas, negrita, cursiva",
              "Rara vez son un problema por sí solas",
              "Usa viñetas redondas sencillas y poco formato",
            ],
            [
              "Foto",
              "Es habitual en España y Latinoamérica, pero el lector no la lee y hace el archivo más pesado",
              "Si la incluyes, que sea pequeña y sin texto encima; para candidaturas por ATS o empresas de otros países, mejor dejarla fuera",
            ],
          ],
        },
      ],
    },
    {
      id: "scanned-pdfs",
      title: "PDF escaneados o hechos solo de imagen",
      blocks: [
        {
          type: "p",
          text: "Un escaneo, una foto hecha con el teléfono guardada como PDF o un diseño exportado como imagen no contienen texto, solo píxeles. Lever y SAP dicen que sus lectores no pueden con ellos. La prueba es sencilla: si no puedes seleccionar una palabra del PDF, vuelve al documento original y exporta un PDF nuevo, o envía un DOCX.",
        },
      ],
    },
    {
      id: "the-fix",
      title: "La solución: una plantilla de una columna",
      blocks: [
        {
          type: "p",
          text: `Si tu archivo no pasa la prueba, lo más rápido suele ser cambiar el diseño, no reescribir el currículum. Las [plantillas de currículum](${SEO_PATHS.resumeTemplates}) de Otto son todas de una columna con texto real, y cada PDF se prueba leyéndolo de vuelta. Dos de ellas, Classic y Compact, se descargan gratis en PDF. Puedes pegar tu contenido en el [creador de currículum](${SEO_PATHS.resumeBuilder}) y cambiar de formato sin volver a escribirlo.`,
        },
        {
          type: "p",
          text: `¿Te postulas a través de Workday? [El autocompletado del currículum en Workday no funciona](${blogPath("workday-resume-autofill-not-working")}) explica qué revisar en el propio formulario.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿El ATS lee un PDF hecho con LaTeX?",
      answer:
        "Normalmente sí, porque LaTeX genera texto real. Algunas fuentes y caracteres especiales salen mal al copiarlos, así que haz la prueba de copiar y pegar o usa el revisor de currículum, y corrige lo que se convierta en símbolos raros.",
    },
    {
      question: "¿Sirve un currículum hecho en Google Docs?",
      answer:
        "Sí. Ve a Archivo, luego Descargar, y elige PDF o Word. Los dos conservan el texto real. No envíes un enlace para compartir salvo que el formulario lo pida.",
    },
    {
      question: "¿Mi CV tiene que ocupar una sola página para el ATS?",
      answer:
        "No. El número de páginas no cambia si el texto se puede leer o no. La extensión importa a la persona que lo lee: una página es habitual al empezar tu carrera, y dos es normal con más experiencia.",
    },
    {
      question: "¿El ATS lee las viñetas?",
      answer:
        "Sí. Las viñetas redondas sencillas no dan problemas. Los símbolos poco comunes, como flechas o marcas de verificación de una fuente especial, pueden convertirse en caracteres raros, así que pruébalos.",
    },
    {
      question: "¿El ATS lee los enlaces?",
      answer:
        "Lee el texto que ves. Si el enlace está detrás de una palabra como “Portafolio”, la dirección puede perderse, así que escríbela completa.",
    },
  ],
  tools: ["resumeChecker", "jobMatch", "bulletChecker"],
  related: [
    "workday-resume-autofill-not-working",
    "tailor-resume-with-chatgpt",
    "quantify-resume-without-numbers",
  ],
};

export default article;
