import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { atsPath, blogPath } from "../../../paths";

const HR_DIVE =
  "https://www.hrdive.com/news/near-instant-rejections-may-have-changed-job-search-behavior/875085/";
const GREENHOUSE_AUTO_REJECT =
  "https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject";
const GREENHOUSE_MATCHING =
  "https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching";
const WORKDAY_RULES =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7";
const ASHBY_AUTO_REJECT = "https://docs.ashbyhq.com/auto-reject-applications";
const ICIMS_KNOCKOUT = "https://www.icims.com/blog/recruiting-process-automation/";
const TALEO_DISQUALIFY =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-prescreeningsectioninrequisition.html";
const SAP_DISQUALIFY = "https://userapps.support.sap.com/sap/support/knowledge/en/2204476";
const SMARTRECRUITERS_KNOCKOUT =
  "https://learning.sap.com/courses/smartrecruiters-for-sap-successfactors-academy/creating-rejection-screening-questions_ed2425b9-fd44-4e3d-ab8b-e96adca1c225";
const WORKABLE_KNOCKOUT = "https://help.workable.com/hc/en-us/articles/115012238688";
const BAMBOOHR_DISQUALIFY = "https://help.bamboohr.com/s/article/587638";
const RECRUITEE_KNOCKOUT = "https://support.recruitee.com/articles/6108676";

