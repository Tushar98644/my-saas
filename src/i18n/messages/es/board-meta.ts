import type { Messages } from "..";
import type { Translation } from "../../types";

// What search engines show for the board's pages, in Spanish.
export default {
  jobs: {
    title: "Encuentra empleos que encajan con tu currículum",
    description:
      "Busca empleos abiertos por puesto, lugar y sueldo, y mira cuáles encajan con tu currículum. Otto lo adapta y llena la postulación. Gratis para empezar.",
  },
  companies: {
    title: "Empresas que contratan ahora y cuánto pagan",
    description:
      "Mira qué empresas están contratando, para qué tipo de trabajo, dónde y cuánto pagan. Abre una empresa para ver todos sus empleos.",
  },
  company: {
    title: "Empleos de la empresa",
  },
  map: {
    title: "Mapa de empleos: empleos abiertos por ciudad",
    description:
      "Gira el globo y mira cuántos empleos hay abiertos en cada ciudad, quién contrata allí y cuánto suele pagar. Filtra por puesto, nivel o remoto.",
  },
  city: {
    title: "Empleos en {city}: quién contrata ahora",
    description:
      "Empleos abiertos en {city}: las empresas que contratan, cuánto pagan y las ofertas más nuevas primero. Filtra por área, nivel o remoto.",
  },
  salaries: {
    title: "Sueldos: cuánto pagan los empleos abiertos hoy",
    description:
      "Mira cuánto paga un empleo por puesto y lugar, según el sueldo que las empresas publican en sus ofertas abiertas. Con la mediana y cada nivel.",
  },
  pricing: {
    title: "Precios: gratis para buscar, Pro para postularte",
    description:
      "Lee todos los empleos gratis. Pro abre los enlaces para postularte, adapta tu currículum y llena los formularios. Paga por dos semanas, un mes o tres.",
  },
  extension: {
    title: "Extensión de Chrome que llena postulaciones",
    description:
      "Otto para Chrome llena los formularios de postulación con tu currículum, en el sitio de la empresa. Tú revisas cada respuesta y la envías.",
  },
} satisfies Translation<Messages["boardMeta"]>;
