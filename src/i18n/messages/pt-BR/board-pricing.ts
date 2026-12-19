import type { Messages } from "..";
import type { Translation } from "../../types";

// The Pricing page, in Brazilian Portuguese.
export default {
  h1: "Grátis para buscar. Pro para se candidatar.",
  lede: "Ler todas as vagas é grátis, por quanto tempo você quiser. Quando quiser se candidatar, o Pro abre os links, personaliza seu currículo e preenche os formulários.",
  free: "Grátis",
  freeGets: {
    jobs: "Todas as vagas abertas, com a descrição completa",
    pages: "Todas as empresas, quanto as vagas pagam e o mapa",
    fit: "As {count} vagas que mais combinam com seu currículo",
    resume: {
      one: "{count} currículo salvo, personalizado para {tailor} vagas por mês",
      other: "{count} currículos salvos, personalizados para {tailor} vagas por mês",
    },
    track: "Uma lista de todas as vagas a que você se candidatou",
    tools: "Todas as ferramentas grátis, sem precisar de conta",
  },
  browse: "Ver vagas",
  per: {
    "2week": "por 2 semanas",
    month: "por mês",
    "3month": "por 3 meses",
  },
  adds: "Tudo do plano grátis, e mais:",
  proGets: {
    fit: "Todas as vagas que combinam com seu currículo, não só {count}",
    links: "O link de candidatura em todas as vagas, direto para a vaga original",
    resumes: "{count} currículos por mês, cada um personalizado para uma vaga",
    letters: "{count} cartas de apresentação e respostas de formulários por mês",
    forms: "Formulários preenchidos no Chrome; você confere e envia",
    saved: "Vagas salvas, para você voltar a elas",
    formats: "Todos os {formats} formatos, {resumes} currículos e downloads em Word",
  },
  suggested: "Sugerido",
  save: "Economize {amount}",
  get: "Assinar o Pro por {period}",
  usd: "Os preços estão em dólares americanos.",
  questions: "Perguntas",
  faq: {
    cancel: {
      q: "Como eu cancelo?",
      a: "Na página da sua conta, quando quiser. Você mantém o plano até o fim do período pago e não é cobrado de novo.",
    },
    tax: {
      q: "Vou pagar impostos além disso?",
      a: "Dependendo de onde você mora, impostos sobre a venda podem ser somados no pagamento. Os preços estão em dólares americanos, e seu banco pode convertê-los para a sua moeda.",
    },
    payments: {
      q: "Quem cuida dos pagamentos?",
      a: "A {merchant}, nossa revendedora oficial (merchant of record). Ela processa seu pagamento na própria página de checkout, envia seus recibos e cuida do imposto sobre vendas ou do IVA, e a fatura do seu cartão mostra a cobrança no nome dela, começando com {prefix}. Nunca vemos o número completo do seu cartão.",
    },
    refund: {
      q: "Posso pedir reembolso?",
      a: "Os pedidos de reembolso são tratados pela {merchant}, nossa revendedora oficial, conforme os <link>termos para compradores</link> dela. Você também pode cancelar quando quiser na página da sua conta e não será cobrado de novo. Veja nossa <link>política de reembolso</link>.",
    },
    change: {
      q: "Posso mudar a frequência do pagamento?",
      a: "Não no meio de um período. Cancele na página da sua conta e você mantém o Pro até o fim do período pago; depois escolha 2 semanas, 1 mês ou 3 meses.",
    },
    resumes: {
      q: "O que acontece com meus currículos se eu cancelar?",
      a: "Nada. Eles continuam seus, e você pode continuar editando e baixando de graça.",
    },
  },
} satisfies Translation<Messages["boardPricing"]>;
