import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const SHEETS_DROPDOWN = "https://support.google.com/docs/answer/186103";
const SHEETS_COLORS = "https://support.google.com/docs/answer/78413";
const WASHINGTON_LOG = "https://esd.wa.gov/job-search";
const UK_CLAIMANT_COMMITMENT =
  "https://www.gov.uk/government/publications/universal-credit-and-your-claimant-commitment-quick-guide/universal-credit-and-your-claimant-commitment";

const article: BlogArticle = {
  slug: "job-application-tracker-google-sheets",
  title: "Plantilla gratis de Google Sheets para tus candidaturas",
  crumb: "Plantilla de candidaturas",
  description:
    "Crea gratis en Google Sheets o Excel una plantilla de seguimiento de candidaturas en tres minutos: columnas, lista de estados y fórmula de seguimiento.",
  topic: "Búsqueda de empleo",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Una hoja de seguimiento de tu búsqueda de empleo solo tiene que responder tres preguntas: ¿dónde me postulé?, ¿en qué estado está? y ¿a quién tengo que escribir hoy? Esta plantilla lo hace en una sola hoja de Google Sheets, con una fecha de seguimiento que se rellena sola. También funciona en Excel.",
  top: {
    kind: "template",
    title: "La hoja, en cuatro piezas",
    intro:
      "Cópialas en una hoja nueva. Los pasos de abajo dicen dónde va cada pieza. Sin registro y sin complementos. Las fórmulas usan los nombres de función en español y punto y coma (;) como separador; si tu hoja usa coma, cambia cada ; por una coma.",
    parts: [
      {
        label: "Columnas",
        hint: "Pégalas en la celda A1 y luego divídelas en columnas",
        text: "Empresa,Puesto,Enlace,Sistema de selección,Fecha de envío,Versión del CV,Estado,Siguiente paso,Fecha de seguimiento,Contacto,Banda salarial,Notas",
      },
      {
        label: "Lista de estados",
        hint: "El desplegable de la columna G",
        text: "Guardada, Enviada, Filtro, Entrevista, Oferta, Rechazada, Sin respuesta",
      },
      {
        label: "Fórmula de seguimiento",
        hint: "Pégala en I2 y arrástrala hacia abajo",
        text: '=SI(E2="";"";E2+7)',
      },
      {
        label: "Regla de color para lo que vence hoy",
        hint: "Fórmula personalizada para A2:L1000",
        text: '=Y($G2="Enviada";$I2<>"";$I2<=HOY())',
      },
    ],
  },
  sections: [
    {
      id: "set-it-up",
      title: "Prepárala en tres pasos",
      blocks: [
        {
          type: "ol",
          items: [
            "**Crea la hoja y la fila de encabezado.** Abre [sheets.new](https://sheets.new) para empezar una hoja de Google Sheets en blanco. Pega la línea de Columnas en A1 y elige Datos, luego Dividir texto en columnas. Inmoviliza la fila con Ver, luego Inmovilizar, luego 1 fila.",
            `**Añade el desplegable de estados.** Selecciona la columna G desde G2 hacia abajo, elige Insertar, luego Desplegable, y escribe los siete estados como opciones ([pasos de Google](${SHEETS_DROPDOWN})).`,
            `**Añade la fecha de seguimiento y el color.** Pega la fórmula en I2 y arrástrala hacia abajo; da formato de fecha a la columna I con Formato, luego Número, luego Fecha. Después selecciona A2:L1000, elige Formato, luego Formato condicional, escoge “La fórmula personalizada es” y pega la regla de color ([pasos de Google](${SHEETS_COLORS})). Las filas a las que toca hacer seguimiento se iluminan.`,
          ],
        },
        {
          type: "note",
          text: "¿Usas Excel? Pega la línea de Columnas en A1 y usa Datos, luego Texto en columnas, con la coma como separador. El desplegable es Validación de datos con una Lista, y la regla de color va en Formato condicional, Nueva regla, “Utilice una fórmula que determine las celdas para aplicar formato”. Si tu Excel o tu hoja están en inglés, usa IF, AND, TODAY, OR y COUNTIF en lugar de SI, Y, HOY, O y CONTAR.SI.",
        },
      ],
    },
    {
      id: "columns",
      title: "Para qué sirve cada columna",
      blocks: [
        {
          type: "table",
          caption: "Las doce columnas",
          head: ["Columna", "Qué poner", "Por qué está"],
          rows: [
            [
              "Empresa",
              "El nombre de la empresa",
              "Para ordenar y detectar candidaturas repetidas",
            ],
            [
              "Puesto",
              "El título exacto de la oferta",
              "Dos puestos de una misma empresa se confunden después",
            ],
            [
              "Enlace",
              "La dirección de la oferta",
              "Las ofertas desaparecen; guarda también una copia del texto en Notas",
            ],
            [
              "Sistema de selección",
              "Workday, Greenhouse, Lever, etc. (suele aparecer en la dirección de la página de solicitud), o el portal por el que te postulaste",
              "Cada uno usa palabras de estado y un acceso distintos",
            ],
            [
              "Fecha de envío",
              "El día en que la enviaste",
              "La fórmula de seguimiento cuenta desde aquí",
            ],
            [
              "Versión del CV",
              "El nombre del archivo que enviaste, como “CV-AnalistaDatos-v3”",
              "Para prepararte con la versión que de verdad leyeron",
            ],
            ["Estado", "Uno de los siete estados", "De un vistazo ves cómo va todo"],
            [
              "Siguiente paso",
              "Lo próximo que harás, en pocas palabras",
              "Convierte la hoja en una lista de tareas",
            ],
            [
              "Fecha de seguimiento",
              "La rellena la fórmula: una semana después de postularte",
              "Para que nada se te escape",
            ],
            [
              "Contacto",
              "Reclutador o quien te recomendó, con correo o LinkedIn",
              "A quién hacer seguimiento",
            ],
            [
              "Banda salarial",
              "La banda publicada, si la hay",
              "Útil cuando salga la pregunta del salario",
            ],
            [
              "Notas",
              "Referencia de la oferta, nombres de quien te entrevistó, lo que sea",
              "Tu memoria",
            ],
          ],
        },
        {
          type: "p",
          text: `Las dos columnas que la mayoría de las plantillas se saltan son las más útiles. **Versión del CV** importa en cuanto adaptas tu currículum a cada oferta: cuando te llame un reclutador, quieres tener delante la versión que vio. Si usas un CV con foto para algunas ofertas y sin foto para otras, apúntalo también aquí. **Sistema de selección** te dice cómo leer el estado del portal (mira [los estados de candidatura en Workday](${blogPath("workday-application-status")})) y con qué cuenta entrar.`,
        },
      ],
    },
    {
      id: "statuses",
      title: "Una lista de estados, usada siempre igual",
      blocks: [
        {
          type: "table",
          caption: "Los siete estados",
          head: ["Estado", "Úsalo cuando"],
          rows: [
            ["Guardada", "Piensas postularte pero aún no lo has hecho"],
            ["Enviada", "Enviaste la candidatura"],
            [
              "Filtro",
              "Tienes programada o hecha una llamada con el reclutador o una primera criba",
            ],
            ["Entrevista", "Estás en entrevistas con el equipo"],
            ["Oferta", "Tienes una oferta"],
            ["Rechazada", "Te dijeron que no"],
            ["Sin respuesta", "Hiciste seguimiento y sigues sin noticias; ya has pasado página"],
          ],
        },
        {
          type: "p",
          text: "Quédate con estos siete. Una lista de veinte estados cuesta mantenerla, y los recuentos de abajo dejan de tener sentido.",
        },
      ],
    },
    {
      id: "follow-up-formula",
      title: "Cómo funcionan la fecha de seguimiento y los colores",
      blocks: [
        {
          type: "p",
          text: "La fórmula de la columna I suma siete días a la fecha de la columna E y se queda en blanco hasta que escribes una fecha. ¿Prefieres dos semanas? Cambia el 7 por 14.",
        },
        {
          type: "p",
          text: 'La regla de color resalta una fila cuando su estado sigue en Enviada y su fecha de seguimiento es hoy o anterior. Cuando hagas el seguimiento, cambia a mano la fecha de I al siguiente control, o cambia el estado. Añade una segunda regla con la fórmula =O($G2="Rechazada";$G2="Sin respuesta") y un relleno gris para atenuar las filas cerradas.',
        },
      ],
    },
    {
      id: "weekly-review",
      title: "Una revisión semanal de 15 minutos",
      blocks: [
        {
          type: "ol",
          items: [
            "Ordena por Fecha de seguimiento y envía los seguimientos que tocan.",
            "Actualiza cada estado que cambió esta semana. Revisa el portal de cada sistema de selección para las que se quedaron en silencio.",
            "Pasa a Sin respuesta todo lo que lleve 30 días sin contestar.",
            "Mira las filas Guardada y elige las que merecen una candidatura esta semana.",
            "Echa un vistazo a los recuentos (siguiente sección) y decide una cosa que cambiar.",
          ],
        },
      ],
    },
    {
      id: "numbers-to-watch",
      title: "Las cifras que debes vigilar",
      blocks: [
        {
          type: "p",
          text: "Pon estas fórmulas en una columna libre o en una segunda pestaña para contar cada estado:",
        },
        {
          type: "ul",
          items: [
            '=CONTAR.SI(G:G;"Enviada") para las candidaturas abiertas.',
            '=CONTAR.SI(G:G;"Filtro") para las primeras llamadas.',
            '=CONTAR.SI(G:G;"Entrevista") para las entrevistas.',
          ],
        },
        {
          type: "p",
          text: `Donde se estancan las cifras te dice qué arreglar. Muchas candidaturas y ninguna llamada suele apuntar al currículum o al encaje: comprueba que cada uno muestra los requisitos imprescindibles de la oferta con la [comprobación de compatibilidad con la oferta](${SEO_PATHS.jobMatch}), gratuita. Llamadas que no llegan a entrevista apuntan a esa primera conversación, y entrevistas que no acaban en oferta apuntan a las entrevistas.`,
        },
      ],
    },
    {
      id: "job-search-log",
      title: "Úsala como registro para la prestación por desempleo",
      blocks: [
        {
          type: "p",
          text: `Si cobras una prestación por desempleo, puede que tengas que demostrar que buscas trabajo activamente y registrar dónde te postulaste. Dos ejemplos de fuera: el estado de Washington (Estados Unidos) dice que debes llevar un registro de todas tus actividades de búsqueda de empleo y que puede contactar con las empresas que anotes ([Washington ESD](${WASHINGTON_LOG}), en inglés), y en el Reino Unido el compromiso del Universal Credit puede incluir búsqueda de empleo periódica ([GOV.UK](${UK_CLAIMANT_COMMITMENT}), en inglés).`,
        },
        {
          type: "p",
          text: "Esta hoja ya recoge casi todo lo que piden esos registros: la empresa, el puesto, la fecha y el contacto. Las normas cambian según el país y la región, así que consulta qué pide tu servicio público de empleo y añade la columna que falte, por ejemplo cómo te postulaste.",
        },
      ],
    },
    {
      id: "when-a-sheet-stops-working",
      title: "Cuando la hoja ya no da abasto",
      blocks: [
        {
          type: "p",
          text: "Una hoja funciona bien hasta que te postulas a muchas ofertas por semana y las novedades llegan por correo más rápido de lo que puedes copiarlas. Ahí es donde la gente deja de actualizarla.",
        },
        {
          type: "p",
          text: `El [seguimiento de candidaturas](${SEO_PATHS.applicationTracker}) de Otto guarda la misma información en un tablero, con el currículum que enviaste y un recordatorio de seguimiento. Una cuenta gratuita sigue ${TRACKER_LIMITS.free} candidatura. ${PLANS.pro.name} sigue hasta ${TRACKER_LIMITS.pro.toLocaleString("es")} y se actualiza con los correos de tus procesos de selección: los reenvías a tu propia dirección de Otto con un filtro de Gmail, y un correo de “gracias por tu candidatura” añade la oferta mientras que una invitación a entrevista la hace avanzar ([ver planes](/pricing)).`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Antes de que tu próxima candidatura entre en la hoja, revisa la versión del CV que vas a enviar con el revisor de currículum gratuito. Muestra el texto que el software de selección extrae de tu archivo.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Hay una versión de esta plantilla para Excel?",
      answer:
        "Las mismas piezas funcionan en Excel. Pega las columnas en A1 y usa Texto en columnas, crea el desplegable con Validación de datos y añade la regla de color con Formato condicional y “Utilice una fórmula”.",
    },
    {
      question: "¿Qué columnas debe tener una hoja de seguimiento de candidaturas?",
      answer:
        "Como mínimo empresa, puesto, enlace, fecha de envío, estado y fecha de seguimiento. Vale la pena añadir versión del CV y sistema de selección: te dicen qué archivo vio el reclutador y cómo leer el estado del portal.",
    },
    {
      question: "¿Cuándo debo hacer seguimiento de una candidatura?",
      answer:
        "Una semana después de postularte es un momento habitual para preguntar, por eso la fórmula suma siete días. Cámbialo a tu gusto, y haz seguimiento una o dos veces, no más.",
    },
    {
      question: "¿Debo anotar ofertas a las que aún no me he postulado?",
      answer:
        "Sí, con el estado Guardada. Así conservas el enlace de la oferta y puedes planificar la semana. En tu revisión semanal, borra las filas Guardada que hayas descartado.",
    },
    {
      question: "¿Puedo usarla como registro para la prestación por desempleo?",
      answer:
        "Cubre casi todo lo que piden esos registros, pero cada país o región fija sus propias normas. Consulta qué exige tu servicio de empleo y añade la columna que falte, como cómo te postulaste.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "workday-application-status",
    "tailor-resume-with-chatgpt",
    "instant-rejection-knockout-questions",
  ],
};

export default article;
