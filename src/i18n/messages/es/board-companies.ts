import type { Messages } from "..";
import type { Translation } from "../../types";

// The Companies page and its filters, in Spanish.
export default {
  h1: "Empresas que contratan ahora",
  lede: "Todas las empresas de aquí tienen empleos abiertos hoy, leídos de su propia página de empleo. Abre una para ver todos sus empleos, dónde contrata y qué tan rápido.",
  find: "Buscar una empresa por nombre",
  label: "Empresas",
  sort: {
    jobs: "Más empleos abiertos",
    new: "Más empleos nuevos esta semana",
    pay: "Mejor sueldo habitual",
    name: "De la A a la Z",
  },
  startup: "Startup",
  countries: {
    one: "{count} país",
    other: "{count} países",
  },
  none: "0",
  unitNew: "nuevos",
  unitRemote: "remoto",
  head: {
    company: "Empresa",
    mostly: "Contrata sobre todo para",
    matching: "Empleos que coinciden",
    open: "Empleos abiertos",
    pay: "Sueldo habitual",
  },
  count: {
    one: "<b>{count}</b> empresa",
    other: "<b>{count}</b> empresas",
  },
  failed: "Las empresas no se cargaron. Recarga la página para intentar de nuevo.",
  noName: "Hoy no hay ninguna empresa con ese nombre.",
  noFilters: "Hoy ninguna empresa cumple con todos estos filtros.",
  every: "Mostrar todas las empresas",
  showing: "Mostrando {shown} de {total}",
  more: "Mostrar más empresas",
  show: {
    one: "Mostrar {count} empresa",
    other: "Mostrar {count} empresas",
  },
  showAny: "Mostrar empresas",
  hiringFor: "Contrata para",
  week: "Empleos nuevos esta semana",
  visa: "Patrocina visas",
  size: {
    "1-10": "1 a 10",
    "11-50": "11 a 50",
    "51-200": "51 a 200",
    "201": "Más de 200",
  },
  sizeJobs: "{size} empleos abiertos",
} satisfies Translation<Messages["boardCompanies"]>;
