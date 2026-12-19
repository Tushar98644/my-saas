import type { Messages } from "..";
import type { Translation } from "../../types";

// One city's page, in Brazilian Portuguese.
export default {
  h1: "Vagas em {city}",
  h1For: "Vagas de {title} em {city}",
  allCities: "Todas as cidades",
  lede: "Vagas abertas em {city} e arredores.",
  ledeMostly: "Vagas abertas em {city} e arredores, principalmente em {kinds}.",
  companyWord: {
    one: "Empresa",
    other: "Empresas",
  },
  photo: "Foto: {by}, {licence}",
  near: "Cidades próximas",
  most: "Cidades com mais vagas",
  nearFor: "Cidades próximas com vagas de “{words}”",
  mostFor: "Cidades com mais vagas de “{words}”",
  at: "{jobs} em {companies}",
  companies: {
    one: "{count} empresa",
    other: "{count} empresas",
  },
  inCountries: {
    one: "{jobs} em {count} país",
    other: "{jobs} em {count} países",
  },
  showEvery: "Mostrar todas as empresas em {city}",
  openCompany: "Abrir a página da empresa",
  hiringIn: "Empresas contratando em {city}",
  who: "Quem contrata aqui",
  every: "Todas as empresas",
  count: {
    one: "<b>{count}</b> vaga",
    other: "<b>{count}</b> vagas",
  },
  countAt: {
    one: "<b>{count}</b> vaga na {company}",
    other: "<b>{count}</b> vagas na {company}",
  },
  findLabel: "Buscar vagas em {city}",
  noneWords: "Nenhuma vaga de “{words}” aqui hoje",
  noneWordsNote: "Veja tudo o que está aberto em {city}, ou a mesma busca em todos os lugares.",
  none: "Nenhuma vaga aberta aqui hoje",
  noneNote: "Chegam vagas novas todos os dias. Enquanto isso, há vagas nestas cidades.",
  seeAll: "Ver todas as vagas em {city}",
  everywhere: "Buscar em todos os lugares",
  filter: "Filtrar estas vagas por salário, nível e mais",
} satisfies Translation<Messages["boardCity"]>;
