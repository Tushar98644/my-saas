import type { Messages } from "..";
import type { Translation } from "../../types";

// What search engines show for the board's pages, in Brazilian Portuguese.
export default {
  jobs: {
    title: "Encontre vagas que combinam com seu currículo",
    description:
      "Busque vagas abertas por cargo, lugar e salário e veja quais combinam com seu currículo. O Otto o personaliza e preenche a candidatura. Grátis para começar.",
  },
  companies: {
    title: "Empresas contratando agora e quanto pagam",
    description:
      "Veja quais empresas estão contratando, para que tipo de trabalho, onde e quanto pagam. Abra uma empresa para ver todas as suas vagas.",
  },
  company: {
    title: "Vagas da empresa",
  },
  map: {
    title: "Mapa de vagas: vagas abertas por cidade",
    description:
      "Gire o globo e veja quantas vagas estão abertas em cada cidade, quem contrata lá e quanto costuma pagar. Filtre por cargo, nível ou remoto.",
  },
  city: {
    title: "Vagas em {city}: quem está contratando",
    description:
      "Vagas abertas em {city}: as empresas que contratam, quanto pagam e as mais novas primeiro. Filtre por área, nível ou trabalho remoto.",
  },
  salaries: {
    title: "Salários: quanto as vagas abertas pagam hoje",
    description:
      "Veja quanto uma vaga paga por cargo e lugar, com base no salário que as empresas publicam nas vagas abertas. Com a mediana e cada nível.",
  },
  pricing: {
    title: "Preços: grátis para buscar, Pro para se candidatar",
    description:
      "Leia todas as vagas de graça. O Pro abre os links de candidatura, personaliza seu currículo e preenche os formulários. Pague por duas semanas, um mês ou três.",
  },
  extension: {
    title: "Extensão do Chrome que preenche candidaturas",
    description:
      "O Otto para Chrome preenche formulários de candidatura com seu currículo, no site da própria empresa. Você confere cada resposta e envia.",
  },
} satisfies Translation<Messages["boardMeta"]>;
