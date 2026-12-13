import { SEO_PATHS, blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "startup-vs-big-company",
  title: "¿Trabajar en una startup o en una gran empresa?",
  crumb: "Startup o gran empresa",
  description:
    "¿Startup o gran empresa? Compara sueldo, acciones, aprendizaje, riesgo y ritmo, entiende lo básico de las stock options y decide con seis preguntas claras.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Una gran empresa suele cambiar algo de libertad por un sueldo más estable, beneficios y estructura. Una startup suele cambiar algo de seguridad por más alcance, más velocidad y unas acciones que quizá valgan algo algún día, o quizá no. Ninguna es mejor; la adecuada depende de tu situación económica, del riesgo que aceptas y de lo que quieres aprender ahora.",
  top: {
    kind: "checklist",
    title: "Seis preguntas para decidir",
    intro:
      "Respóndelas con sinceridad. Si casi todas tus respuestas van hacia un lado, esa es tu dirección; la tabla de abajo explica por qué.",
    items: [
      "¿Podría pagar mis gastos varios meses si este trabajo terminara de repente?",
      "¿Quiero aprender muchas cosas rápido, o profundizar en una con buenos mentores?",
      "¿Me siento cómodo con prioridades poco claras que cambian cada mes?",
      "¿Aceptaría menos sueldo ahora a cambio de acciones que podrían no valer nada?",
      "¿Quiero un nombre conocido en mi currículum o una historia sobre lo que construí?",
      "¿Necesito patrocinio de visado, un horario fijo o beneficios que una empresa pequeña quizá no ofrezca?",
    ],
  },
  sections: [
    {
      id: "side-by-side",
      title: "Startup o gran empresa, frente a frente",
      blocks: [
        {
          type: "table",
          caption: "Cómo se comparan normalmente (cada empresa es distinta)",
          head: ["", "Startup", "Gran empresa"],
          rows: [
            [
              "Sueldo",
              "A menudo más bajo en las primeras etapas; se acerca al de mercado cuando la empresa crece",
              "Normalmente estable, con bandas salariales fijas y subidas periódicas",
            ],
            [
              "Acciones",
              "Las stock options son habituales; solo valen algo si la empresa se vende o sale a bolsa",
              "A menudo acciones (RSU) de una empresa cotizada que puedes vender cuando se consolidan",
            ],
            [
              "Beneficios",
              "Varían mucho; pueden ser básicos en las primeras etapas",
              "Normalmente más completos, con políticas fijas",
            ],
            [
              "Alcance",
              "Amplio: harás partes de varios trabajos",
              "Más estrecho y profundo, con una descripción de puesto clara",
            ],
            [
              "Aprendizaje",
              "Rápido y autodidacta, haciendo",
              "Estructurado, con formación y mentores",
            ],
            [
              "Ritmo",
              "Rápido; los planes cambian a menudo",
              "Más lento; más procesos y aprobaciones",
            ],
            [
              "Riesgo",
              "La empresa puede quedarse sin dinero o cambiar de rumbo",
              "También hay despidos, pero la empresa en sí rara vez desaparece",
            ],
            [
              "Lo que dice tu CV",
              "Lo que construiste y llevaste tú",
              "Un nombre conocido y un nivel claro",
            ],
          ],
        },
        {
          type: "p",
          text: "El tamaño no es lo único que importa. Un buen jefe y un buen equipo, en cualquiera de las dos, suelen importar más que el tipo de empresa.",
        },
      ],
    },
    {
      id: "pay-and-equity",
      title: "Sueldo y acciones: lo básico, en palabras sencillas",
      blocks: [
        {
          type: "note",
          text: "Esto es información general, no asesoramiento financiero ni fiscal. Las condiciones de las acciones cambian según la empresa y el país; lee tus propios documentos y habla con un asesor fiscal antes de decidir.",
        },
        {
          type: "ul",
          items: [
            "Las **stock options** (opciones sobre acciones) te dan derecho a comprar acciones de la empresa más adelante a un precio fijo, el **precio de ejercicio**. Pagas ese precio para **ejercerlas**.",
            "La **consolidación** (vesting) es cómo te vas ganando las opciones con el tiempo. Un calendario habitual es de cuatro años con un **cliff de un año**: no consolidas nada hasta tu primer aniversario, y después el resto se consolida por tramos regulares ([Carta](https://carta.com/learn/equity/stock-options/)).",
            "El **plazo de ejercicio** es el tiempo que tienes para comprar las opciones consolidadas después de irte. Carta dice que suele ser de 90 días, y que después las opciones no ejercidas caducan ([Carta](https://carta.com/learn/equity/leaving-company/post-termination-exercise-period/)).",
            "Los **impuestos** dependen del tipo. Por ejemplo, en EE. UU. el IRS distingue las ISO (incentive stock options) de las opciones no estatutarias, y según el tipo puedes tener que pagar al recibirlas, al ejercerlas o al venderlas ([IRS](https://www.irs.gov/taxtopics/tc427)). En España y Latinoamérica las reglas son otras: pregunta cómo tributa tu plan en tu país.",
            "La **dilución:** cuando una startup levanta más dinero, emite acciones nuevas, así que cada acción que ya existía es una parte más pequeña de la empresa.",
          ],
        },
        {
          type: "p",
          text: "La forma honesta de comparar ofertas: valora el sueldo como sueldo y trata las acciones de una startup como un posible extra con el que no puedes contar. Si solo aceptarías la startup por las acciones, piénsalo otra vez.",
        },
      ],
    },
    {
      id: "learning",
      title: "Aprendizaje: amplio o profundo",
      blocks: [
        {
          type: "p",
          text: "En una startup aprendes haciendo lo que haga falta: el ingeniero que también habla con clientes, la persona de marketing que monta la analítica. A menudo trabajarás en cosas antes de sentirte preparado. Es aprendizaje rápido, pero puede que nadie revise tu trabajo con detalle.",
        },
        {
          type: "p",
          text: "En una gran empresa aprendes bien un área, de gente que lleva años haciéndolo, con revisiones de código, guías de estilo y formación. Es más lento, pero los hábitos que adquieres suelen servirte en cualquier sitio.",
        },
        {
          type: "p",
          text: "Al principio de la carrera, mucha gente valora la mentoría de una empresa grande; otros quieren la variedad que da una startup. Pregúntate qué carencia de tus habilidades quieres cubrir primero.",
        },
      ],
    },
    {
      id: "risk",
      title: "Riesgo: qué puede salir mal",
      blocks: [
        {
          type: "ul",
          items: [
            "**En una startup:** se acaba el dinero, el producto cambia de rumbo o tu puesto desaparece cuando cambian las prioridades. Pregunta cuántos meses de dinero le quedan a la empresa (su runway) antes de entrar.",
            "**En una gran empresa:** despidos, reorganizaciones y congelaciones de contratación, a menudo decididos lejos de tu equipo. Pueden cancelar tu trabajo por motivos que nunca llegarás a saber.",
          ],
        },
        {
          type: "p",
          text: `En los dos casos, ten unos meses de ahorro si puedes y mantén tu currículum al día. Para las preguntas que te dicen cuánto riesgo tiene una startup, mira [preguntas que hacer a una startup antes de unirte](${blogPath("questions-to-ask-a-startup-before-joining")}).`,
        },
      ],
    },
    {
      id: "pace-and-structure",
      title: "Ritmo y estructura",
      blocks: [
        {
          type: "p",
          text: "Las startups van rápido porque no les queda otra: una decisión que en una gran empresa lleva un mes de reuniones puede tomarse en una tarde. El precio es menos claridad: las prioridades cambian, los procesos son mínimos y a menudo tendrás que decidir tú.",
        },
        {
          type: "p",
          text: "Las grandes empresas tienen más estructura: niveles claros, ciclos de evaluación, horarios fijos en muchos equipos y alguien cuyo trabajo es ayudarte a crecer. A unas personas eso les da tranquilidad; a otras les parece lento.",
        },
      ],
    },
    {
      id: "who-each-fits",
      title: "A quién le suele encajar cada una",
      blocks: [
        {
          type: "table",
          caption: "Un veredicto rápido",
          head: ["Elige una startup si", "Elige una gran empresa si"],
          rows: [
            [
              "Tienes ahorros y puedes vivir un tiempo con ingresos inciertos",
              "Necesitas un sueldo estable, beneficios completos o patrocinio de visado",
            ],
            [
              "Aprendes mejor haciendo muchas cosas a la vez",
              "Quieres habilidades profundas y mentores en un área",
            ],
            [
              "Quieres llevar un área entera pronto",
              "Quieres un nivel claro y un camino hacia el siguiente",
            ],
            [
              "Crees en este producto y en este equipo en concreto",
              "Quieres un nombre conocido en tu currículum para el próximo paso",
            ],
          ],
        },
        {
          type: "p",
          text: "También hay un camino intermedio: una startup en una etapa avanzada, con ingresos reales, suele pagar más cerca del mercado y sigue moviéndose rápido.",
        },
      ],
    },
    {
      id: "next-steps",
      title: "Siguientes pasos",
      blocks: [
        {
          type: "p",
          text: `¿Te inclinas por una startup? Mira las [últimas ofertas de empleo en startups](${SEO_PATHS.startupJobs}) y luego lee [cómo encontrar empleo en startups](${blogPath("how-to-find-startup-jobs")}) y [cómo conseguir trabajo en una startup de YC](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Elijas lo que elijas, pega una oferta y tu currículum en la comparación gratuita con la oferta para ver qué habilidades de la oferta muestra ya tu CV.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Es mejor trabajar en una startup o en una gran empresa?",
      answer:
        "Ninguna es mejor para todo el mundo. Una startup encaja con quien tolera el riesgo y quiere alcance y velocidad; una gran empresa, con quien quiere un sueldo estable, estructura y habilidades profundas. El equipo y el jefe concretos suelen importar más que el tamaño de la empresa.",
    },
    {
      question: "¿Pagan menos las startups que las grandes empresas?",
      answer:
        "En sueldo, a menudo sí en las primeras etapas, y menos en etapas avanzadas. Las startups suelen añadir stock options, que solo valen algo si la empresa se vende o sale a bolsa, así que compara sueldo con sueldo.",
    },
    {
      question: "¿Valen algo las acciones de una startup?",
      answer:
        "Pueden valer, pero solo si la empresa se vende o sale a bolsa a buen precio, y muchas startups nunca llegan. Tómalas como un posible extra, lee las condiciones de consolidación y de ejercicio, y habla con un asesor fiscal antes de ejercer.",
    },
    {
      question: "¿Debería entrar en una startup un recién graduado?",
      answer:
        "Puede ser un gran sitio para aprender rápido, pero tendrás menos mentoría. Si encuentras una startup con gente con experiencia en tu equipo, tienes un poco de las dos cosas.",
    },
    {
      question: "¿Es más arriesgado trabajar en una startup que en una gran empresa?",
      answer:
        "Normalmente sí, porque la propia empresa puede quedarse sin dinero. Aunque las grandes empresas también despiden. Pregunta a la startup por su runway y su última ronda de financiación antes de entrar.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "questions-to-ask-a-startup-before-joining",
    "how-to-find-startup-jobs",
    "how-to-get-a-job-at-a-yc-startup",
  ],
};

export default article;
