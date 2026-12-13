import { blogPath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "questions-to-ask-a-startup-before-joining",
  title: "Preguntas que hacer a una startup antes de unirte",
  crumb: "Preguntas a una startup",
  description:
    "Qué preguntar a una startup antes de aceptar su oferta: runway, financiación, equipo, tu puesto y tus acciones. Lista para copiar y señales de alerta.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Antes de entrar en una startup, pregunta cuánto le dura el dinero, cómo se financia, con quién vas a trabajar, qué harás de verdad y cuáles son exactamente tus acciones u opciones. Los buenos fundadores esperan estas preguntas y las responden con claridad. Copia la lista de abajo en tus notas para las últimas entrevistas.",
  top: {
    kind: "checklist",
    title: "La lista",
    intro:
      "No necesitas todas las respuestas en la primera llamada. Haz las preguntas de dinero y de puesto antes de la ronda final, y las de acciones cuando ya tengas una oferta.",
    items: [
      "¿Cuántos meses de runway (caja) tienen al ritmo de gasto actual?",
      "¿Cuándo fue su última ronda, de cuánto y con quién? ¿Cuándo piensan levantar la siguiente?",
      "¿Tienen ingresos? ¿Crecen, y de cuántos clientes vienen?",
      "¿Por qué se abre este puesto ahora y qué pasa si la contratación no sale bien?",
      "¿A quién reportaré y con quién trabajaré cada día?",
      "¿Cómo sería el éxito en mis primeros 90 días y en mi primer año?",
      "¿Cuántas personas se han ido en el último año y por qué?",
      "¿Cuántas opciones me ofrecen y cuántas acciones hay en total?",
      "¿Cuál es el precio de ejercicio y cuándo fue la última valoración 409A (si la empresa es de EE. UU.)?",
      "¿Cuál es el calendario de consolidación (vesting) y el cliff, y cuánto tiempo tengo para ejercer si me voy?",
      "¿Qué pasa con mis acciones si compran la empresa?",
    ],
  },
  sections: [
    {
      id: "money",
      title: "Dinero: runway, financiación e ingresos",
      blocks: [
        {
          type: "p",
          text: "El runway son los meses que le quedan a una startup antes de quedarse sin dinero. Ryan Choi, de Y Combinator, aconseja preguntar por el runway, el burn rate (lo que cuesta mantener la empresa cada mes) y los planes de financiación, y elegir una startup con runway suficiente para aguantar una mala época ([Y Combinator](https://www.ycombinator.com/blog/how-to-pick-the-right-startup-to-work-for)).",
        },
        {
          type: "ul",
          items: [
            "**“¿Cuántos meses de runway tienen?”** Una cifra clara es buena señal. “Estamos bien” no es una respuesta.",
            "**“¿Cuándo levantasteis la última ronda y cuándo será la siguiente?”** Una empresa que levantó hace poco tiene más margen; una que está a punto de levantar depende de que esa ronda salga bien.",
            "**“¿De dónde vienen los ingresos?”** Cuántos clientes hay y si uno solo pesa más que todos los demás.",
            "**“¿Qué recortaríais si la próxima ronda tardara más?”** Así ves cómo piensan los fundadores sobre el riesgo.",
          ],
        },
        {
          type: "p",
          text: "Parte de esto puedes comprobarlo tú. Por ejemplo, en EE. UU. muchas startups presentan un Form D público ante la SEC tras una ronda privada ([SEC](https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/form-d)), que puedes buscar en [EDGAR](https://www.sec.gov/edgar/search/). En otros países, busca la ronda en la prensa económica o en el registro mercantil.",
        },
      ],
    },
    {
      id: "team",
      title: "Equipo: los fundadores y tus compañeros",
      blocks: [
        {
          type: "ul",
          items: [
            "**“¿Cómo se conocieron los fundadores y cómo se reparten las decisiones?”**",
            "**“¿Por qué está abierto este puesto?”** Puesto nuevo, sustitución o un hueco que hasta ahora cubría otra persona.",
            "**“¿Quién se ha ido en el último año y por qué?”** Algo de rotación es normal; un patrón no.",
            "**“¿Puedo hablar con alguien que sería mi compañero?”** Una buena startup dice que sí.",
          ],
        },
        {
          type: "p",
          text: "El consejo de Ryan Choi es juzgar a los fundadores por la calidad de sus respuestas: busca respuestas “thoughtful and balanced” (pensadas y equilibradas), que cuenten lo bueno y lo malo ([Y Combinator](https://www.ycombinator.com/blog/how-to-pick-the-right-startup-to-work-for)).",
        },
      ],
    },
    {
      id: "role",
      title: "Tu puesto: qué harás de verdad",
      blocks: [
        {
          type: "ul",
          items: [
            "**“¿En qué trabajaré el primer mes?”** Una respuesta concreta significa que han pensado en la contratación.",
            "**“¿Cómo es el éxito a los 90 días y al año?”** Te van a evaluar por esto, así que tenlo por escrito.",
            "**“¿De qué seré responsable y qué compartiré?”** En una empresa pequeña harás varios trabajos. Sabe cuáles.",
            "**“¿Cómo se fijan las prioridades y cada cuánto cambian?”**",
            "**“¿Cómo es el horario en una semana normal y en una semana de lanzamiento?”**",
          ],
        },
      ],
    },
    {
      id: "equity",
      title: "Acciones: las condiciones que debes tener por escrito",
      blocks: [
        {
          type: "note",
          text: "Esto es información general, no asesoramiento financiero, legal ni fiscal. Lee tus propios documentos y habla con un asesor fiscal antes de ejercer nada. Los términos de la tabla (409A, ISO, opciones no estatutarias) son de EE. UU.; si la startup está en España o Latinoamérica, pregunta qué tipo de plan es (opciones, phantom shares, participaciones) y cómo tributa en tu país.",
        },
        {
          type: "table",
          caption: "Preguntas sobre acciones y por qué importa cada una",
          head: ["Pregunta", "Por qué importa"],
          rows: [
            [
              "¿Cuántas opciones, y cuántas acciones hay en total (totalmente diluidas)?",
              "El número de opciones por sí solo no dice nada; necesitas las dos cifras para saber qué parte de la empresa tendrías.",
            ],
            [
              "¿Cuál es el precio de ejercicio y cuándo fue la última valoración 409A?",
              "El precio de ejercicio es lo que pagarías por acción. En las empresas privadas de EE. UU. se fija igual o por encima del valor de mercado según una valoración 409A.",
            ],
            [
              "¿Cuál es el calendario de consolidación y el cliff?",
              "Un calendario habitual es de cuatro años con un cliff de un año: si te vas antes de cumplir el primer año, no te llevas nada.",
            ],
            [
              "¿Cuánto tiempo tengo para ejercer si me voy?",
              "Carta dice que el plazo suele ser de 90 días; después, las opciones no ejercidas caducan. Algunas empresas dan más tiempo.",
            ],
            [
              "¿Son ISO u opciones no estatutarias?",
              "En EE. UU., el IRS grava los dos tipos de forma distinta, también en cuándo se pagan los impuestos.",
            ],
            [
              "¿Qué pasa si compran la empresa?",
              "Algunos planes aceleran la consolidación en una venta (aceleración); muchos no.",
            ],
            [
              "¿Puedo ejercer antes de tiempo (early exercise)?",
              "Algunas empresas te dejan comprar acciones antes de que se consoliden, lo que puede cambiar cómo tributan.",
            ],
          ],
        },
        {
          type: "p",
          text: "Fuentes (en inglés): [Carta sobre las stock options](https://carta.com/learn/equity/stock-options/), [Carta sobre el plazo de ejercicio](https://carta.com/learn/equity/leaving-company/post-termination-exercise-period/), [IRS Topic 427](https://www.irs.gov/taxtopics/tc427).",
        },
        {
          type: "p",
          text: "Pregunta también cuánto dinero recuperarían primero los inversores en una venta. Los inversores suelen tener acciones preferentes que cobran antes que las acciones ordinarias de los empleados, así que un precio de venta que suena alto puede dejar poco a los accionistas ordinarios.",
        },
      ],
    },
    {
      id: "how-to-ask",
      title: "Cómo y cuándo preguntar",
      blocks: [
        {
          type: "ol",
          items: [
            "**Primeras llamadas:** pregunta por el puesto y el equipo. Demuestra interés por el trabajo.",
            "**Antes de la ronda final:** pregunta por el runway, la financiación y los ingresos. A estas alturas es normal.",
            "**Después de la oferta:** haz todas las preguntas sobre acciones y pide las respuestas por escrito. Es cuando más poder de negociación tienes.",
            "**Apúntalo.** Guarda las respuestas junto a la oferta para poder comparar dos ofertas con justicia.",
          ],
        },
        {
          type: "example",
          title: "Preguntar por el runway sin sonar nervioso",
          context: "Inventado; dicho en una entrevista final",
          text: "El puesto me entusiasma y quiero entrar sabiendo dónde me meto. ¿Cuántos meses de runway tienen al ritmo de gasto actual y cuál es el plan para la próxima ronda?",
          why: "Une la pregunta al compromiso, no a la duda, y pide una cifra y un plan de una vez.",
        },
      ],
    },
    {
      id: "red-flags",
      title: "Señales de alerta",
      blocks: [
        {
          type: "ul",
          items: [
            "Los fundadores no te dan una cifra de runway, ni siquiera aproximada.",
            "Te dicen cuántas opciones tendrás pero no el total de acciones, o dicen que el precio de ejercicio “no es importante”.",
            "No hay oferta por escrito, o te presionan para aceptar en un día.",
            "Nadie sabe describir en qué trabajarías el primer mes.",
            "Varias personas en tu puesto se fueron en el último año.",
            "Las respuestas cambian según a quién preguntes.",
          ],
        },
        {
          type: "p",
          text: "Una sola señal de alerta no siempre es motivo para decir que no. Pregunta por ella directamente; cómo responden te dice mucho.",
        },
      ],
    },
    {
      id: "next-steps",
      title: "Siguientes pasos",
      blocks: [
        {
          type: "p",
          text: `¿Aún dudas de si una startup es para ti? Lee [startup o gran empresa](${blogPath("startup-vs-big-company")}). ¿Sigues buscando la adecuada? Mira [cómo encontrar empleo en startups](${blogPath("how-to-find-startup-jobs")}) y [cómo conseguir trabajo en una startup de YC](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
        {
          type: "tool",
          tool: "scamCheck",
          text: "¿Te ha llegado una oferta de una startup de la que nunca habías oído hablar, solo por chat, que te pide dinero o datos bancarios pronto? Pega el mensaje en el detector gratuito de estafas de empleo antes de responder.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Es de mala educación preguntar a una startup por su runway?",
      answer:
        "No. Los inversores se lo preguntan a los fundadores constantemente, y los buenos fundadores también lo esperan de los candidatos. Pregúntalo antes de la ronda final, como alguien que quiere entrar sabiendo dónde se mete.",
    },
    {
      question: "¿Qué preguntas sobre acciones debo hacer antes de aceptar?",
      answer:
        "Cuántas opciones y cuántas acciones hay en total, el precio de ejercicio y la fecha de la última valoración 409A (en EE. UU.), el calendario de consolidación y el cliff, cuánto tiempo tienes para ejercer si te vas, de qué tipo son las opciones y qué pasa si compran la empresa.",
    },
    {
      question: "¿Cómo calculo cuánto valen mis acciones en una startup?",
      answer:
        "Divide tus opciones entre el total de acciones totalmente diluidas para ver tu parte, y recuerda que solo valen algo si la empresa se vende o sale a bolsa a buen precio. Tómalo como un posible extra, no como sueldo.",
    },
    {
      question: "¿Cuánto runway debería tener una startup en la que voy a entrar?",
      answer:
        "No hay una cifra única. El consejo de YC es buscar runway suficiente para aguantar una mala época y levantar la siguiente ronda. Pide la cifra y el plan por si la próxima ronda tarda más.",
    },
    {
      question: "¿Debo hacer estas preguntas en la primera entrevista?",
      answer:
        "Pregunta por el puesto y el equipo al principio. Deja el runway y la financiación para rondas posteriores, y las acciones para cuando tengas una oferta, que es cuando más poder de negociación tienes.",
    },
  ],
  tools: ["scamCheck", "jobMatch"],
  related: [
    "startup-vs-big-company",
    "how-to-get-a-job-at-a-yc-startup",
    "how-to-find-startup-jobs",
  ],
};

export default article;
