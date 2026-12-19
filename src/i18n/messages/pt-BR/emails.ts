import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  signOff: "{mascot}, do {brand}",
  linkLine: "{label}: {url}",
  unsubscribe: "Cancelar inscrição",
  unsubscribeLine: "Cancele a inscrição com um clique: {url}",
  emailSettings: "Configurações de e-mail",
  signInCode: {
    subject: "Seu código Otto Sensei: {token}",
    lead: "Seu código do Otto Sensei é",
    expires: "Ele expira em 10 minutos.",
    ignore: "Se você não pediu este código, pode ignorar este e-mail.",
  },
  trialEnding: {
    subject: "Seu teste do {plan} termina em {day}",
    at: "{day} às {time}",
    price: { "2week": "{price}/2 semanas", month: "{price} por mês", "3month": "{price}/3 meses" },
    lead: "Um aviso rápido: seu teste do {plan} termina {when}.",
    charge:
      "Depois disso, o {plan} custa {price} (em dólares americanos, mais impostos sobre vendas ou IVA de onde você mora) até você cancelar. Se quiser continuar com o {plan}, não precisa fazer nada.",
    cancel:
      "Se não quiser continuar, você pode cancelar quando quiser antes disso na página da sua conta, e não será cobrado mais nada.",
    account: "Sua conta",
    button: "Ir para sua conta",
    footer:
      "Você está recebendo este e-mail porque seu teste do {plan} está acabando. É um aviso de cobrança, então ele chega mesmo com os e-mails de lembrete desativados.",
  },
  processorNotice: {
    subject: "A Dodo Payments recebe os pagamentos do {brand} a partir de {day}",
    intro:
      "Um aviso rápido sobre pagamentos: a Dodo Payments agora cuida do checkout do {brand} no lugar da Paddle e recebe pagamentos reais a partir de {day}.",
    reseller:
      "A Dodo Payments é nossa revendedora on-line e merchant of record. Ela recebe o pagamento quando você compra um plano e cuida dos recibos, impostos sobre vendas ou IVA, reembolsos e suporte de cobrança.",
    data: "Quando você inicia um checkout, enviamos à Dodo Payments o e-mail da sua conta, nosso id aleatório da sua conta e o plano que você escolhe, os mesmos dados que a Paddle recebia. A Dodo Payments trata seus dados de pagamento de acordo com a própria política de privacidade.",
    nothing:
      "Você não precisa fazer nada. Tudo o que você criou no {brand} continua como está, e nossos preços não mudam.",
    updated:
      "Atualizamos nossos termos, a política de privacidade e a página de reembolsos para refletir isso:",
    terms: "Termos",
    privacy: "Política de privacidade",
    refunds: "Reembolsos",
    questions: "Dúvidas? Escreva para {email}.",
    footer:
      "Você está recebendo este e-mail porque tem uma conta no {brand}. É um aviso único sobre uma mudança nos nossos termos e na política de privacidade, então ele chega mesmo com outros e-mails desativados.",
  },
  unsubscribePage: {
    title: "Cancelar inscrição",
    invalid: "Esse link não é mais válido. O Otto não envia mais esses e-mails.",
    failed: "Não foi possível desativar esses e-mails. Tente de novo.",
    lists: {
      reminders: {
        name: "E-mails de lembrete de follow-up",
        ask: "Desativar os e-mails de lembrete de follow-up? Suas datas de retorno continuam no seu quadro de candidaturas.",
        press: "Desativar e-mails de lembrete",
        done: "Pronto. Você não vai mais receber e-mails de lembrete de follow-up. Suas datas de retorno continuam no seu quadro de candidaturas.",
      },
      jobs: {
        name: "O e-mail semanal de vagas",
        ask: "Parar o e-mail semanal sobre novas vagas compatíveis com seu currículo? A aba Vagas continua mostrando todas.",
        press: "Parar o e-mail semanal",
        done: "Pronto. Você não vai mais receber o e-mail semanal de vagas. As novas vagas compatíveis aparecem na aba Vagas.",
      },
      tips: {
        name: "Dicas e lembretes",
        ask: "Parar os e-mails de dicas e lembretes, como o aviso de quando os ajustes de linha do Free voltam? Os avisos de cobrança sobre um teste continuam chegando.",
        press: "Parar dicas e lembretes",
        done: "Pronto. Você não vai mais receber e-mails de dicas e lembretes.",
      },
      views: {
        name: "E-mails de visualizações",
        ask: "Parar os e-mails de visualizações? O Otto não envia mais esses e-mails.",
        press: "Parar e-mails de visualizações",
        done: "Pronto. Você não vai mais receber e-mails de visualizações.",
      },
      career: {
        name: "E-mails do diário de carreira",
        ask: "Parar os e-mails do diário de carreira? O Otto não envia mais esses e-mails.",
        press: "Parar e-mails do diário",
        done: "Pronto. Você não vai receber e-mails do diário de carreira.",
      },
      updates: {
        name: "E-mails de vagas compatíveis",
        ask: "Parar o e-mail semanal de vagas e os avisos ocasionais do Otto? Suas vagas continuam na aba Vagas.",
        press: "Parar esses e-mails",
        done: "Pronto. Você não vai mais receber esses e-mails. Dá para ativar de novo nas configurações da sua conta.",
      },
    },
  },
  // The optional emails, only for accounts that opted in (lib/notifications/updates-emails.ts).
  updates: {
    reason: "Você recebe isto porque pediu ao {brand} para enviar vagas novas por e-mail.",
    trial: "Teste o Pro por {price} durante {days} dias",
    weekly: {
      subject: {
        one: "Uma vaga nova combina com você esta semana",
        other: "{count} vagas novas combinam com você esta semana",
      },
      lead: {
        one: "Uma vaga publicada nesta semana combina com seu currículo.",
        other: "{count} vagas publicadas nesta semana combinam com seu currículo.",
      },
      closest: { one: "Esta é a mais próxima.", other: "Estas são as {count} mais próximas." },
      more: {
        one: "+{count} vaga compatível no Pro.",
        other: "+{count} vagas compatíveis no Pro.",
      },
      tailor: "Adaptar seu currículo",
      post: "Ver a vaga",
      remote: "Remoto",
      button: "Ver suas vagas",
    },
    january: {
      subject: "Janeiro é a semana com mais buscas por emprego",
      lead: "Depois das festas as contratações voltam, e esta é a semana em que mais gente começa a procurar.",
      here: "Estas são as vagas mais próximas de você agora.",
      none: "Abra Vagas para ver o que combina com seu currículo hoje.",
      button: "Ver suas vagas",
    },
  },
  jobs: {
    title: {
      one: "{count} nova vaga compatível esta semana",
      other: "{count} novas vagas compatíveis esta semana",
    },
    job: "{title} em {company}",
    andMore: "{names} e mais {count}.",
    pair: "{first} e {second}.",
    single: "{name}.",
    free: "No Free, Vagas mostra as mais próximas do seu perfil.",
    alert: { one: "{count} vaga nova para “{name}”", other: "{count} vagas novas para “{name}”" },
  },
  companyAlerts: {
    confirm: {
      subject: "Confirme seus e-mails de vagas da {company}",
      lead: "Toque no botão e vamos te avisar quando a {company} publicar vagas novas, no máximo uma vez por dia.",
      ignore: "Não pediu isso? Ignore este e-mail e nada mais será enviado.",
      button: "Confirmar",
      reason:
        "Você recebeu isto porque este endereço foi digitado na página de vagas da {company} no {brand}.",
    },
    digest: {
      subject: {
        one: "{count} vaga nova na {company}",
        other: "{count} vagas novas na {company}",
      },
      subjectMany: {
        one: "{count} vaga nova em empresas que você segue",
        other: "{count} vagas novas em empresas que você segue",
      },
      lead: "Novas desde o último e-mail. Veja se seu currículo combina antes de se candidatar.",
      match: "Ver se combina",
      post: "Ver a vaga",
      remote: "Remoto",
      button: "Ver todas as vagas da {company}",
      reason:
        "Você recebe isto porque pediu ao {brand} para enviar as vagas novas destas empresas.",
    },
    page: {
      confirmTitle: "Confirmar e-mails de vagas",
      confirmAsk:
        "Receber um e-mail quando a {company} publicar vagas novas, no máximo um por dia?",
      confirmPress: "Sim, me avise",
      confirmDone: "Pronto. Vamos te avisar quando a {company} publicar vagas novas.",
      stopTitle: "Parar e-mails de vagas",
      stopAsk: "Parar todos os e-mails de vagas de empresas para este endereço?",
      stopPress: "Cancelar inscrição",
      stopDone: "Pronto. Você não vai receber mais e-mails de vagas de empresas.",
      invalid: "Este link não vale mais.",
      failed: "Algo deu errado. Tente de novo.",
    },
  },
} satisfies Translation<Messages["emails"]>;
