import type { Messages } from "..";
import type { Translation } from "../../types";

// The comparison pages around each product's facts, in Spanish.
export default {
  title: "{brand} vs {name}",
  meta: {
    index: {
      title: "{brand} frente a {count} herramientas de currículum y empleo",
      description:
        "Comparaciones justas y con fuentes de {brand} con {count} herramientas de CV y empleo, como Jobscan, Teal, Simplify y Huntr: puntos fuertes y planes.",
    },
    page: {
      title: "Alternativa a {name}: compara {compare}",
      description:
        "{compare}: qué hace bien cada uno, qué incluyen los planes gratis y de pago, y en qué se diferencian. Según las páginas de cada producto.",
    },
  },
  crumb: "Comparativas",
  index: {
    eyebrow: "Comparativas",
    title: "Cómo se compara {brand}",
    intro:
      "{short} no se queda en el currículum: sigue con los empleos y las ofertas. Así se compara, herramienta por herramienta.",
    facts:
      "Los datos de cada producto vienen de su propio sitio web, tal como estaban en <link>{month}</link>, y cada página enlaza a todas sus fuentes.",
    listTitle: "{brand} frente a los demás",
    cta: "Prueba {brand} con tu currículum",
  },
  pipeline: {
    title: "Más que un revisor de currículum",
    intro:
      "{brand} es toda tu búsqueda de empleo en una sola cuenta: un currículum que el software de selección puede leer, empleos que encajan con él cada día y una extensión de Chrome que muestra tu compatibilidad en cualquier oferta.",
    steps: {
      check: {
        title: "Revisa tu currículum",
        text: "Mira lo que lee el software de selección, corrige líneas débiles con Otto y descarga un PDF limpio.",
      },
      jobs: {
        title: "Encuentra empleos a tu medida",
        text: "Vacantes abiertas de los propios sitios de las empresas, leídas cada día y ordenadas según tu currículum.",
      },
      extension: {
        title: "Compatibilidad en cualquier oferta",
        text: "La extensión de Chrome muestra tu compatibilidad con una oferta mientras la lees y rellena la solicitud.",
      },
    },
  },
  page: {
    eyebrow: "Alternativa a {name}",
    intro:
      "{brand} es toda tu búsqueda de empleo en una sola cuenta: un currículum que el software de selección puede leer, empleos que encajan con él cada día y una extensión de Chrome que muestra tu compatibilidad en cualquier oferta.",
    tryTitle: "Pruébalo con tu currículum",
    matchCheck: "Haz gratis la verificación de compatibilidad",
    noSignIn: "Gratis, sin iniciar sesión.",
    // First screen, for a product with a plain monthly price (src/lib/seo-pages/compare.ts monthly).
    priceLine:
      "La verificación de compatibilidad de {short} es gratis y sin cuenta. {plan} cuesta {price} al mes (consultado el {date}).",
    reasonsTitle: "Por qué elegir {brand}",
    sideBySide: "{short} y {name}, cara a cara",
    tableCaption: "{brand} y {name}, cara a cara",
    fromSite:
      "Todo lo que se dice aquí sobre {name} viene de su propio sitio web, <link>{checked}</link>.",
    byCountry:
      "{name} muestra a cada país sus propios precios; los que aparecen aquí son los que mostraba en India.",
    pricesChange: "Los precios y los planes cambian, así que revisa las <link>fuentes</link>.",
    checkedOn: "consultado el {date}",
    asListed: "según figuraba en {month}",
    pickTitle: "Mira qué opina {short} de tu currículum",
    pickText: "Revisarlo y compararlo con un empleo es gratis, sin tarjeta.",
    sources: "Fuentes",
    pricing: "Precios de {brand}",
    pricesNote: "Precios en dólares estadounidenses. Pueden aplicar impuestos.",
    trademark:
      "{name} es una marca de su titular, nombrada aquí solo para identificar su producto. Esta página no está hecha con {name} ni cuenta con su respaldo. ¿Viste algo desactualizado? Escribe a <link>{email}</link> y lo revisaremos.",
    moreTitle: "Más comparativas",
  },
} satisfies Translation<Messages["compare"]>;
