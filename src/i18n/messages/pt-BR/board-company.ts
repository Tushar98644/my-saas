import type { Messages } from "..";
import type { Translation } from "../../types";

// One company's page, and the facts about a company shown beside its jobs, in Brazilian Portuguese.
export default {
  allCompanies: "Todas as empresas",
  breadcrumb: "Caminho da página",
  thisCompany: "esta empresa",
  showOnly: "Mostrar só {name}",
  openJobs: {
    one: "Vaga aberta",
    other: "Vagas abertas",
  },
  newMonth: "Novas em 30 dias",
  usualPay: "Salário típico",
  speed: {
    title: "Com que rapidez contratam",
    none: "Nenhuma vaga nova nos últimos 30 dias.",
    one: "1 vaga nova, publicada esta semana.",
    month: {
      one: "<b>{count}</b> vaga nova nos últimos 30 dias.",
      other: "<b>{count}</b> vagas novas nos últimos 30 dias.",
    },
    week: {
      one: "<b>{count}</b> vaga nova nos últimos 30 dias, <b>{week}</b> delas esta semana.",
      other: "<b>{count}</b> vagas novas nos últimos 30 dias, <b>{week}</b> delas esta semana.",
    },
    start: "Há 30 dias",
    today: "Hoje",
  },
  workplaces: "Remoto ou presencial",
  pay: {
    title: "Quanto pagam",
    few: "São poucas as vagas daqui que informam o salário, e não dá para chegar a um número justo.",
    middle: "por ano, a mediana das vagas deles",
    half: "Metade paga entre <b>{low}</b> e <b>{high}</b>.",
    from: {
      one: "Com base em {count} vaga que informa o salário em {currency}.",
      other: "Com base nas {count} vagas que informam o salário em {currency}.",
    },
    fromAll: {
      one: "Com base em {count} vaga, em {currency}.",
      other: "Com base em todas as {count} vagas, em {currency}.",
    },
  },
  website: "Site",
  founders: {
    title: "Fundadores",
    know: {
      one: "Sabemos de {count} pessoa que fundou a {company}. Pode haver mais.",
      other: "Sabemos de {count} pessoas que fundaram a {company}. Pode haver mais.",
    },
    see: {
      one: "Ver quem fundou",
      other: "Ver quem fundou",
    },
    pro: "Os dados dos fundadores fazem parte do Pro.",
    loading: "Carregando…",
    on: "{name} no {site}",
    profile: "Perfil",
  },
  hires: {
    city: "Contrata em {place}.",
    country: "País onde contrata: {place}.",
    countries: {
      one: "Contrata em {count} país: {place}.",
      other: "Contrata em {count} países, principalmente: {place}.",
    },
    two: "Contrata em {first} e {second}.",
    more: "Contrata em {first}, {second} e outras cidades.",
    remote: "Todas as vagas são remotas.",
    onsite: "Todas as vagas são presenciais.",
  },
  similar: "Empresas com vagas parecidas",
  hireFor: "Para que contratam",
  hireWhere: "Onde contratam",
  levels: "Níveis",
  gone: {
    title: "Nenhuma vaga aberta aqui no momento",
    text: "Esta empresa não tem vagas abertas no Otto hoje, ou o endereço mudou. Outras contratam para o mesmo tipo de trabalho.",
    companies: "Ver quem está contratando",
  },
  browse: "Ver todas as vagas",
  ofAll: {
    one: "<b>{shown}</b> de {count} vaga",
    other: "<b>{shown}</b> de {count} vagas",
  },
  findLabel: "Buscar vagas na {company}",
  find: "Buscar nestas vagas",
  failed: "As vagas não carregaram. Recarregue a página para tentar de novo.",
  none: {
    words: "Nenhuma vaga na {company} corresponde a “{words}”.",
    both: "Nenhuma vaga na {company} corresponde a “{words}” com estes filtros.",
    filters: "Nenhuma vaga na {company} corresponde a estes filtros.",
    all: {
      one: "Mostrar {count} vaga",
      other: "Mostrar todas as {count} vagas",
    },
  },
} satisfies Translation<Messages["boardCompany"]>;
