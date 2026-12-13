import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "greenhouse-icims-taleo-application-status",
  title: "Estados de candidatura en Greenhouse, iCIMS y Taleo",
  crumb: "Estados de candidatura",
  description:
    "Qué significan los estados de tu candidatura en Greenhouse, iCIMS, Taleo, SuccessFactors, Lever y Ashby, según sus manuales, y qué hacer en cada uno.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Casi todos los estados de una candidatura dicen dónde está tu solicitud, no qué se ha decidido. Cada empresa pone nombre a sus propios pasos, así que la misma etiqueta puede significar cosas distintas en dos empresas. Aquí tienes lo que dice la documentación de cada sistema y qué hacer después.",
  top: {
    kind: "checklist",
    title: "¿Qué sistema de selección usa esta oferta?",
    intro:
      "Mira la dirección de la página donde rellenas la solicitud, no la portada de empleo de la empresa. La primera coincidencia te dice el sistema.",
    items: [
      "boards.greenhouse.io o job-boards.greenhouse.io: Greenhouse",
      "jobs.lever.co: Lever",
      "jobs.ashbyhq.com: Ashby",
      "myworkdayjobs.com: Workday",
      "icims.com en cualquier parte de la dirección: iCIMS",
      "taleo.net: Oracle Taleo",
      "successfactors.com o successfactors.eu: SAP SuccessFactors",
      "¿Sigues sin saberlo? El pie del formulario o el aviso de privacidad suele nombrar el software.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "La respuesta corta: el estado es la etiqueta de la empresa",
      blocks: [
        {
          type: "p",
          text: "El software de selección, o ATS (sistema de seguimiento de candidatos), deja que cada empresa elija las palabras que ves. La documentación de Taleo dice que los administradores pueden personalizar los estados que se muestran a los candidatos ([documentación de Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otcug/c-jobsubmissionstatus.html)). SAP SuccessFactors guarda una etiqueta interna y otra distinta para el candidato en cada estado ([nota de SAP](https://userapps.support.sap.com/sap/support/knowledge/en/2536174)). Y los propios fabricantes no te dirán más:",
        },
        {
          type: "ul",
          items: [
            "Greenhouse dice que es “solely a processor of candidate applications” (solo procesa las candidaturas) y que no comparte el estado de ninguna; te remite a la empresa ([centro de ayuda de Greenhouse](https://support.greenhouse.io/hc/en-us/articles/360037854231-Candidate-inquiries-about-application-status)).",
            "iCIMS dice que puedes ver tu estado en tu panel de candidato y que las dudas sobre él van a la empresa donde te postulaste ([ayuda de iCIMS para candidatos](https://team.icims.com/jobseekerhelp)).",
          ],
        },
        {
          type: "p",
          text: "Así que lee el estado como “dónde está mi solicitud” y el correo de una persona como la noticia de verdad.",
        },
      ],
    },
    {
      id: "status-table",
      title: "Qué significa cada estado, sistema por sistema",
      blocks: [
        {
          type: "table",
          caption:
            "Qué significa cada estado, según los manuales del fabricante cuando lo explican",
          head: ["Sistema", "Estado que ves", "Qué significa", "Qué hacer"],
          rows: [
            [
              "Greenhouse",
              "**Active** (en MyGreenhouse)",
              "Tu candidatura está abierta. Todas empiezan como activas.",
              "Espera unas dos semanas y luego haz seguimiento",
            ],
            [
              "Greenhouse",
              "**Inactive** (en MyGreenhouse)",
              "Con los estados activados, pasa a inactiva cuando se envía el correo de rechazo, o cuatro días después de la fecha de rechazo si no se envió ninguno.",
              "Pasa página; pide comentarios solo si tuviste entrevista",
            ],
            [
              "iCIMS",
              "**Under Review**, **Under Consideration**, **In Progress**",
              "Etiquetas que la empresa puso a sus propios pasos. No confirman que una persona haya leído tu solicitud.",
              "Haz seguimiento a las dos semanas, más o menos",
            ],
            [
              "Taleo",
              "**Draft**",
              "Empezaste la solicitud pero no la enviaste.",
              "Termínala y envíala, o no cuenta",
            ],
            [
              "Taleo",
              "**Complete** o **Completed**",
              "Terminaste la solicitud y pulsaste Submit. No dice nada de una revisión ni de una decisión.",
              "Apunta la fecha y espera",
            ],
            [
              "Taleo",
              "**Withdrawn**",
              "Retiraste la candidatura.",
              "Vuelve a postularte solo si la oferta sigue abierta",
            ],
            [
              "SuccessFactors",
              "La etiqueta propia de la empresa",
              "Cada estado tiene una etiqueta para el candidato que escribe la empresa, distinta de la que ven los reclutadores.",
              "Trátalo como en iCIMS: un paso, no una decisión",
            ],
            [
              "Lever, Ashby",
              "Normalmente ninguno",
              "No encontramos una página de estado para candidatos en su documentación pública, así que el correo es tu estado.",
              "Vigila tu bandeja de entrada y la carpeta de spam",
            ],
          ],
        },
        {
          type: "p",
          text: "Fuentes: [seguimiento de candidaturas en MyGreenhouse](https://support.greenhouse.io/hc/en-us/articles/35745912017435-MyGreenhouse-Application-Tracking), [estados de solicitud en Oracle Taleo](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otcug/c-jobsubmissionstatus.html), [Oracle: qué es una solicitud completada](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-completedcandidatesubmission.html). Todas en inglés.",
        },
      ],
    },
    {
      id: "greenhouse",
      title: "Greenhouse: Application Review y MyGreenhouse",
      blocks: [
        {
          type: "p",
          text: "Todo proceso en Greenhouse empieza con una etapa **Application Review** y termina con una etapa **Offer**; los pasos intermedios los decide la empresa ([centro de ayuda de Greenhouse](https://support.greenhouse.io/hc/en-us/articles/115002194903-Interview-plan-overview)). Los reclutadores filtran candidatos en Application Review, y ahí también actúan las reglas automáticas que pueden hacerte avanzar o descartarte.",
        },
        {
          type: "p",
          text: "Si te postulaste en un portal de empleo de Greenhouse, una cuenta gratuita de MyGreenhouse reúne tus candidaturas en un solo sitio. Según Greenhouse, una candidatura aparece como activa por defecto y pasa a inactiva tras un rechazo, y al candidato no se le avisa del cambio. Así que una candidatura inactiva sin ningún correo suele significar que la empresa la ha cerrado.",
        },
        {
          type: "p",
          text: `Cómo lee y busca currículums Greenhouse lo explicamos en nuestra [guía de Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "icims",
      title: "iCIMS: Under Review, Under Consideration y los demás",
      blocks: [
        {
          type: "p",
          text: "iCIMS no publica una lista única de estados, porque cada empresa define los suyos. Las páginas que aseguran que **Under Consideration** siempre va antes o después de **Under Review** están adivinando; el orden depende de cómo montó sus pasos esa empresa.",
        },
        {
          type: "ul",
          items: [
            "**En qué puedes confiar:** el estado cambió, así que alguien o algo movió tu candidatura.",
            "**En qué no:** en que un reclutador la haya leído o en que la decisión esté cerca.",
            "**Qué ayuda:** las empresas que usan iCIMS pueden añadir preguntas eliminatorias que descartan candidatos al enviar la solicitud ([blog de iCIMS](https://www.icims.com/blog/recruiting-process-automation/)). Si el rechazo llega rápido, revisa primero tus respuestas del formulario.",
          ],
        },
        {
          type: "p",
          text: `Mira la [guía de iCIMS](${atsPath("icims")}) para ver qué más documenta iCIMS.`,
        },
      ],
    },
    {
      id: "taleo",
      title: "Taleo: lo que significa “Completed” y lo que no",
      blocks: [
        {
          type: "p",
          text: "Oracle define una solicitud completada como aquella en la que el candidato terminó el formulario y pulsó Submit ([documentación de Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-completedcandidatesubmission.html)). Eso es todo. No indica que el puesto esté cubierto ni que te hayan descartado.",
        },
        {
          type: "p",
          text: "Dos datos de Taleo importan más que el estado. Las preguntas de descalificación son obligatorias, y tus respuestas pueden descartarte de forma automática. Además, la empresa puede marcar habilidades y preguntas como obligatorias (Required), y los reclutadores pueden ver solo a quienes cumplen todas ([documentación de Oracle](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21b/otfru/prescreening-candidates.html)).",
        },
        {
          type: "p",
          text: `Más en nuestra [guía de Taleo](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "successfactors-lever-ashby",
      title: "SuccessFactors, Lever y Ashby",
      blocks: [
        {
          type: "ul",
          items: [
            `**SAP SuccessFactors:** el estado que ves es la etiqueta para candidatos que escribió la empresa. Una respuesta incorrecta a una pregunta eliminatoria te descarta automáticamente, y la empresa puede fijar una puntuación mínima en las preguntas valoradas ([nota de SAP](https://userapps.support.sap.com/sap/support/knowledge/en/2204476)). Mira la [guía de SuccessFactors](${atsPath("successfactors")}).`,
            `**Lever:** los reclutadores pueden ver un porcentaje de **Talent Fit** que indica cuánto se parecen tus habilidades a las del puesto, y Lever dice que la decisión final es del reclutador ([Lever](https://www.lever.co/ai-features)). Mira la [guía de Lever](${atsPath("lever")}).`,
            `**Ashby:** la empresa puede crear reglas que rechazan una candidatura automáticamente al enviarla, según las respuestas del formulario, y el correo puede retenerse varios días ([documentación de Ashby](https://docs.ashbyhq.com/auto-reject-applications)). Mira la [guía de Ashby](${atsPath("ashby")}).`,
          ],
        },
        {
          type: "note",
          text: "**“Flagged as spam” en Ashby.** Ashby puede comprobar si un formulario lo envió una persona o un bot, y su documentación avisa de que un ajuste estricto “might cause Ashby to reject applications from actual candidates” (puede rechazar a candidatos reales) ([documentación de Ashby](https://docs.ashbyhq.com/job-board-application-spam-protection)). Si un formulario no se envía, prueba más tarde, y si sigue fallando, escribe al reclutador de la empresa con el enlace de la oferta.",
        },
      ],
    },
    {
      id: "silent-rejections",
      title: "Por qué el correo de rechazo llega tarde, o nunca",
      blocks: [
        {
          type: "p",
          text: "El silencio no siempre significa que sigues en el proceso. Ashby deja que la empresa retenga los correos de rechazo varios días, las preguntas eliminatorias de Workable te descartan sin avisarte ([centro de ayuda de Workable](https://help.workable.com/hc/en-us/articles/115012238688)) y, cuando una empresa activa los estados de MyGreenhouse, Greenhouse marca la candidatura como inactiva cuatro días después del rechazo aunque no haya salido ningún correo. Muchas empresas no envían ninguno.",
        },
        {
          type: "p",
          text: `Workday tiene sus propios estados; mira [qué significa cada estado de Workday](${blogPath("workday-application-status")}). Para todos los sistemas, la [guía de sistemas de selección](${SEO_PATHS.ats}) recoge lo que documenta cada fabricante.`,
        },
      ],
    },
    {
      id: "what-to-do",
      title: "Qué hacer en cada estado",
      blocks: [
        {
          type: "ol",
          items: [
            "**Submitted, Complete o Active:** apunta la fecha. No hagas seguimiento todavía.",
            `**Sin cambios tras unas dos semanas:** envía un seguimiento breve al reclutador. Usa una de estas [plantillas de correo de seguimiento](${blogPath("follow-up-email-after-applying")}).`,
            "**Un cambio de estado después de una entrevista:** si nadie te ha escrito, pregunta a la persona que organizó tu entrevista cómo va el proceso.",
            "**Inactive, Not selected o Rejected:** pasa página. Si tuviste entrevista, está bien pedir comentarios en una línea y con educación.",
            "**Sin cambios en un mes y sin respuesta a tu seguimiento:** dalo por cerrado y dedica tu tiempo a ofertas más recientes.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Guarda todos los estados en un solo sitio",
      blocks: [
        {
          type: "p",
          text: `Cada empresa es una cuenta distinta, aunque usen el mismo sistema, así que los estados acaban repartidos en una docena de accesos. Lleva una sola lista con la empresa, el enlace de la oferta, el sistema, la fecha en que te postulaste y el último estado. Una [plantilla de seguimiento en Google Sheets](${blogPath("job-application-tracker-google-sheets")}) basta.`,
        },
        {
          type: "p",
          text: `El [seguimiento de candidaturas](${SEO_PATHS.applicationTracker}) de Otto guarda ${TRACKER_LIMITS.free} candidatura con recordatorio de seguimiento en una cuenta gratuita. ${PLANS.pro.name} sigue hasta ${TRACKER_LIMITS.pro.toLocaleString("es")} y actualiza cada una con tus correos de empleo, así que un correo de rechazo cambia el estado por ti.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Qué significa “Under Consideration” en iCIMS?",
      answer:
        "Es una etiqueta que la empresa eligió para uno de sus pasos. Significa que tu candidatura sigue abierta, pero no confirma que una persona la haya leído. Si no cambia en unas dos semanas, haz seguimiento con el reclutador.",
    },
    {
      question: "¿“Submission status: Completed” en Taleo significa que me rechazaron?",
      answer:
        "No. La documentación de Oracle define una solicitud completada como aquella en la que terminaste el formulario y pulsaste Submit. No dice nada de una revisión ni de una decisión.",
    },
    {
      question: "¿Greenhouse me puede decir el estado de mi candidatura?",
      answer:
        "No. Greenhouse dice que procesa candidaturas para las empresas y que no comparte el estado de ninguna, así que contacta con la empresa. Si te postulaste en un portal de Greenhouse, MyGreenhouse muestra si cada candidatura está activa o inactiva.",
    },
    {
      question: "¿Por qué cambió mi estado sin ningún correo?",
      answer:
        "Muchos sistemas cambian el estado antes de enviar un correo, o en lugar de enviarlo. Greenhouse, por ejemplo, no avisa al candidato cuando una candidatura pasa a inactiva. Toma el cambio como una pista y espera a que una persona lo confirme.",
    },
    {
      question: "¿Puedo saber si un reclutador abrió mi candidatura?",
      answer:
        "No en los sistemas de este artículo. Ninguna de sus documentaciones públicas describe que se muestre al candidato cuándo un reclutador ve su solicitud.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: ["workday-application-status", "follow-up-email-after-applying", "how-to-get-past-ats"],
};

export default article;
