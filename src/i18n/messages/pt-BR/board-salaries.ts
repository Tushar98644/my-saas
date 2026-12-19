import type { Messages } from "..";
import type { Translation } from "../../types";

// The Salaries page, in Brazilian Portuguese.
export default {
  h1: "Quanto as vagas pagam",
  lede: "Salários de vagas que os informam, lidos das páginas de carreiras das empresas. Só faixas publicadas de verdade, nunca estimativas.",
  job: "Cargo",
  jobHint: "Cargo, como enfermeiro ou analista de dados",
  place: "Cidade ou país",
  see: "Ver salário",
  failed: "Os dados de salário não carregaram. Tente de novo em um minuto.",
  median: {
    all: "Salário mediano das vagas",
    title: "Salário mediano das vagas de {title}",
    place: "Salário mediano das vagas em {place}",
    titlePlace: "Salário mediano das vagas de {title} em {place}",
  },
  perYear: "Por ano, {currency}",
  half: {
    one: "Metade destas vagas paga entre <b>{low}</b> e <b>{high}</b>. Com base em {count} vaga que informa o salário.",
    other:
      "Metade destas vagas paga entre <b>{low}</b> e <b>{high}</b>. Com base em {count} vagas que informam o salário.",
  },
  chart: "Quantas vagas pagam cada valor",
  bar: {
    one: "{low} a {high}: {count} vaga",
    other: "{low} a {high}: {count} vagas",
  },
  byLevel: "Por nível",
  byLevelNote: "Metade central e mediana",
  byRole: "Salário por cargo",
  filterRoles: "Filtrar cargos",
  role: "Cargo",
  posts: "Vagas com salário",
  medianYear: "Mediana por ano",
  seeJobs: "Ver vagas",
  noRole: "Nenhum cargo daqui corresponde a “{words}”.",
  byCountry: "Salário por país",
  byCountryNote: "Em moeda local, com {currency} ao lado",
  country: "País",
  localMedian: "Mediana local",
  inCurrency: "Em {currency}",
  how: {
    title: "Como calculamos",
    text: "Cada número aqui vem de vagas abertas que dizem quanto pagam, lidas de páginas de carreiras de empresas e de sites públicos de vagas. Pegamos o meio de cada faixa publicada e convertemos em salário anual o que é pago por hora, dia ou mês. Ganhos na meta e valores muito fora da curva ficam de fora, assim como qualquer mediana com menos de {least} vagas.",
    left: {
      one: "Desta vez, {count} vaga ficou de fora.",
      other: "Desta vez, {count} vagas ficaram de fora.",
    },
    rates: "Os valores em {currency} usam taxas de câmbio fixas de {month}.",
    ratesPlain: "Os valores em {currency} usam taxas de câmbio fixas.",
    end: "As faixas publicadas são o que as empresas oferecem, não o que as pessoas acabam ganhando.",
  },
  posted: {
    failed: "Essas vagas não carregaram. Tente de novo em um minuto.",
    none: "{search}: nada aberto no momento. Tente um cargo mais comum ou um lugar maior.",
    title: "{search}: o que as vagas dizem pagar",
    noPay: "{search}: sem salário informado",
    few: "São poucas as vagas que informam o salário, e não dá para chegar a um valor típico. Por isso, aqui está cada faixa como a empresa publicou.",
    silent: {
      one: "{count} vaga aberta, e ela não diz quanto paga.",
      other: "{count} vagas abertas, e nenhuma diz quanto paga.",
    },
    see: {
      one: "Ver a vaga",
      other: "Ver todas as {count} vagas",
    },
  },
} satisfies Translation<Messages["boardSalaries"]>;
