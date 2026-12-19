import type { Messages } from "..";
import type { Translation } from "../../types";

// The Companies page and its filters, in Brazilian Portuguese.
export default {
  h1: "Empresas contratando agora",
  lede: "Todas as empresas aqui têm vagas abertas hoje, lidas da página de carreiras delas. Abra uma para ver todas as vagas, onde contrata e com que rapidez.",
  find: "Encontrar uma empresa pelo nome",
  label: "Empresas",
  sort: {
    jobs: "Mais vagas abertas",
    new: "Mais vagas novas esta semana",
    pay: "Maior salário típico",
    name: "De A a Z",
  },
  startup: "Startup",
  countries: {
    one: "{count} país",
    other: "{count} países",
  },
  none: "0",
  unitNew: "novas",
  unitRemote: "remoto",
  head: {
    company: "Empresa",
    mostly: "Contrata mais para",
    matching: "Vagas encontradas",
    open: "Vagas abertas",
    pay: "Salário típico",
  },
  count: {
    one: "<b>{count}</b> empresa",
    other: "<b>{count}</b> empresas",
  },
  failed: "As empresas não carregaram. Recarregue a página para tentar de novo.",
  noName: "Nenhuma empresa com esse nome hoje.",
  noFilters: "Nenhuma empresa atende a todos estes filtros hoje.",
  every: "Mostrar todas as empresas",
  showing: "Mostrando {shown} de {total}",
  more: "Mostrar mais empresas",
  show: {
    one: "Mostrar {count} empresa",
    other: "Mostrar {count} empresas",
  },
  showAny: "Mostrar empresas",
  hiringFor: "Contrata para",
  week: "Vagas novas esta semana",
  visa: "Patrocina vistos",
  size: {
    "1-10": "1 a 10",
    "11-50": "11 a 50",
    "51-200": "51 a 200",
    "201": "Mais de 200",
  },
  sizeJobs: "{size} vagas abertas",
} satisfies Translation<Messages["boardCompanies"]>;
