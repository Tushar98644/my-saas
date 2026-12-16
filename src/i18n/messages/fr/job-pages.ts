import type { Messages } from "..";
import type { Translation } from "../../types";

// Les pages publiques des offres en startup (/startup-jobs) et des entreprises (/companies), en français.
export default {
  crumb: "Offres en startup",
  companiesCrumb: "Entreprises",
  families: {
    engineering: "Ingénierie",
    data: "Data et IA",
    design: "Design",
    product: "Produit",
    marketing: "Marketing",
    sales: "Vente",
    support: "Support client",
    operations: "Opérations",
    people: "RH et recrutement",
    finance: "Finance",
    legal: "Juridique",
  },
  meta: {
    hubTitle: "Offres d'emploi en startup : postes ouverts, vérifiés chaque jour",
    hubDescription: {
      one: "{count} offre ouverte dans une startup, tirée de sa propre page carrières et vérifiée chaque jour. Parcours par métier, ville, télétravail et Y Combinator, puis postule sur l'annonce d'origine.",
      other:
        "{count} offres ouvertes en startup, tirées de la page carrières de chaque startup et vérifiées chaque jour. Parcours par métier, ville, télétravail et Y Combinator, puis postule sur l'annonce d'origine.",
    },
    hubDescriptionNone:
      "Offres ouvertes en startup, tirées de la page carrières de chaque startup et vérifiées chaque jour. Parcours par métier, ville, télétravail et Y Combinator, puis postule sur l'annonce d'origine.",
    facetDescription: {
      one: "{title} : {count} offre ouverte en ce moment, tirée des pages carrières des startups et vérifiée chaque jour. Vois quelles startups recrutent et postule sur l'annonce d'origine.",
      other:
        "{title} : {count} offres ouvertes en ce moment, tirées des pages carrières des startups et vérifiées chaque jour. Vois quelles startups recrutent et postule sur l'annonce d'origine.",
    },
    companiesTitle: "Les entreprises qui recrutent et leur façon de recruter",
    companiesDescription: {
      one: "{count} entreprise avec des offres ouvertes sur sa propre page carrières, les startups d'abord. Vois quel logiciel de recrutement chacune utilise, où sont ses offres et comment postuler.",
      other:
        "{count} entreprises avec des offres ouvertes sur leur propre page carrières, les startups d'abord. Vois quel logiciel de recrutement chacune utilise, où sont ses offres et comment postuler.",
    },
    companyTitle: {
      one: "{company} recrutement : {count} offre ouverte ({month})",
      other: "{company} recrutement : {count} offres ouvertes ({month})",
    },
    companyTitleShort: {
      one: "{company} recrutement : {count} offre ouverte",
      other: "{company} recrutement : {count} offres ouvertes",
    },
    companyTitleNone: "{company} recrutement et offres d'emploi",
    companyDescription: {
      one: "{count} offre ouverte chez {company}, tirée de sa propre page carrières et vérifiée chaque jour. Où sont les offres, quel logiciel de recrutement elle utilise et comment postuler.",
      other:
        "{count} offres ouvertes chez {company}, tirées de sa propre page carrières et vérifiées chaque jour. Où sont les offres, quel logiciel de recrutement elle utilise et comment postuler.",
    },
    companyDescriptionSystem: {
      one: "{count} offre ouverte chez {company}, vérifiée chaque jour sur sa propre page carrières. Postule sur {system} : où elle se trouve et comment faire lire ton CV.",
      other:
        "{count} offres ouvertes chez {company}, vérifiées chaque jour sur sa propre page carrières. Postule sur {system} : où elles se trouvent et comment faire lire ton CV.",
    },
    companyDescriptionMixed: {
      one: "{count} offre ouverte chez {company}, tirée de sa page carrières et de sites d'emploi publics, vérifiée chaque jour. Où sont les offres, quel logiciel de recrutement elle utilise et comment postuler.",
      other:
        "{count} offres ouvertes chez {company}, tirées de sa page carrières et de sites d'emploi publics, vérifiées chaque jour. Où sont les offres, quel logiciel de recrutement elle utilise et comment postuler.",
    },
    companyDescriptionBoards: {
      one: "{count} offre ouverte chez {company}, tirée de sites d'emploi publics et vérifiée chaque jour. Où sont les offres et comment postuler.",
      other:
        "{count} offres ouvertes chez {company}, tirées de sites d'emploi publics et vérifiées chaque jour. Où sont les offres et comment postuler.",
    },
    directoryTitle: "Entreprises qui recrutent, de A à Z : {letter}",
    directoryDescription: {
      one: "{count} entreprise commençant par {letter} a des offres ouvertes sur sa propre page carrières. Où sont les offres, quel logiciel de recrutement elle utilise et comment postuler.",
      other:
        "{count} entreprises commençant par {letter} ont des offres ouvertes sur leurs propres pages carrières. Où sont les offres, quel logiciel de recrutement chacune utilise et comment postuler.",
    },
    systemCompaniesTitle: "Entreprises qui recrutent avec {system}",
    systemCompaniesDescription: {
      one: "{count} entreprise reçoit les candidatures via {system}, vérifiée chaque jour sur son propre site d'offres. Ses offres ouvertes et comment {system} lit ton CV.",
      other:
        "{count} entreprises reçoivent les candidatures via {system}, vérifiées chaque jour sur leurs propres sites d'offres. Leurs offres ouvertes et comment {system} lit ton CV.",
    },
  },
  titles: {
    family: "Offres {family} en startup",
    city: "Offres en startup à {city}",
    remote: "Offres en startup en télétravail",
    yc: "Offres dans les startups Y Combinator",
  },
  hub: {
    eyebrow: "Offres en startup",
    title: "Les offres des startups,",
    titleEm: "depuis leurs propres pages carrières",
    intro: {
      one: "{count} offre ouverte dans une startup, lue chaque jour sur sa propre page carrières.",
      other:
        "{count} offres ouvertes en startup, lues chaque jour sur la page carrières de chaque startup.",
    },
    introNone:
      "Offres ouvertes en startup, lues chaque jour sur la page carrières de chaque startup.",
    introTail: "Chaque offre mène à l'annonce d'origine, où tu postules.",
    newest: "Les offres en startup les plus récentes",
    byRole: "Offres en startup par métier",
    byCity: "Offres en startup par ville",
    more: "Télétravail et Y Combinator",
    topCompanies: "Les startups qui recrutent le plus",
    allCompanies: "Voir toutes les entreprises qui recrutent",
  },
  facet: {
    intros: {
      family:
        "Postes ouverts en {family} dans des startups, lus chaque jour sur la page carrières de chaque startup.",
      city: "Offres ouvertes en startup à {city}, lues chaque jour sur la page carrières de chaque startup.",
      remote:
        "Offres en télétravail dans des startups, lues chaque jour sur la page carrières de chaque startup.",
      yc: "Offres ouvertes dans les startups Y Combinator, lues chaque jour sur la page carrières de chaque startup.",
    },
    newest: "Les offres les plus récentes",
    roles: "Par métier",
    cities: "Où sont ces offres",
    companies: "Les startups qui recrutent le plus",
    others: "Plus d'offres en startup",
    few: "Peu d'offres correspondent en ce moment. De nouvelles arrivent chaque jour.",
    seeAll: "Voir toutes les offres en startup",
  },
  familyWords: {
    engineering: "ingénierie",
    data: "data et IA",
    design: "design",
    product: "produit",
    marketing: "marketing",
    sales: "vente",
    support: "support client",
    operations: "opérations",
    people: "RH et recrutement",
    finance: "finance",
    legal: "juridique",
  },
  stats: {
    label: "En bref",
    jobs: "Offres ouvertes",
    companies: "Entreprises qui recrutent",
    remote: "Télétravail",
    yc: "Dans des startups YC",
    hybrid: "Hybride",
    city: "Ville principale",
    none: "Aucune",
    share: "{percent} %",
  },
  card: {
    remote: "Télétravail",
    yc: "YC {batch}",
    posted: "Publiée le {date}",
    via: "via {source}",
    newTab: "(ouvre l'annonce d'origine dans un nouvel onglet)",
    count: {
      one: "{count} offre ouverte",
      other: "{count} offres ouvertes",
    },
  },
  companies: {
    eyebrow: "Entreprises qui recrutent",
    title: "Les entreprises qui recrutent,",
    titleEm: "et leur façon de recruter",
    intro: {
      one: "{count} entreprise a des offres ouvertes sur sa propre page carrières, lues chaque jour.",
      other:
        "{count} entreprises ont des offres ouvertes sur leur propre page carrières, lues chaque jour.",
    },
    introNone:
      "Entreprises avec des offres ouvertes sur leur propre page carrières, lues chaque jour.",
    introTail:
      "Chaque page indique le logiciel de recrutement de l'entreprise, où sont ses offres et comment postuler.",
    startups: "Startups qui recrutent",
    most: "Le plus d'offres ouvertes",
    systems: "Par logiciel de recrutement",
    systemCount: {
      one: "{count} entreprise",
      other: "{count} entreprises",
    },
    columns: {
      company: "Entreprise",
      jobs: "Offres ouvertes",
      city: "Ville principale",
      system: "Logiciel de recrutement",
    },
  },
  company: {
    eyebrow: "Entreprise",
    eyebrowStartup: "Startup",
    eyebrowYc: "Y Combinator {batch}",
    title: "Offres chez {company}",
    intro: {
      one: "{count} offre ouverte chez {company}, lue chaque jour sur sa propre page carrières.",
      other:
        "{count} offres ouvertes chez {company}, lues chaque jour sur sa propre page carrières.",
    },
    introMixed: {
      one: "{count} offre ouverte chez {company}, lue chaque jour sur sa page carrières et des sites d'emploi publics.",
      other:
        "{count} offres ouvertes chez {company}, lues chaque jour sur sa page carrières et des sites d'emploi publics.",
    },
    introBoards: {
      one: "{count} offre ouverte chez {company}, lue chaque jour sur des sites d'emploi publics.",
      other:
        "{count} offres ouvertes chez {company}, lues chaque jour sur des sites d'emploi publics.",
    },
    updated: "Mis à jour le {date}",
    applyTitle: "Comment postuler chez {company}",
    applySystem: "{company} reçoit les candidatures via {system}, son logiciel de recrutement.",
    applyFeed:
      "Les offres de {company} présentées ici viennent de {system}, un site d'offres en télétravail.",
    applyRemote:
      "{remote} % de ses offres ouvertes sont en télétravail et {hybrid} % en hybride ; les autres sont sur site.",
    applyOnSite: "Ses offres ouvertes sont sur site ; aucune n'indique télétravail ou hybride.",
    applyCity: "La plupart sont à {city}.",
    applySteps:
      "Ouvre une offre ci-dessous pour lire l'annonce complète et postuler sur la page de {company}. Avant d'envoyer ton CV, <link>compare-le à l'annonce</link> pour que les compétences demandées soient faciles à repérer.",
    systemGuide: "Comment {system} lit ton CV",
    careers: "Toutes les offres sur la page carrières de {company}",
    jobs: "Offres ouvertes chez {company}",
    roles: "Par métier",
    cities: "Où sont les offres",
    moreJobs: {
      one: "Les {shown} plus récentes sur {count} offre ouverte. Retrouve-les toutes sur la page carrières.",
      other:
        "Les {shown} plus récentes sur {count} offres ouvertes. Retrouve-les toutes sur la page carrières.",
    },
    none: "Aucune offre ouverte en ce moment. De nouvelles arrivent chaque jour.",
    // The company page's "tailor" actions (src/lean/client/a.ts tailorButtons); the note shows only while Free
    // includes tailored versions (src/config/plans.ts).
    tailorCta: "Adapte ton CV à une offre chez {company}",
    tailorFree: "La première adaptation est gratuite.",
    tailorJob: "Adapter mon CV",
  },
  directory: {
    crumb: "De A à Z",
    title: "Entreprises commençant par {letter}",
    digits: "0–9",
    intro: {
      one: "{count} entreprise commençant par {letter} a des offres ouvertes, lues chaque jour sur sa propre page carrières.",
      other:
        "{count} entreprises commençant par {letter} ont des offres ouvertes, lues chaque jour sur leurs propres pages carrières.",
    },
    none: "Aucune entreprise commençant par {letter} n'a d'offre ouverte pour le moment. De nouvelles arrivent chaque jour.",
    letters: "Entreprises par lettre",
    all: "Toutes les entreprises, de A à Z",
    companyLetter: "Toutes les entreprises commençant par {letter}",
    related: "D'autres entreprises qui recrutent",
    systemTitle: "Entreprises qui recrutent avec {system}",
    systemIntro: {
      one: "{count} entreprise reçoit les candidatures via {system}, lues chaque jour sur son propre site d'offres.",
      other:
        "{count} entreprises reçoivent les candidatures via {system}, lues chaque jour sur leurs propres sites d'offres.",
    },
    systemShown:
      "Les {shown} qui ont le plus d'offres ouvertes. Toutes les entreprises sont dans la liste de A à Z.",
    systemNone:
      "Aucune entreprise qui recrute avec {system} n'a d'offre ouverte pour le moment. De nouvelles arrivent chaque jour.",
    jobs: {
      one: "{count} offre",
      other: "{count} offres",
    },
  },
  related: {
    title: "Continue ta recherche",
    startupJobs: {
      title: "Offres en startup",
      text: "Les offres les plus récentes en startup, par métier, ville, télétravail et Y Combinator.",
    },
    companies: {
      title: "Les entreprises qui recrutent",
      text: "Chaque entreprise qui a des offres ouvertes, son logiciel de recrutement et où sont ses offres.",
    },
    ats: {
      title: "Guides ATS",
      text: "Comment Greenhouse, Lever, Ashby, Workday et d'autres logiciels de recrutement lisent ton CV.",
    },
    jobMatch: {
      title: "Test de correspondance",
      text: "Compare ton CV à une offre avant de postuler. Gratuit, sans carte.",
    },
  },
  about: {
    title: "D'où viennent ces offres",
    text: "Otto lit chaque jour la page carrières de chaque entreprise, sur des logiciels comme Greenhouse, Lever et Ashby, et liste les offres qu'il y trouve. Les offres publiées il y a plus de 90 jours et les candidatures spontanées sont écartées, et une offre publiée dans plusieurs villes n'apparaît qu'une fois.",
  },
  unavailable:
    "La liste des offres n'est pas disponible pour le moment. Réessaie dans quelques minutes.",
} satisfies Translation<Messages["jobPages"]>;
