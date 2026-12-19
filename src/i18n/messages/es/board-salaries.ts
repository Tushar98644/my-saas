import type { Messages } from "..";
import type { Translation } from "../../types";

// The Salaries page, in Spanish.
export default {
  h1: "Cuánto pagan los empleos",
  lede: "Sueldos de ofertas que los publican, leídos de las páginas de empleo de las empresas. Solo rangos publicados reales, nunca estimaciones.",
  job: "Puesto",
  jobHint: "Puesto, como enfermero o analista de datos",
  place: "Ciudad o país",
  see: "Ver sueldos",
  failed: "Los datos de sueldos no se cargaron. Intenta de nuevo en un minuto.",
  median: {
    all: "Sueldo mediano de los empleos",
    title: "Sueldo mediano de los empleos de {title}",
    place: "Sueldo mediano de los empleos en {place}",
    titlePlace: "Sueldo mediano de los empleos de {title} en {place}",
  },
  perYear: "Al año, {currency}",
  half: {
    one: "La mitad de estos empleos paga entre <b>{low}</b> y <b>{high}</b>. Según {count} oferta que publica el sueldo.",
    other:
      "La mitad de estos empleos paga entre <b>{low}</b> y <b>{high}</b>. Según {count} ofertas que publican el sueldo.",
  },
  chart: "Cuántos empleos pagan cada cantidad",
  bar: {
    one: "{low} a {high}: {count} empleo",
    other: "{low} a {high}: {count} empleos",
  },
  byLevel: "Por nivel",
  byLevelNote: "Mitad central y mediana",
  byRole: "Sueldo por puesto",
  filterRoles: "Filtrar puestos",
  role: "Puesto",
  posts: "Ofertas con sueldo",
  medianYear: "Mediana al año",
  seeJobs: "Ver empleos",
  noRole: "Ningún puesto de aquí coincide con «{words}».",
  byCountry: "Sueldo por país",
  byCountryNote: "En moneda local, con {currency} al lado",
  country: "País",
  localMedian: "Mediana local",
  inCurrency: "En {currency}",
  how: {
    title: "Cómo lo calculamos",
    text: "Cada número de aquí sale de ofertas abiertas que dicen cuánto pagan, leídas de páginas de empleo de empresas y bolsas de trabajo públicas. Tomamos el punto medio de cada rango publicado y convertimos a sueldo anual lo que se paga por hora, día o mes. Dejamos fuera los ingresos por objetivos y los valores muy extremos, y también cualquier mediana con menos de {least} ofertas.",
    left: {
      one: "Esta vez quedó fuera {count} oferta.",
      other: "Esta vez quedaron fuera {count} ofertas.",
    },
    rates: "Las cifras en {currency} usan tipos de cambio fijos de {month}.",
    ratesPlain: "Las cifras en {currency} usan tipos de cambio fijos.",
    end: "Los rangos publicados son lo que las empresas ofrecen, no lo que la gente termina ganando.",
  },
  posted: {
    failed: "Esos empleos no se cargaron. Intenta de nuevo en un minuto.",
    none: "{search}: no hay nada abierto en este momento. Prueba un puesto más común o un lugar más amplio.",
    title: "{search}: lo que dicen pagar las ofertas",
    noPay: "{search}: sin sueldo publicado",
    few: "Muy pocas ofertas publican el sueldo como para dar una cifra típica, así que aquí está cada rango tal como lo publicó la empresa.",
    silent: {
      one: "{count} empleo abierto, y no dice cuánto paga.",
      other: "{count} empleos abiertos, y ninguno dice cuánto paga.",
    },
    see: {
      one: "Ver el empleo",
      other: "Ver los {count} empleos",
    },
  },
} satisfies Translation<Messages["boardSalaries"]>;