const article: BlogArticle = {
  slug: "instant-rejection-knockout-questions",
  title: "Rechazo automático en minutos: las preguntas eliminatorias",
  crumb: "Rechazo automático",
  description:
    "¿Te rechazaron minutos después de postularte? Suele ser una pregunta eliminatoria del formulario. Cómo las usa cada ATS y qué revisar antes de enviar.",
  topic: "Candidaturas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Un correo de rechazo que llega diez minutos después de postularte da la sensación de que un robot leyó tu currículum y lo tiró a la papelera. Normalmente es más sencillo: una de tus respuestas del formulario de solicitud coincidió con una regla que la empresa había configurado de antemano.",
  top: {
    kind: "checklist",
    title: "Antes de pulsar Enviar",
    intro:
      "Estas son las preguntas que más a menudo se configuran para rechazar automáticamente. Compara cada una con la oferta de empleo antes de empezar el formulario.",
    items: [
      "Permiso de trabajo: ¿puedes trabajar legalmente en el país del puesto, y necesitarás patrocinio de visado ahora o más adelante?",
      "Ubicación: ¿puedes trabajar desde donde está el puesto, mudarte o ir a la oficina los días que pide?",
      "Años: ¿tienes los años de experiencia que la oferta pone como requisito, en la habilidad que nombra?",
      "Licencia o certificado: ¿el puesto exige uno que tengas ahora mismo, en esa región o país (por ejemplo, una colegiación profesional)?",
      "Título: ¿se exige un título, o la oferta dice “o experiencia equivalente”?",
      "Horario: ¿puedes hacer los turnos, fines de semana, guardias o viajes que describe?",
      "Incorporación: ¿puedes empezar cuando te necesitan?",
      "Salario: si el formulario pregunta tu expectativa salarial, ¿te encaja la banda publicada?",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "La respuesta corta: suelen ser tus respuestas del formulario",
      blocks: [
        {
          type: "p",
          text: "La mayoría de los sistemas de selección permiten a la empresa marcar algunas preguntas del formulario como **preguntas eliminatorias** (también llamadas preguntas de filtro o descalificantes). Si eliges la respuesta marcada, el sistema te descarta en cuanto envías la solicitud. Nadie lee antes tu currículum.",
        },
        {
          type: "p",
          text: `Pasa a menudo. En una encuesta de JobAssist a casi 7.000 adultos de Estados Unidos, Reino Unido, Canadá y Australia, [publicada por HR Dive](${HR_DIVE}) (en inglés) en noviembre de 2026, casi la mitad de quienes se habían postulado a un empleo el último año dijeron haber recibido un rechazo menos de diez minutos después de postularse.`,
        },
      ],
    },
    {
      id: "what-they-look-like",
      title: "Cómo son las preguntas eliminatorias",
      blocks: [
        {
          type: "p",
          text: "Casi siempre son preguntas de sí/no o de elegir de una lista, porque son fáciles de comprobar para un programa. Estas son típicas (ejemplos inventados, escritos como los preguntan los formularios reales):",
        },
        {
          type: "ul",
          items: [
            "“¿Tienes permiso para trabajar legalmente en España?”",
            "“¿Necesitarás, ahora o en el futuro, patrocinio para un visado de trabajo?”",
            "“¿Tienes al menos 3 años de experiencia en administración de Salesforce?”",
            "“¿Puedes trabajar de forma presencial en nuestra oficina de Ciudad de México tres días a la semana?”",
            "“¿Estás colegiado/a o tienes una licencia vigente para ejercer como enfermero/a?”",
            "“¿Tienes disponibilidad para trabajar los fines de semana?”",
            "“¿Cuál es tu nivel de estudios más alto?”",
          ],
        },
        {
          type: "p",
          text: "Un campo de texto libre (“Cuéntanos por qué te interesa”) rara vez es eliminatorio, porque no hay una única respuesta que comparar. Eso lo lee una persona, si alguien lo lee. Los portales de empleo, como LinkedIn, también permiten a las empresas añadir preguntas de filtro a sus ofertas.",
        },
      ],
    },
    {
      id: "by-system",
      title: "Reglas eliminatorias en cada sistema de selección",
      blocks: [
        {
          type: "p",
          text: "Esto es lo que dicen los fabricantes de los sistemas más comunes en sus propias páginas de ayuda (en inglés). Cada empresa decide si activa estas reglas, así que tómalo como lo que es posible, no como lo que hace cada empresa.",
        },
        {
          type: "table",
          caption:
            "Rechazo automático por respuestas del formulario, según la documentación de cada fabricante",
          head: ["Sistema", "Qué dice su documentación", "Fuente"],
          rows: [
            [
              `[Greenhouse](${atsPath("greenhouse")})`,
              "La empresa puede rechazar automáticamente algunas respuestas a preguntas de sí/no y de elegir de una lista.",
              `[Ayuda de Greenhouse](${GREENHOUSE_AUTO_REJECT})`,
            ],
            [
              `[Workday](${atsPath("workday")})`,
              "La empresa puede crear reglas que descartan candidatos automáticamente, por ejemplo a quien no puede trabajar en el país del puesto.",
              `[Documentación de Workday](${WORKDAY_RULES})`,
            ],
            [
              `[Ashby](${atsPath("ashby")})`,
              "Las reglas pueden rechazar una candidatura al enviarla, según sus respuestas, y el correo puede retrasarse varios días.",
              `[Documentación de Ashby](${ASHBY_AUTO_REJECT})`,
            ],
            [
              `[iCIMS](${atsPath("icims")})`,
              "La empresa puede añadir preguntas eliminatorias que descartan candidatos al postularse.",
              `[iCIMS](${ICIMS_KNOCKOUT})`,
            ],
            [
              `[Taleo](${atsPath("taleo")})`,
              "Las preguntas de descalificación son obligatorias, y las respuestas pueden descalificarte automáticamente.",
              `[Documentación de Oracle](${TALEO_DISQUALIFY})`,
            ],
            [
              `[SAP SuccessFactors](${atsPath("successfactors")})`,
              "Una respuesta equivocada a una pregunta descalificante te rechaza automáticamente, y las preguntas puntuadas pueden tener una nota mínima.",
              `[Nota de SAP](${SAP_DISQUALIFY})`,
            ],
            [
              `[SmartRecruiters](${atsPath("smartrecruiters")})`,
              "Cualquier pregunta de sí/no o desplegable puede ser eliminatoria. Por defecto, el correo de rechazo sale una hora después.",
              `[SAP Learning](${SMARTRECRUITERS_KNOCKOUT})`,
            ],
            [
              `[Workable](${atsPath("workable")})`,
              "Las preguntas eliminatorias son solo de sí/no. La respuesta eliminatoria te descalifica, y no te avisan.",
              `[Ayuda de Workable](${WORKABLE_KNOCKOUT})`,
            ],
            [
              `[BambooHR](${atsPath("bamboohr")})`,
              "Una pregunta de sí/no puede configurarse para descalificarte automáticamente.",
              `[Ayuda de BambooHR](${BAMBOOHR_DISQUALIFY})`,
            ],
            [
              `[Recruitee](${atsPath("recruitee")})`,
              "Las preguntas eliminatorias descalifican automáticamente la respuesta equivocada y también pueden enviar el correo de rechazo.",
              `[Ayuda de Recruitee](${RECRUITEE_KNOCKOUT})`,
            ],
          ],
        },
        {
          type: "note",
          text: "Fíjate en los tiempos. Algunos sistemas envían el no en minutos, otros esperan una hora, Ashby puede retenerlo varios días y Workable puede no avisarte nunca. Un rechazo lento también puede ser automático.",
        },
      ],
    },
    {
      id: "other-reasons",
      title: "Otros motivos de un no rápido",
      blocks: [
        {
          type: "ul",
          items: [
            "**El puesto ya estaba cubierto** o en pausa, y la oferta siguió publicada. Algunos equipos cierran de golpe todas las candidaturas pendientes.",
            "**Ya te habías postulado a la misma vacante.** Algunos sistemas marcan las candidaturas repetidas, y el reclutador puede cerrar la nueva.",
            "**Tu ubicación no encajaba.** Un domicilio fuera de la zona de contratación puede hacer que un reclutador te descarte en segundos, aunque no haya ninguna regla.",
            "**El reclutador fue rápido.** Quien revisa un montón de candidaturas puede ver un desajuste claro en segundos.",
          ],
        },
      ],
    },
    {
      id: "not-a-robot",
      title: "Lo que probablemente no está pasando",
      blocks: [
        {
          type: "p",
          text: "La historia popular dice que un software puntúa cada currículum y tira la mayoría antes de que los vea una persona. No es lo que describe la documentación de los fabricantes. Las funciones de IA que documentan clasifican, etiquetan u ordenan candidatos para que los lea un reclutador; los rechazos automáticos que documentan vienen de reglas sobre las respuestas del formulario.",
        },
        {
          type: "p",
          text: `Greenhouse, por ejemplo, dice que su Talent Matching etiqueta a cada candidato desde Strong match hasta Limited match y que nunca hace avanzar ni rechaza a nadie por sí solo ([ayuda de Greenhouse](${GREENHOUSE_MATCHING}), en inglés). Tu currículum sigue importando mucho, porque decide a quién se lee primero. Lo que pasa es que rara vez es el motivo de un rechazo que llega en minutos.`,
        },
      ],
    },
    {
      id: "answer-truthfully",
      title: "Responde con la verdad, y siempre igual",
      blocks: [
        {
          type: "p",
          text: "Es tentador marcar “sí” para pasar el filtro. No lo hagas. Tus respuestas se quedan en tu ficha en esa empresa, los reclutadores las leen cuando abren tu candidatura y se vuelven a comprobar al hacer la oferta. Una respuesta falsa sobre tu permiso de trabajo o una licencia puede hacer que retiren la oferta después de que hayas dejado tu trabajo actual.",
        },
        {
          type: "p",
          text: "La coherencia también importa. Si te postulas a varias vacantes de una empresa, el reclutador puede verlas todas juntas. Escribe una vez tus respuestas habituales (permiso de trabajo, preaviso, banda salarial, disposición a mudarte) y reutilízalas.",
        },
        {
          type: "p",
          text: `Otto para Chrome puede hacer esa parte por ti. Con ${PLANS.pro.name}, Fill with Otto rellena los formularios de Greenhouse, Lever, Ashby y Workday con tu currículum y tus respuestas guardadas, te deja a ti las preguntas de autoidentificación y consentimiento, y nunca pulsa Enviar ([ver planes](/pricing)).`,
        },
      ],
    },
    {
      id: "check-the-must-haves",
      title: "Revisa los requisitos antes de rellenar el formulario",
      blocks: [
        {
          type: "p",
          text: "Lee la oferta como un reclutador: busca las líneas que dicen requisito, imprescindible, mínimo u obligatorio, y compara cada una con tu situación real. Si alguna es un no rotundo (una licencia que no tienes, un país donde no puedes trabajar), lo más probable es que el formulario te descarte, y tu tiempo rinde más en la siguiente oferta.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Pega la oferta y tu currículum en la comprobación de compatibilidad gratuita. Te muestra las habilidades que nombra la oferta y cuáles aparecen en tu CV, para que detectes un requisito que te falta antes de empezar el formulario.",
        },
        {
          type: "p",
          text: `Si lo que falta son años de experiencia, lee [primer empleo y te piden experiencia](${blogPath("entry-level-jobs-requiring-experience")}) para saber qué tan firme suele ser esa cifra.`,
        },
      ],
    },
    {
      id: "rejected-anyway",
      title: "¿Te rechazaron igualmente? Qué hacer ahora",
      blocks: [
        {
          type: "ol",
          items: [
            "**Revisa tus respuestas.** La mayoría de los sistemas muestran una copia de tu candidatura. Si elegiste una respuesta equivocada por error (un “No” al permiso de trabajo cuando querías decir “Sí”), escribe una vez al reclutador, explícalo y pregunta si pueden reconsiderarte.",
            "**No vuelvas a postularte con otras respuestas.** El reclutador suele poder ver las dos candidaturas, y una respuesta cambiada queda peor que el no original.",
            "**Busca otras vacantes en la misma empresa.** Una pregunta eliminatoria en un puesto no bloquea los demás, salvo que el motivo (como el permiso de trabajo) se aplique a todos.",
            "**Apunta el motivo.** Si la misma pregunta te descarta una y otra vez, ajusta tu búsqueda: otras ubicaciones, puestos en remoto o empleos que no exijan esa licencia.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Por qué me rechazaron minutos después de postularme?",
      answer:
        "Lo más habitual es que una de tus respuestas del formulario coincidiera con una regla eliminatoria que configuró la empresa, como el permiso de trabajo, la ubicación o los años de experiencia. Con menos frecuencia, el puesto ya estaba cubierto o un reclutador te descartó rápido.",
    },
    {
      question: "¿Un correo de rechazo inmediato es automático?",
      answer:
        "Normalmente, sí. Sistemas como Greenhouse, SmartRecruiters y Recruitee pueden enviar el rechazo automáticamente cuando una respuesta coincide con una regla eliminatoria. Algunos lo envían al momento, otros esperan una hora y otros lo retienen varios días.",
    },
    {
      question: "¿Puedo volver a postularme tras un rechazo por pregunta eliminatoria?",
      answer:
        "Puedes postularte a otras vacantes de la misma empresa. Volver a postularte a la misma con respuestas distintas es mala idea: el reclutador puede ver las dos, y las respuestas se quedan en tu ficha.",
    },
    {
      question: "¿La IA rechaza currículums automáticamente?",
      answer:
        "No como mucha gente teme. Las funciones de IA que documentan los grandes sistemas clasifican o etiquetan candidatos para un reclutador. Los rechazos automáticos que documentan vienen de reglas sobre las respuestas del formulario.",
    },
    {
      question: "¿Debo responder “sí” para pasar una pregunta eliminatoria?",
      answer:
        "No. Las respuestas se vuelven a comprobar más adelante, y una respuesta falsa sobre tu permiso de trabajo, una licencia o un título puede costarte la oferta después de haberla aceptado.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "entry-level-jobs-requiring-experience",
    "tailor-resume-with-chatgpt",
  ],
};

export default article;
