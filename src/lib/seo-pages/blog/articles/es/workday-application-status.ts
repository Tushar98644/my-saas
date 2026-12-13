import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const UW_STATUSES = "https://www.washington.edu/jobs/after-applying/";
const UW_MADISON_VIEW =
  "https://hr.wisc.edu/hr-guides/for-hr-professionals/candidate-view-by-job-application-status/";
const UW_PROCESS =
  "https://hr.uw.edu/talent/hiring-process/workday-recruiting-job-aids/job-application-business-process/";
const WORKDAY_CANDIDATE_PROFILE = "https://blog.workday.com/en-us/workday-candidate-profile.html";

const article: BlogArticle = {
  slug: "workday-application-status",
  title: "Estados de solicitud en Workday: qué significa cada uno",
  crumb: "Estados de Workday",
  description:
    "Qué significan estados de Workday como Submitted, In Process o No Longer Under Consideration, con fuentes, y qué hacer mientras esperas en cada uno.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Un estado de Workday muestra dónde está tu candidatura dentro del proceso de una empresa. Casi nunca te dice una decisión, y cada empresa elige las palabras que ves. Aquí tienes cómo leerlos, con las guías de dos empresas una al lado de la otra. Los estados aparecen en inglés en negrita, tal como suelen verse en el portal.",
  top: {
    kind: "checklist",
    title: "Lee tu estado en 30 segundos",
    intro:
      "Las palabras cambian según la empresa, así que busca la línea que más se parezca a la tuya. La tabla completa y las fuentes están más abajo.",
    items: [
      "Submitted o Received: ha llegado. Nadie la ha movido todavía. Espera.",
      "In Process, In Progress o Under Review: está en algún paso del proceso de la empresa, antes o después de una entrevista. Espera unas dos semanas y luego haz un solo seguimiento.",
      "Under Consideration o enviada al equipo de selección: pasó el primer filtro. Vigila tu correo y las tareas de tu Candidate Home.",
      "Interview, Assessment u Offer: una persona ha actuado. Revisa tu correo y cualquier tarea que te pida el portal.",
      "Not Selected, No Longer Under Consideration, Completed o Process Complete: esta oferta está cerrada para ti. Postúlate a otros puestos de la empresa si encajas.",
      "Withdrawn o Withdrew: tú, o alguien en tu nombre, retiró la candidatura.",
      "Sin estado o desaparecida: puede que la oferta se haya cancelado o retirado. Mira la pestaña Inactive antes de suponer nada.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "La respuesta corta: el mismo software, distintas palabras",
      blocks: [
        {
          type: "p",
          text: "Workday es un software de selección (ATS) que cada empresa configura a su manera. Cada una decide por qué pasos pasa una oferta y qué etiqueta ves en cada paso. Así que **In Process** en una empresa e **In Progress** en otra pueden significar lo mismo, y una sola etiqueta puede abarcar varios pasos.",
        },
        {
          type: "p",
          text: "Dos universidades públicas de EE. UU. que contratan con Workday publican lo que ven sus candidatos. Puestas una al lado de la otra, muestran lo mucho que cambian las palabras:",
        },
        {
          type: "table",
          caption: "Lo que ven los candidatos en dos empresas que usan Workday",
          head: ["Dónde estás", "University of Washington", "University of Wisconsin–Madison"],
          rows: [
            [
              "Acabas de postularte",
              "**In Progress** (Recursos Humanos revisa los requisitos mínimos)",
              "**Submitted** (la etapa de revisión)",
            ],
            [
              "Pasaste el primer filtro",
              "**Sent to dept** (la tiene el responsable de contratación)",
              "**In Progress** (cualquier etapa activa posterior, entrevistas incluidas)",
            ],
            ["Te descartaron", "**Not selected**", "**Completed**, pasa a la pestaña Inactive"],
            [
              "Oferta cancelada",
              "**Recruitment Canceled**",
              "**Completed**, pasa a la pestaña Inactive",
            ],
            ["Te retiraste", "**Withdrew**", "**Withdrew**"],
          ],
        },
        {
          type: "p",
          text: `Fuentes (en inglés): la [página de la University of Washington sobre qué pasa después de postularte](${UW_STATUSES}) y la [guía de UW–Madison sobre lo que ven los candidatos](${UW_MADISON_VIEW}). Fíjate en que **In Progress** significa “acaba de llegar” en una y “pasó el primer filtro” en la otra.`,
        },
      ],
    },
    {
      id: "status-decoder",
      title: "Qué significa cada estado de Workday, uno por uno",
      blocks: [
        {
          type: "p",
          text: "Estas son las etiquetas por las que más se pregunta. En esta tabla, “normalmente” importa de verdad: la configuración de tu empresa decide el significado exacto.",
        },
        {
          type: "table",
          caption: "Estados habituales de Workday y qué hacer",
          head: ["Estado", "Qué suele significar", "Qué hacer ahora"],
          rows: [
            [
              "**Submitted**, **Application Received**",
              "Tu candidatura llegó y espera la primera revisión.",
              "Nada todavía. Termina cualquier tarea que aparezca en Candidate Home.",
            ],
            [
              "**In Process**, **In Progress**",
              "Estás en un paso activo. En algunas empresas es el primer filtro; en otras abarca todo hasta la oferta.",
              "Espera. Si pasan dos semanas sin noticias, envía un seguimiento breve.",
            ],
            [
              "**Under Review**",
              "Alguien está revisando las candidaturas de esta oferta, a menudo frente a los requisitos mínimos.",
              "Espera. Comprueba que el teléfono y el correo de tu cuenta son correctos.",
            ],
            [
              "**Under Consideration**, **Sent to dept**",
              "Pasaste el primer filtro y el equipo de selección puede ver tu candidatura.",
              "Prepárate: vuelve a leer la oferta y tu currículum, y ten el teléfono a mano.",
            ],
            [
              "**Interview**, **Screen**, **Assessment**",
              "Una persona te ha pasado a ese paso. Las entrevistas suelen concertarse por correo, fuera de Workday.",
              "Revisa tu bandeja de entrada, la carpeta de spam y las tareas de Candidate Home.",
            ],
            [
              "**Offer**, **Background Check**, **Ready for Hire**",
              "Estás al final del proceso.",
              "Atento a la oferta o a los formularios, y responde rápido.",
            ],
            [
              "**Not Selected**, **No Longer Under Consideration**",
              "Estás fuera de esta oferta. Puede pasar en cualquier paso.",
              "Pasa página y postúlate a otros puestos de la empresa que encajen.",
            ],
            [
              "**Completed**, **Process Complete**",
              "El proceso terminó para ti: te descartaron, o la oferta se cerró o se canceló.",
              "Dalo por cerrado salvo que un correo diga otra cosa.",
            ],
            [
              "**Withdrawn**, **Withdrew**",
              "Se retiró la candidatura, normalmente tú.",
              "Si no fuiste tú, contacta con el reclutador.",
            ],
            [
              "Sin estado o desaparecida",
              "Lo más probable es que la oferta se cerrara, se cancelara o se retirara.",
              "Mira la pestaña Inactive y luego dalo por cerrado.",
            ],
          ],
        },
        {
          type: "note",
          text: "Las empresas grandes suelen publicar una guía breve de estados para candidatos, como las dos de arriba. Busca el nombre de la empresa más “application status” o “estado de la candidatura” antes de adivinar.",
        },
      ],
    },
    {
      id: "in-process-after-interview",
      title: "“In Process” antes de una entrevista y después",
      blocks: [
        {
          type: "p",
          text: "**Antes de una entrevista,** **In Process** suele significar que tu candidatura está en el montón que se está revisando. No se ha decidido nada.",
        },
        {
          type: "p",
          text: `**Después de una entrevista,** la misma etiqueta suele quedarse igual mientras el equipo entrevista a otras personas, pide referencias o consigue la aprobación de una oferta. En UW–Madison, por ejemplo, todas las etapas activas después de la primera revisión muestran al candidato el mismo **In Progress** ([fuente](${UW_MADISON_VIEW})). Una entrevista, una comprobación de referencias y una oferta en preparación se ven idénticas desde tu lado.`,
        },
        {
          type: "p",
          text: "Así que, después de una entrevista de trabajo, el correo del reclutador te dice más que el portal. Si te dieron una fecha para responderte, espera hasta el día siguiente y luego haz un solo seguimiento.",
        },
      ],
    },
    {
      id: "why-it-sits-still",
      title: "Por qué un estado puede quedarse quieto semanas",
      blocks: [
        {
          type: "ul",
          items: [
            "**Lo mueve una persona, no un temporizador.** La etiqueta cambia cuando un reclutador te pasa a la siguiente etapa. Si esta semana no ha abierto la oferta, no cambia nada.",
            `**Un cambio no siempre te envía un mensaje.** La guía de UW–Madison avisa a su propio personal de que cambiar el estado de un candidato, incluso para descartarlo o cerrar la oferta, no le envía nada salvo que escriban un mensaje ([fuente](${UW_MADISON_VIEW})).`,
            "**La oferta sigue abierta mientras reúnen candidatos.** Muchos equipos esperan a tener un grupo antes de leer ninguna, así que quienes se postulan primero pueden ser quienes más esperan.",
            `**Las candidaturas que quedan se cierran al final.** En la University of Washington, los candidatos que siguen esperando en las dos primeras etapas se descartan automáticamente una semana después de que alguien llegue a **Ready for hire** ([fuente](${UW_PROCESS})). Es una de las razones por las que un **Not selected** puede llegar semanas después de postularte.`,
          ],
        },
      ],
    },
    {
      id: "process-complete",
      title: "Qué significa “Process Complete” o “Completed”",
      blocks: [
        {
          type: "p",
          text: "Normalmente significa que el proceso ha terminado para ti. En UW–Madison, **Completed** abarca todas las formas en que puede acabar una candidatura salvo la retirada: te descartaron o se canceló la oferta. Además, mueve la oferta a tu pestaña Inactive.",
        },
        {
          type: "p",
          text: "Si llegó un correo con el cambio, léelo primero: “hemos decidido seguir adelante con otros candidatos” es un no para esta oferta, mientras que “este puesto se ha cancelado” significa que no se lo dieron a nadie. Ninguno de los dos te impide volver a postularte a la misma empresa.",
        },
      ],
    },
    {
      id: "what-to-do-when",
      title: "Qué hacer el día 7, el 14 y el 30",
      blocks: [
        {
          type: "ol",
          items: [
            "**Día 7:** no hagas nada con esta oferta. Asegúrate de haber terminado todas las tareas de Candidate Home, como formularios o una prueba. Sigue postulándote a otras.",
            "**Día 14:** si el estado no se ha movido y encuentras a un reclutador o al responsable de contratación, envía una nota breve con el nombre del puesto y el número de referencia de la vacante (suele aparecer como R-algo en Candidate Home o en la oferta).",
            "**Día 30:** cuéntalo como un no en tu propia planificación, aunque el portal siga diciendo **In Process**. Si vuelven a contactarte, una buena noticia sigue siendo buena.",
          ],
        },
      ],
    },
    {
      id: "find-the-recruiter",
      title: "Cómo encontrar al reclutador de una oferta en Workday",
      blocks: [
        {
          type: "ul",
          items: [
            "**Vuelve a leer la oferta.** Algunas ponen el nombre de un reclutador o el correo de un equipo cerca del final.",
            "**Busca en LinkedIn** el nombre de la empresa más “recruiter”, “reclutador”, “talent acquisition” o “selección”, y busca a alguien que contrate para ese equipo o esa ciudad.",
            "**Revisa los correos que ya recibiste.** El correo de “gracias por tu candidatura” a veces lo firma una persona o trae una dirección de respuesta.",
            "**Sé breve.** Di qué puesto es, da el número de referencia, añade una línea sobre por qué encajas y pregunta si hay novedades. Un mensaje, no una serie.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Cada empresa es un sitio de Workday distinto: lleva una sola lista",
      blocks: [
        {
          type: "p",
          text: `Cada empresa tiene su propio portal de empleo en Workday, y normalmente inicias sesión en cada uno por separado. No hay una página de Workday que reúna todas las ofertas a las que te has postulado en distintas empresas. Workday ha anunciado un [Candidate Profile](${WORKDAY_CANDIDATE_PROFILE}) reutilizable que espera tener a principios de 2027, pero incluso entonces seguirás postulándote en el portal de cada empresa.`,
        },
        {
          type: "p",
          text: `Así que lleva tu propia lista: empresa, puesto, número de referencia, la fecha en que te postulaste y la fecha para hacer seguimiento. Nuestra [plantilla gratuita de seguimiento en Google Sheets](${blogPath("job-application-tracker-google-sheets")}) ya tiene esas columnas, y la [guía de Workday](${atsPath("workday")}) recoge lo que dice la documentación de Workday sobre cómo lee tu currículum.`,
        },
        {
          type: "p",
          text: `O deja que la lleve Otto. El [seguimiento de candidaturas](${SEO_PATHS.applicationTracker}) guarda ${TRACKER_LIMITS.free} candidatura con recordatorio de seguimiento en una cuenta gratuita. Con ${PLANS.pro.name}, sigue hasta ${TRACKER_LIMITS.pro.toLocaleString("es")} y mueve cada tarjeta cuando llegan tus correos de empleo. ${PLANS.pro.name} también activa Fill with Otto en Otto para Chrome, que rellena los formularios de Workday y Greenhouse con tu currículum para que tú los revises y los envíes ([ver planes](/pricing)).`,
        },
      ],
    },
    {
      id: "fast-rejections",
      title: "¿Te descartaron en minutos?",
      blocks: [
        {
          type: "p",
          text: `Un **Not Selected** que llega justo después de postularte suele venir de una regla sobre tus respuestas del formulario, no de una persona leyendo tu currículum. La [documentación de Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7) dice que las empresas pueden crear reglas que descartan candidatos automáticamente, por ejemplo a quien no tenga permiso para trabajar en el país del puesto. Lee [por qué llegan los rechazos instantáneos](${blogPath("instant-rejection-knockout-questions")}) antes de tu próxima candidatura.`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Si Workday rellenó tu formulario con puestos o fechas equivocados, revisa tu archivo en el revisor de currículum gratuito. Te muestra el texto que extrae de tu CV el software de selección, para que veas qué falló.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Qué significa “In Process” en Workday?",
      answer:
        "Significa que tu candidatura está en un paso activo del proceso de la empresa. Según cómo haya configurado Workday, puede ser el primer filtro o cualquier paso hasta la oferta, así que no es ni un sí ni un no.",
    },
    {
      question: "¿Puedo ver si alguien abrió mi candidatura en Workday?",
      answer:
        "No. Candidate Home muestra un estado, no quién miró tu candidatura ni cuándo. Un cambio de estado es la única señal que recibes, y algunas empresas solo lo cambian al final.",
    },
    {
      question: "¿Un cambio de estado significa que me han rechazado?",
      answer:
        "No por sí solo. Pasar de Submitted a In Process suele significar que avanzaste. Las etiquetas como Not Selected, No Longer Under Consideration o Completed son las que significan que la oferta está cerrada para ti.",
    },
    {
      question: "¿Cuánto tiempo se queda una candidatura de Workday en In Process?",
      answer:
        "No hay un plazo fijo. Depende de cuánta gente se postuló y de lo rápido que trabaje el equipo. Si pasan dos semanas sin noticias, haz un solo seguimiento y sigue postulándote a otras ofertas mientras tanto.",
    },
    {
      question: "¿Por qué mi candidatura pasó a la pestaña Inactive?",
      answer:
        "En las empresas que usan la vista estándar de Workday, una oferta pasa a Inactive cuando tu candidatura termina: te descartaron, te retiraste o se canceló la oferta.",
    },
    {
      question: "¿Me avisará Workday por correo cuando cambie mi estado?",
      answer:
        "No siempre. Al menos la guía de una empresa avisa a su personal de que un cambio de estado no envía nada al candidato salvo que escriban un mensaje, así que mira el portal de vez en cuando.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "workday-resume-autofill-not-working",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
