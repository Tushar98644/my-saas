import { FREE_JOB_MATCHES } from "@/config/plans";
import { planPrice } from "@/lib/billing/prices";
import { ROUTES } from "@/components/site/routes";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { blogPath } from "../../../paths";

// Each app's own page, read 2026-12-17. Prices change; the article says when they were read.
const SORCE_APP = "https://apps.apple.com/us/app/sorce-ai-job-search/id6504584959";
const SORCE_YC = "https://www.ycombinator.com/companies/sorce";
const IRIS_SITE = "https://irisjobs.live";
const IRIS_APP = "https://apps.apple.com/app/id6761863089";
const JOBSWIPE_APP = "https://apps.apple.com/us/app/-/id949875493";

const PRO = planPrice("pro", "month");

const article: BlogArticle = {
  slug: "swipe-job-apps",
  title: "Tinder para empleos: apps de swipe comparadas (2026)",
  crumb: "Apps de empleo con swipe",
  description:
    "Tinder para empleos: comparamos Sorce, Iris, JobSwipe y Otto Sensei. Cuáles se postulan por ti, cuáles solo guardan la oferta y cuánto cuesta cada una.",
  topic: "Búsqueda de empleo",
  published: "2026-12-17",
  updated: "2026-12-17",
  author: BLOG_AUTHOR,
  lead: "Sí, hay apps de empleo que funcionan como Tinder: ves una oferta cada vez y deslizas a la derecha o a la izquierda. La gran diferencia entre ellas es qué hace el deslizamiento a la derecha. En Sorce e Iris, envía una candidatura por ti. En JobSwipe y Otto Sensei, guarda la oferta y te postulas tú. Así se comparan las cuatro, con los precios publicados el 17 de diciembre de 2026.",
  top: {
    kind: "checklist",
    title: "Elige una en 30 segundos",
    intro: "Responde a esto y ve directo a la app que te encaja.",
    items: [
      "¿Quieres que una app envíe las candidaturas por ti? Mira Sorce (iPhone) o Iris (iPhone, Android, web).",
      "¿Quieres una lista corta gratis y postularte tú? JobSwipe (iPhone).",
      "¿Quieres ofertas que encajan con tu currículum cada día, guardadas con un swipe, y postularte tú? Otto Sensei (cualquier navegador).",
      "¿No lo tienes claro? Empieza con una app que guarda, no con una que envía, para que no salga nada que no hayas leído.",
    ],
  },
  sections: [
    {
      id: "compared",
      title: "Las cuatro apps, lado a lado",
      blocks: [
        {
          type: "table",
          caption:
            "Qué hace el swipe a la derecha en cada app, según la página de cada una (leída el 17 de diciembre de 2026; precios en dólares estadounidenses)",
          head: ["App", "Dónde", "Swipe a la derecha", "Precio"],
          rows: [
            [
              `[Sorce](${SORCE_APP})`,
              "iPhone",
              "Su IA se postula en la web de la empresa",
              "Descarga gratis; pases dentro de la app, como $14.99 a la semana o $39.99 al mes",
            ],
            [
              `[Iris](${IRIS_SITE})`,
              "iPhone, Android, web",
              "Su IA rellena y envía la candidatura",
              "Empieza gratis; un plan de prueba de $9.99 cubre 30 candidaturas cada 14 días",
            ],
            [
              `[JobSwipe](${JOBSWIPE_APP})`,
              "iPhone",
              "Añade la oferta a tu lista corta",
              "Gratis, sin compras dentro de la app",
            ],
            [
              `[Otto Sensei](${ROUTES.home})`,
              "Navegador web, más una extensión de Chrome",
              "Guarda la oferta; te postulas tú",
              `Gratis: ${FREE_JOB_MATCHES} ofertas afines al día. Pro: ${PRO} al mes`,
            ],
          ],
        },
        {
          type: "p",
          text: "Los precios de las apps cambian a menudo, y el App Store muestra cada compra dentro de la app sin decir siempre a qué plan pertenece. Comprueba el precio dentro de la app antes de pagar.",
        },
      ],
    },
    {
      id: "apply-or-save",
      title: "¿Deslizar para postularte o para guardar?",
      blocks: [
        {
          type: "p",
          text: "Esta es la decisión que importa. Una app que se postula con el swipe convierte un gesto en una candidatura enviada. Es rápido, y es la promesa principal de Sorce e Iris. El precio es el control: no ves el formulario, las preguntas de filtro ni las respuestas antes de que salgan.",
        },
        {
          type: "p",
          text:
            "Una app que guarda con el swipe solo arma una lista. Sigues abriendo cada oferta y postulándote, pero tú decides qué va en el formulario. Eso pesa sobre todo en formularios con preguntas eliminatorias, como el permiso de trabajo, los años de experiencia o una licencia obligatoria. Una respuesta equivocada ahí puede acabar con la candidatura antes de que una persona la lea ([cómo funcionan las preguntas eliminatorias](" +
            blogPath("instant-rejection-knockout-questions") +
            ")).",
        },
        {
          type: "ul",
          items: [
            "**Elige deslizar para postularte** si te postulas a muchos puestos parecidos, tus respuestas casi no cambian y la velocidad importa más que cada candidatura.",
            "**Elige deslizar para guardar** si te postulas a menos puestos y que encajan mejor, los formularios hacen preguntas distintas o quieres adaptar tu currículum a cada uno.",
          ],
        },
      ],
    },
    {
      id: "sorce",
      title: "Sorce: deslizas a la derecha y una IA se postula",
      blocks: [
        {
          type: "p",
          text: `Sorce es una app para iPhone de una empresa de Y Combinator. Su página en YC dice que, cuando deslizas a la derecha, su agente de IA se postula en tu nombre en la web de la empresa ([Y Combinator](${SORCE_YC})). La app se descarga gratis. El App Store muestra compras dentro de la app que incluyen un pase de una semana por $14.99, uno de un mes por $39.99 y paquetes de créditos ([App Store](${SORCE_APP})).`,
        },
        {
          type: "p",
          text: "Encaja con quien busca volumen y no tiene problema en que un software responda los formularios por él. Si usas Android o quieres trabajar desde un portátil, hoy no es una opción.",
        },
      ],
    },
    {
      id: "iris",
      title: "Iris: la misma idea en más dispositivos",
      blocks: [
        {
          type: "p",
          text: `Iris se presenta como “el Tinder de los empleos con una IA que se postula”. Al deslizar a la derecha, su IA rellena y envía la candidatura. Funciona en iPhone, Android y la web, empieza gratis sin tarjeta y anuncia un plan de prueba de $9.99 con 30 candidaturas cada 14 días ([Iris](${IRIS_SITE})). El App Store muestra también planes mensuales y trimestrales más caros, de hasta $59.99 al mes ([App Store](${IRIS_APP})).`,
        },
      ],
    },
    {
      id: "jobswipe",
      title: "JobSwipe: una lista corta gratis",
      blocks: [
        {
          type: "p",
          text: `JobSwipe es la más sencilla de las cuatro: deslizas a la derecha para añadir una oferta a tu lista corta y a la izquierda para descartarla. Cubre empleos a tiempo parcial, a tiempo completo, para estudiantes, para recién titulados, en remoto y de nivel inicial, y el App Store la muestra como gratis y sin compras dentro de la app ([App Store](${JOBSWIPE_APP})). No se postula por ti, así que sigues yendo a la página de cada oferta.`,
        },
      ],
    },
    {
      id: "otto-sensei",
      title: "Otto Sensei: desliza ofertas afines a tu currículum",
      blocks: [
        {
          type: "p",
          text: "Otto Sensei es nuestro, así que lee esta parte sabiéndolo. Otto lee cada día ofertas abiertas de las páginas de empleo de las empresas y de portales públicos, y las compara con tu currículum. En la página Empleos llegan como un mazo de tarjetas, una cada vez:",
        },
        {
          type: "ul",
          items: [
            "**Desliza a la derecha** para guardar una oferta. Cada tarjeta te pregunta también qué te gusta de ella: el puesto, la empresa, el lugar o las habilidades que compartes con la oferta.",
            "**Desliza a la izquierda** para pasar. Otto te pregunta por qué (el puesto, el nivel, el lugar, las habilidades u otra cosa). Tras tres descartes por el mismo nivel, lugar o tipo de puesto en 60 días, Otto deja esas ofertas fuera de tus resultados. Nunca deja fuera tu propio nivel ni el puesto que pediste.",
            "**Te postulas tú.** Otto nunca pulsa Enviar. Con Pro, la extensión de Chrome rellena la candidatura con tu currículum en el propio formulario de la oferta, y tú la revisas y la envías.",
          ],
        },
        {
          type: "p",
          text: `Funciona en el navegador, así que no hay nada que instalar para probarlo. Gratis muestra ${FREE_JOB_MATCHES} ofertas afines al día. Pro cuesta ${PRO} al mes y muestra todas, con filtros, adaptación del currículum a cada oferta y el rellenado de formularios de la extensión ([precios](${ROUTES.pricing})).`,
        },
        { type: "tool", tool: "jobMatch" },
      ],
    },
    {
      id: "tips",
      title: "Cómo sacar el máximo a cualquier app de empleo con swipe",
      blocks: [
        {
          type: "ol",
          items: [
            "**Pon al día tu currículum antes de empezar.** Todas estas apps buscan ofertas o se postulan a partir de él, así que un CV viejo da peores resultados y peores candidaturas.",
            "**Desliza en una sesión corta al día.** Diez swipes con atención valen más que cien rápidos, porque cada swipe a la derecha es una candidatura o una oferta a la que tendrás que dar seguimiento.",
            "**Cuando la app pregunte, descarta con un motivo.** Así aprende el mazo lo que no quieres.",
            "**Abre las ofertas guardadas el mismo día.** Las ofertas cierran sin avisar, y una oferta guardada que nunca abres es una a la que nunca te postulaste.",
            "**Apunta lo que enviaste.** Anota la empresa, el puesto, la fecha y la versión del CV, para que la llamada de un reclutador no te pille adivinando.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Existe un Tinder para buscar empleo?",
      answer:
        "Sí. Sorce, Iris, JobSwipe y Otto Sensei muestran una oferta cada vez y te dejan deslizar a la derecha o a la izquierda. Sorce e Iris se postulan por ti al deslizar a la derecha; JobSwipe y Otto Sensei guardan la oferta y te postulas tú.",
    },
    {
      question: "¿Qué app de empleo con swipe es gratis?",
      answer: `JobSwipe aparece como gratis y sin compras dentro de la app. Otto Sensei es gratis para ${FREE_JOB_MATCHES} ofertas afines al día. Sorce e Iris se descargan gratis, pero postularte a muchas ofertas requiere un pase o un plan de pago.`,
    },
    {
      question: "¿Es seguro dejar que una app se postule por mí?",
      answer:
        "Es un intercambio: ahorras tiempo, pero no ves las respuestas que se envían. Las preguntas de filtro sobre permiso de trabajo, experiencia o licencias pueden descartarte en segundos, así que revisa cómo las responde la app antes de dejar que se postule.",
    },
    {
      question: "¿Las apps de empleo con swipe funcionan en Android?",
      answer:
        "Iris aparece en iPhone, Android y la web. Otto Sensei funciona en cualquier navegador. Sorce y JobSwipe aparecen en el App Store de Apple.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: ["how-to-get-past-ats", "instant-rejection-knockout-questions", "why-am-i-not-getting-interviews"],
};

export default article;
