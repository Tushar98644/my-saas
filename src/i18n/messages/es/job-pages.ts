import type { Messages } from "..";
import type { Translation } from "../../types";

// Las páginas públicas de empleos en startups (/startup-jobs) y de empresas (/companies), en español.
export default {
  crumb: "Empleos en startups",
  companiesCrumb: "Empresas",
  families: {
    engineering: "Ingeniería",
    data: "Datos e IA",
    design: "Diseño",
    product: "Producto",
    marketing: "Marketing",
    sales: "Ventas",
    support: "Atención al cliente",
    operations: "Operaciones",
    people: "Personas y reclutamiento",
    finance: "Finanzas",
    legal: "Legal",
  },
  meta: {
    hubTitle: "Empleos en startups: ofertas abiertas, revisadas cada día",
    hubDescription: {
      one: "{count} oferta abierta en una startup, desde su propia página de empleo y revisada cada día. Busca por puesto, ciudad, remoto y Y Combinator, y postúlate en la oferta original.",
      other:
        "{count} ofertas abiertas en startups, desde la página de empleo de cada startup y revisadas cada día. Busca por puesto, ciudad, remoto y Y Combinator, y postúlate en la oferta original.",
    },
    hubDescriptionNone:
      "Ofertas abiertas en startups, desde la página de empleo de cada startup y revisadas cada día. Busca por puesto, ciudad, remoto y Y Combinator, y postúlate en la oferta original.",
    facetDescription: {
      one: "{title}: {count} oferta abierta ahora, desde las páginas de empleo de las startups y revisada cada día. Mira qué startups contratan y postúlate en la oferta original.",
      other:
        "{title}: {count} ofertas abiertas ahora, desde las páginas de empleo de las startups y revisadas cada día. Mira qué startups contratan y postúlate en la oferta original.",
    },
    companiesTitle: "Empresas que contratan ahora y cómo contratan",
    companiesDescription: {
      one: "{count} empresa con ofertas abiertas en su propia página de empleo, primero las startups. Mira qué sistema de contratación usa cada una, dónde están sus ofertas y cómo postularte.",
      other:
        "{count} empresas con ofertas abiertas en sus propias páginas de empleo, primero las startups. Mira qué sistema de contratación usa cada una, dónde están sus ofertas y cómo postularte.",
    },
    companyTitle: {
      one: "{company} empleo: {count} oferta abierta ({month})",
      other: "{company} empleo: {count} ofertas abiertas ({month})",
    },
    companyTitleShort: {
      one: "{company} empleo: {count} oferta abierta",
      other: "{company} empleo: {count} ofertas abiertas",
    },
    companyTitleNone: "{company} empleo y ofertas abiertas",
    companyDescription: {
      one: "{count} oferta abierta en {company}, desde su propia página de empleo y revisada cada día. Dónde están las ofertas, qué sistema de contratación usa y cómo postularte.",
      other:
        "{count} ofertas abiertas en {company}, desde su propia página de empleo y revisadas cada día. Dónde están las ofertas, qué sistema de contratación usa y cómo postularte.",
    },
    companyDescriptionSystem: {
      one: "{count} oferta abierta en {company}, revisada cada día en su propia página de empleo. Postúlate en {system}: dónde está y cómo hacer que lean tu currículum.",
      other:
        "{count} ofertas abiertas en {company}, revisadas cada día en su propia página de empleo. Postúlate en {system}: dónde están y cómo hacer que lean tu currículum.",
    },
    companyDescriptionMixed: {
      one: "{count} oferta abierta en {company}, desde su página de empleo y bolsas de empleo públicas, revisada cada día. Dónde están las ofertas, qué sistema de contratación usa y cómo postularte.",
      other:
        "{count} ofertas abiertas en {company}, desde su página de empleo y bolsas de empleo públicas, revisadas cada día. Dónde están las ofertas, qué sistema de contratación usa y cómo postularte.",
    },
    companyDescriptionBoards: {
      one: "{count} oferta abierta en {company}, desde bolsas de empleo públicas y revisada cada día. Dónde están las ofertas y cómo postularte.",
      other:
        "{count} ofertas abiertas en {company}, desde bolsas de empleo públicas y revisadas cada día. Dónde están las ofertas y cómo postularte.",
    },
    directoryTitle: "Empresas que contratan, de la A a la Z: {letter}",
    directoryDescription: {
      one: "{count} empresa que empieza por {letter} tiene ofertas abiertas en su propia página de empleo. Dónde están las ofertas, qué sistema de contratación usa y cómo postularte.",
      other:
        "{count} empresas que empiezan por {letter} tienen ofertas abiertas en sus propias páginas de empleo. Dónde están las ofertas, qué sistema de contratación usa cada una y cómo postularte.",
    },
    systemCompaniesTitle: "Empresas que contratan con {system}",
    systemCompaniesDescription: {
      one: "{count} empresa recibe candidaturas a través de {system}, revisada cada día en su propia bolsa de empleo. Sus ofertas abiertas y cómo lee {system} tu currículum.",
      other:
        "{count} empresas reciben candidaturas a través de {system}, revisadas cada día en sus propias bolsas de empleo. Sus ofertas abiertas y cómo lee {system} tu currículum.",
    },
  },
  titles: {
    family: "Empleos de {family} en startups",
    city: "Empleos en startups en {city}",
    remote: "Empleos remotos en startups",
    yc: "Empleos en startups de Y Combinator",
  },
  hub: {
    eyebrow: "Empleos en startups",
    title: "Empleos en startups,",
    titleEm: "desde sus propias páginas de empleo",
    intro: {
      one: "{count} oferta abierta en una startup, leída cada día desde su propia página de empleo.",
      other:
        "{count} ofertas abiertas en startups, leídas cada día desde la página de empleo de cada startup.",
    },
    introNone:
      "Ofertas abiertas en startups, leídas cada día desde la página de empleo de cada startup.",
    introTail: "Cada oferta lleva a su publicación original, donde te postulas.",
    newest: "Ofertas más nuevas en startups",
    byRole: "Empleos en startups por puesto",
    byCity: "Empleos en startups por ciudad",
    more: "Remoto y Y Combinator",
    topCompanies: "Las startups que más contratan",
    allCompanies: "Ver todas las empresas que contratan",
  },
  facet: {
    intros: {
      family:
        "Puestos abiertos de {family} en startups, leídos cada día desde la página de empleo de cada startup.",
      city: "Ofertas abiertas en startups en {city}, leídas cada día desde la página de empleo de cada startup.",
      remote:
        "Empleos remotos en startups, leídos cada día desde la página de empleo de cada startup.",
      yc: "Ofertas abiertas en startups de Y Combinator, leídas cada día desde la página de empleo de cada startup.",
    },
    newest: "Ofertas más nuevas",
    roles: "Por puesto",
    cities: "Dónde están estas ofertas",
    companies: "Las startups que más contratan",
    others: "Más empleos en startups",
    few: "Ahora coinciden pocas ofertas. Llegan nuevas cada día.",
    seeAll: "Ver todos los empleos en startups",
  },
  familyWords: {
    engineering: "ingeniería",
    data: "datos e IA",
    design: "diseño",
    product: "producto",
    marketing: "marketing",
    sales: "ventas",
    support: "atención al cliente",
    operations: "operaciones",
    people: "personas y reclutamiento",
    finance: "finanzas",
    legal: "legal",
  },
  stats: {
    label: "De un vistazo",
    jobs: "Ofertas abiertas",
    companies: "Empresas que contratan",
    remote: "Remoto",
    yc: "En startups de YC",
    hybrid: "Híbrido",
    city: "Ciudad principal",
    none: "Ninguna",
    share: "{percent} %",
  },
  card: {
    remote: "Remoto",
    yc: "YC {batch}",
    posted: "Publicada el {date}",
    via: "vía {source}",
    newTab: "(abre la oferta original en una pestaña nueva)",
    count: {
      one: "{count} oferta abierta",
      other: "{count} ofertas abiertas",
    },
  },
  companies: {
    eyebrow: "Empresas que contratan",
    title: "Empresas que contratan ahora,",
    titleEm: "y cómo contratan",
    intro: {
      one: "{count} empresa tiene ofertas abiertas en su propia página de empleo, leídas cada día.",
      other:
        "{count} empresas tienen ofertas abiertas en sus propias páginas de empleo, leídas cada día.",
    },
    introNone: "Empresas con ofertas abiertas en sus propias páginas de empleo, leídas cada día.",
    introTail:
      "Cada página dice qué sistema de contratación usa la empresa, dónde están sus ofertas y cómo postularte.",
    startups: "Startups que contratan ahora",
    most: "Más ofertas abiertas",
    systems: "Por sistema de contratación",
    systemCount: {
      one: "{count} empresa",
      other: "{count} empresas",
    },
    columns: {
      company: "Empresa",
      jobs: "Ofertas abiertas",
      city: "Ciudad principal",
      system: "Sistema de contratación",
    },
  },
  company: {
    eyebrow: "Empresa",
    eyebrowStartup: "Startup",
    eyebrowYc: "Y Combinator {batch}",
    title: "Empleos en {company}",
    intro: {
      one: "{count} oferta abierta en {company}, leída cada día desde su propia página de empleo.",
      other:
        "{count} ofertas abiertas en {company}, leídas cada día desde su propia página de empleo.",
    },
    introMixed: {
      one: "{count} oferta abierta en {company}, leída cada día desde su página de empleo y bolsas de empleo públicas.",
      other:
        "{count} ofertas abiertas en {company}, leídas cada día desde su página de empleo y bolsas de empleo públicas.",
    },
    introBoards: {
      one: "{count} oferta abierta en {company}, leída cada día desde bolsas de empleo públicas.",
      other:
        "{count} ofertas abiertas en {company}, leídas cada día desde bolsas de empleo públicas.",
    },
    updated: "Actualizado el {date}",
    applyTitle: "Cómo postularte a los empleos de {company}",
    applySystem:
      "{company} recibe las postulaciones a través de {system}, su sistema de contratación.",
    applyFeed:
      "Las ofertas de {company} que ves aquí vienen de {system}, un portal de empleo remoto.",
    applyRemote:
      "El {remote} % de sus ofertas abiertas son remotas y el {hybrid} % híbridas; el resto son presenciales.",
    applyOnSite: "Sus ofertas abiertas son presenciales; ninguna dice remoto ni híbrido.",
    applyCity: "La mayoría están en {city}.",
    applySteps:
      "Abre una oferta abajo para leerla completa y postularte en la propia página de {company}. Antes de enviar tu currículum, <link>compáralo con la oferta</link> para que las habilidades que pide se encuentren fácilmente.",
    systemGuide: "Cómo lee {system} tu currículum",
    careers: "Todas las ofertas en la página de empleo de {company}",
    jobs: "Ofertas abiertas en {company}",
    roles: "Por puesto",
    cities: "Dónde están las ofertas",
    moreJobs: {
      one: "Las {shown} más nuevas de {count} oferta abierta. Míralas todas en su página de empleo.",
      other:
        "Las {shown} más nuevas de {count} ofertas abiertas. Míralas todas en su página de empleo.",
    },
    none: "No hay ofertas abiertas ahora. Llegan nuevas cada día.",
    // The company page's "tailor" actions (src/lean/client/a.ts tailorButtons); the note shows only while Free
    // includes tailored versions (src/config/plans.ts).
    tailorCta: "Adapta tu currículum a un empleo de {company}",
    tailorFree: "La primera adaptación es gratis.",
    tailorJob: "Adaptar mi currículum",
  },
  directory: {
    crumb: "De la A a la Z",
    title: "Empresas que empiezan por {letter}",
    digits: "0–9",
    intro: {
      one: "{count} empresa que empieza por {letter} tiene ofertas abiertas, revisadas cada día en su propia página de empleo.",
      other:
        "{count} empresas que empiezan por {letter} tienen ofertas abiertas, revisadas cada día en sus propias páginas de empleo.",
    },
    none: "Ninguna empresa que empiece por {letter} tiene ofertas abiertas ahora. Cada día llegan nuevas.",
    letters: "Empresas por letra",
    all: "Todas las empresas, de la A a la Z",
    companyLetter: "Todas las empresas que empiezan por {letter}",
    related: "Otras empresas que contratan",
    systemTitle: "Empresas que contratan con {system}",
    systemIntro: {
      one: "{count} empresa recibe candidaturas a través de {system}, revisadas cada día en su propia bolsa de empleo.",
      other:
        "{count} empresas reciben candidaturas a través de {system}, revisadas cada día en sus propias bolsas de empleo.",
    },
    systemShown:
      "Las {shown} con más ofertas abiertas. Todas las empresas están en la lista de la A a la Z.",
    systemNone:
      "Ninguna empresa que contrate con {system} tiene ofertas abiertas ahora. Cada día llegan nuevas.",
    jobs: {
      one: "{count} oferta",
      other: "{count} ofertas",
    },
  },
  related: {
    title: "Sigue buscando",
    startupJobs: {
      title: "Empleos en startups",
      text: "Las ofertas más nuevas en startups, por puesto, ciudad, remoto y Y Combinator.",
    },
    companies: {
      title: "Empresas que contratan ahora",
      text: "Todas las empresas con ofertas abiertas, el sistema de contratación que usan y dónde están sus ofertas.",
    },
    ats: {
      title: "Guías de ATS",
      text: "Cómo leen tu currículum Greenhouse, Lever, Ashby, Workday y otros sistemas de contratación.",
    },
    jobMatch: {
      title: "Comprobación de compatibilidad",
      text: "Compara tu currículum con una oferta antes de postularte. Gratis, sin tarjeta.",
    },
  },
  about: {
    title: "De dónde vienen estas ofertas",
    text: "Otto lee cada día la página de empleo de cada empresa, en sistemas como Greenhouse, Lever y Ashby, y muestra las ofertas que encuentra. Se dejan fuera las ofertas publicadas hace más de 90 días y las postulaciones generales, y una oferta publicada en varias ciudades aparece una sola vez.",
  },
  unavailable: "La lista de ofertas no está disponible ahora. Inténtalo de nuevo en unos minutos.",
} satisfies Translation<Messages["jobPages"]>;
