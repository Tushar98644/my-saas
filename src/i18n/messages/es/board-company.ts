import type { Messages } from "..";
import type { Translation } from "../../types";

// One company's page, and the facts about a company shown beside its jobs, in Spanish.
export default {
  allCompanies: "Todas las empresas",
  breadcrumb: "Ruta de navegación",
  thisCompany: "esta empresa",
  showOnly: "Mostrar solo {name}",
  openJobs: {
    one: "Empleo abierto",
    other: "Empleos abiertos",
  },
  newMonth: "Nuevos en 30 días",
  usualPay: "Sueldo habitual",
  speed: {
    title: "Qué tan rápido contratan",
    none: "Ningún empleo nuevo en los últimos 30 días.",
    one: "1 empleo nuevo, publicado esta semana.",
    month: {
      one: "<b>{count}</b> empleo nuevo en los últimos 30 días.",
      other: "<b>{count}</b> empleos nuevos en los últimos 30 días.",
    },
    week: {
      one: "<b>{count}</b> empleo nuevo en los últimos 30 días, <b>{week}</b> de ellos esta semana.",
      other:
        "<b>{count}</b> empleos nuevos en los últimos 30 días, <b>{week}</b> de ellos esta semana.",
    },
    start: "Hace 30 días",
    today: "Hoy",
  },
  workplaces: "Remoto o presencial",
  pay: {
    title: "Cuánto pagan",
    few: "Muy pocos de estos empleos publican el sueldo como para dar una cifra confiable.",
    middle: "al año, la mediana de sus ofertas",
    half: "La mitad paga entre <b>{low}</b> y <b>{high}</b>.",
    from: {
      one: "Según {count} empleo que publica el sueldo en {currency}.",
      other: "Según los {count} empleos que publican el sueldo en {currency}.",
    },
    fromAll: {
      one: "Según {count} empleo, en {currency}.",
      other: "Según sus {count} empleos, en {currency}.",
    },
  },
  website: "Sitio web",
  founders: {
    title: "Fundadores",
    know: {
      one: "Sabemos de {count} persona que fundó {company}. Puede haber más.",
      other: "Sabemos de {count} personas que fundaron {company}. Puede haber más.",
    },
    see: {
      one: "Ver quién la fundó",
      other: "Ver quiénes la fundaron",
    },
    pro: "Los datos de los fundadores son parte de Pro.",
    loading: "Cargando…",
    on: "{name} en {site}",
    profile: "Perfil",
  },
  hires: {
    city: "Contrata en {place}.",
    country: "Contrata en {place}.",
    countries: {
      one: "Contrata en {count} país: {place}.",
      other: "Contrata en {count} países, sobre todo en {place}.",
    },
    two: "Contrata en {first} y {second}.",
    more: "Contrata en {first}, {second} y otras ciudades.",
    remote: "Todos los empleos son remotos.",
    onsite: "Todos los empleos son presenciales.",
  },
  similar: "Empresas con empleos parecidos",
  hireFor: "Para qué contratan",
  hireWhere: "Dónde contratan",
  levels: "Niveles",
  gone: {
    title: "No hay empleos abiertos aquí en este momento",
    text: "Esta empresa no tiene empleos abiertos en Otto hoy, o su dirección cambió. Otras contratan para el mismo tipo de trabajo.",
    companies: "Ver quién contrata",
  },
  browse: "Ver todos los empleos",
  ofAll: {
    one: "<b>{shown}</b> de {count} empleo",
    other: "<b>{shown}</b> de {count} empleos",
  },
  findLabel: "Buscar empleos en {company}",
  find: "Buscar en estos empleos",
  failed: "Los empleos no se cargaron. Recarga la página para intentar de nuevo.",
  none: {
    words: "Ningún empleo en {company} coincide con «{words}».",
    both: "Ningún empleo en {company} coincide con «{words}» con estos filtros.",
    filters: "Ningún empleo en {company} coincide con estos filtros.",
    all: {
      one: "Mostrar {count} empleo",
      other: "Mostrar los {count} empleos",
    },
  },
} satisfies Translation<Messages["boardCompany"]>;
