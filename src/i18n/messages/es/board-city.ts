import type { Messages } from "..";
import type { Translation } from "../../types";

// One city's page, in Spanish.
export default {
  h1: "Empleos en {city}",
  h1For: "Empleos de {title} en {city}",
  allCities: "Todas las ciudades",
  lede: "Empleos abiertos en {city} y alrededores.",
  ledeMostly: "Empleos abiertos en {city} y alrededores, sobre todo en {kinds}.",
  companyWord: {
    one: "Empresa",
    other: "Empresas",
  },
  photo: "Foto: {by}, {licence}",
  near: "Ciudades cercanas",
  most: "Ciudades con más empleos",
  nearFor: "Ciudades cercanas con empleos de «{words}»",
  mostFor: "Ciudades con más empleos de «{words}»",
  at: "{jobs} en {companies}",
  companies: {
    one: "{count} empresa",
    other: "{count} empresas",
  },
  inCountries: {
    one: "{jobs} en {count} país",
    other: "{jobs} en {count} países",
  },
  showEvery: "Mostrar todas las empresas en {city}",
  openCompany: "Abrir la página de la empresa",
  hiringIn: "Empresas que contratan en {city}",
  who: "Quién contrata aquí",
  every: "Todas las empresas",
  count: {
    one: "<b>{count}</b> empleo",
    other: "<b>{count}</b> empleos",
  },
  countAt: {
    one: "<b>{count}</b> empleo en {company}",
    other: "<b>{count}</b> empleos en {company}",
  },
  findLabel: "Buscar empleos en {city}",
  noneWords: "Hoy no hay empleos de «{words}» aquí",
  noneWordsNote: "Mira todo lo que hay abierto en {city}, o la misma búsqueda en todas partes.",
  none: "Hoy no hay empleos abiertos aquí",
  noneNote: "Llegan empleos nuevos todos los días. Mientras tanto, hay empleos en estas ciudades.",
  seeAll: "Ver todos los empleos en {city}",
  everywhere: "Buscar en todas partes",
  filter: "Filtrar estos empleos por sueldo, nivel y más",
} satisfies Translation<Messages["boardCity"]>;
