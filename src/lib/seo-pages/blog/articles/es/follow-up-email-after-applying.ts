import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const MONSTER_FOLLOW_UP =
  "https://www.monster.com/career-advice/article/job-application-process-following-up";
const GREENHOUSE_AFTER_APPLY =
  "https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job";
const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";

const article: BlogArticle = {
  slug: "follow-up-email-after-applying",
  title: "Correo de seguimiento tras postularte: 3 plantillas",
  crumb: "Correo de seguimiento",
  description:
    "Tres plantillas de correo de seguimiento para una candidatura sin respuesta, más un mensaje de LinkedIn: cuándo enviar cada una, a quién y qué no escribir.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Si no has tenido noticias, espera unas dos semanas tras una candidatura en frío (una semana si te recomendaron) y envía un correo breve al reclutador o a quien contrata. Abajo tienes tres correos, para el primer recordatorio, el segundo y el cierre, y un mensaje de LinkedIn.",
  top: {
    kind: "template",
    title: "Tres correos de seguimiento y un mensaje de LinkedIn",
    intro:
      "Copia el que encaje, rellena los corchetes y mantenlo así de corto. Envía cada uno una sola vez.",
    parts: [
      {
        label: "Asunto del correo 1",
        hint: "Entre 1 y 2 semanas después de postularte",
        text: "Seguimiento: candidatura a [puesto], [tu nombre]",
      },
      {
        label: "Correo 1",
        hint: "El primer recordatorio",
        text: "Hola, [nombre]: el [fecha] envié mi candidatura al puesto de [puesto] y quería preguntar por los plazos del proceso. Sigo muy interesado/a, sobre todo por [algo concreto de la oferta o del equipo]. En mi puesto actual [un resultado que encaje con el requisito principal de la oferta]. Si necesitas algo más, te lo envío con gusto. Gracias, [tu nombre] [teléfono]",
      },
      {
        label: "Asunto del correo 2",
        hint: "Entre 2 y 3 semanas después del primero",
        text: "Re: candidatura a [puesto]",
      },
      {
        label: "Correo 2",
        hint: "Responde en el mismo hilo y aporta algo nuevo",
        text: "Hola, [nombre]: un breve seguimiento de mi candidatura a [puesto]. Desde mi último correo, [algo nuevo y relevante: un proyecto terminado, un certificado, un enlace a tu trabajo]. Si el puesto sigue abierto, me encantaría tener una conversación corta. Gracias de nuevo, [tu nombre]",
      },
      {
        label: "Asunto del correo 3",
        hint: "Tu último mensaje sobre esta vacante",
        text: "Cierre: candidatura a [puesto]",
      },
      {
        label: "Correo 3",
        hint: "Educado, y deja la puerta abierta",
        text: "Hola, [nombre]: no he tenido noticias sobre el puesto de [puesto], así que entiendo que el proceso ha seguido sin mí. Me gustaría seguir en consideración para puestos parecidos en [equipo o empresa], y estaré atento/a a la página de empleo. Un saludo, [tu nombre]",
      },
      {
        label: "Mensaje de LinkedIn",
        hint: "Corto, junto con la solicitud de contacto",
        text: "Hola, [nombre]: hace poco me postulé al puesto de [puesto] en tu equipo. Llevo [tiempo] dedicándome a [la habilidad principal del puesto], y hace poco [un resultado]. Me encantaría conectar. [tu nombre]",
      },
    ],
  },
  sections: [
    {
      id: "when-to-send",
      title: "Cuándo enviar cada uno",
      blocks: [
        {
          type: "p",
          text: `Los portales de empleo coinciden bastante en los plazos. Monster recomienda hacer seguimiento una semana después de postularte con una recomendación y unas dos semanas después de una candidatura en frío por un portal, y luego esperar otras una o dos semanas antes de volver a escribir ([Monster](${MONSTER_FOLLOW_UP}), en inglés). Si la oferta o el correo de confirmación dan un plazo, espera a que pase.`,
        },
        {
          type: "table",
          caption: "Un calendario de seguimiento sencillo",
          head: ["Cuándo", "Qué enviar", "Por qué"],
          rows: [
            [
              "Día 0",
              "Nada, o una nota breve a quien contrata si la encuentras",
              "Postularte pronto importa más que hacer seguimiento pronto",
            ],
            ["Entre el día 7 y el 14", "Correo 1", "Tiempo suficiente para una primera revisión"],
            [
              "Entre el día 21 y el 30",
              "Correo 2, en el mismo hilo",
              "Aporta algo nuevo en lugar de repetirte",
            ],
            ["Después", "Correo 3, una vez", "Cierra con educación; luego pasa a otra cosa"],
          ],
        },
        {
          type: "p",
          text: `¿Por qué no antes? Greenhouse dice que la mayoría de los reclutadores revisan las candidaturas en el orden en que llegan ([blog de Greenhouse](${GREENHOUSE_AFTER_APPLY}), en inglés), así que la primera semana tu candidatura probablemente siga en la cola.`,
        },
      ],
    },
    {
      id: "who-to-send-it-to",
      title: "A quién enviarlo",
      blocks: [
        {
          type: "ol",
          items: [
            "**El reclutador que aparece en la oferta** o en tu correo de confirmación. Es la mejor opción cuando existe.",
            "**La persona responsable del equipo**, si la oferta nombra el equipo y puedes encontrar quién lo dirige en la web de la empresa o en LinkedIn.",
            "**Un buzón general de empleo**, como último recurso. Pon el puesto y la referencia de la oferta, si la hay, en el asunto.",
          ],
        },
        {
          type: "p",
          text: "Escribe a una persona cada vez. El mismo correo a cinco personas de la empresa parece ruido, y pueden comentarlo entre ellas. Si te postulaste por un portal de empleo que no muestra ningún contacto, un mensaje corto por LinkedIn a quien selecciona para ese equipo suele ser la única vía.",
        },
      ],
    },
    {
      id: "what-never-to-write",
      title: "Lo que nunca debes escribir",
      blocks: [
        {
          type: "ul",
          items: [
            "**“Solo quería saber si recibieron mi candidatura”.** La recibieron. Di mejor por qué encajas.",
            "**Culpa o presión:** “Llevo tres semanas esperando” o “Necesito una respuesta antes del viernes”. Si tienes un plazo real, como otra oferta, dilo con claridad y amabilidad.",
            "**Tu currículum entero otra vez.** Basta con un resultado que encaje con el puesto.",
            "**Un mensaje largo.** Si hay que desplazarse en el teléfono para leerlo, recórtalo.",
            "**Seguimientos diarios o semanales.** Dos seguimientos y un cierre son más que suficientes.",
          ],
        },
      ],
    },
    {
      id: "why-silence-is-normal",
      title: "Por qué el silencio es normal",
      blocks: [
        {
          type: "p",
          text: `El silencio no suele ser personal. Indeed enumera motivos habituales por los que las empresas dejan de responder: demasiadas candidaturas, calendarios de contratación que se retrasan, presupuestos que se aplazan y planes que cambian ([Indeed](${INDEED_GHOST_JOBS}), en inglés). Algunas ofertas ni siquiera se van a cubrir; mira [cómo saber si es una oferta fantasma](${blogPath("is-it-a-ghost-job")}).`,
        },
        {
          type: "p",
          text: "Los rechazos también pueden llegar tarde o no llegar nunca. Algunos sistemas de selección permiten retrasar varios días los correos de rechazo, y muchas empresas nunca los envían.",
        },
      ],
    },
    {
      id: "check-the-status-first",
      title: "Mira primero la página de estado",
      blocks: [
        {
          type: "p",
          text: `Antes de escribir, revisa el portal de candidatos de la empresa si tiene uno. Un estado que cambió a Inactive o Not selected te ahorra un correo. Para saber qué significa cada etiqueta, consulta [los estados de candidatura en Greenhouse, iCIMS y Taleo](${blogPath("greenhouse-icims-taleo-application-status")}) o [los estados de candidatura en Workday](${blogPath("workday-application-status")}).`,
        },
      ],
    },
    {
      id: "after-an-interview",
      title: "Después de una entrevista, el correo es otro",
      blocks: [
        {
          type: "p",
          text: `Estas plantillas son para candidaturas sin respuesta. Después de una entrevista, envía un correo de agradecimiento en menos de un día y haz seguimiento si pasa el plazo que te dieron. La herramienta gratuita de [correo de agradecimiento tras la entrevista](${SEO_PATHS.interviewEmail}) te ayuda a escribir el primero.`,
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Ten tus seguimientos en una sola lista",
      blocks: [
        {
          type: "p",
          text: `Los seguimientos solo funcionan si te acuerdas de ellos. Anota cada candidatura con su fecha, su contacto y el día en que toca el siguiente seguimiento. Una [plantilla de seguimiento en Google Sheets](${blogPath("job-application-tracker-google-sheets")}) es suficiente.`,
        },
        {
          type: "p",
          text: `El [seguimiento de candidaturas](${SEO_PATHS.applicationTracker}) de Otto sigue ${TRACKER_LIMITS.free} candidatura con recordatorio de seguimiento en una cuenta gratuita. ${PLANS.pro.name} sigue hasta ${TRACKER_LIMITS.pro.toLocaleString("es")} y actualiza cada una a partir de los correos de tus procesos de selección, para que veas cuáles necesitan todavía un recordatorio.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Cuánto debo esperar para hacer seguimiento de una candidatura?",
      answer:
        "Unas dos semanas tras una candidatura en frío y una semana si te recomendaron, salvo que la oferta o el correo de confirmación den un plazo. Después, espera otras una o dos semanas antes de un segundo seguimiento.",
    },
    {
      question: "¿Puedo hacer seguimiento si la oferta dice “no llamar ni escribir”?",
      answer:
        "Respétalo. Cumple la indicación para las llamadas y el buzón general; como mucho, envía un mensaje corto por LinkedIn al reclutador.",
    },
    {
      question: "¿Hago el seguimiento por correo o por teléfono?",
      answer:
        "Por correo. Es fácil de responder cuando tienen un momento y deja por escrito tu nombre y el puesto. Llama solo si la oferta lo invita.",
    },
    {
      question: "¿Cuántas veces debo hacer seguimiento?",
      answer:
        "Dos seguimientos y un cierre educado, como mucho. Después, dedica tu tiempo a ofertas más recientes.",
    },
    {
      question: "¿Qué asunto debo poner?",
      answer:
        "Algo que un reclutador pueda archivar en un segundo: “Seguimiento: candidatura a [puesto], [tu nombre]”. Incluye la referencia de la oferta si la tiene.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "greenhouse-icims-taleo-application-status",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
