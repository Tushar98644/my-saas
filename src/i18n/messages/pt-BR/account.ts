import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  meta: { title: "Conta" },
  heading: "Sua conta",
  skeleton: {
    loading: "Carregando sua conta…",
    stillLoading: "Ainda carregando?",
    reload: "Recarregue a página",
  },
  tryAgain: "Tentar de novo",
  checkConnection: "Confira sua conexão e tente de novo.",
  saveFailed: "Não foi possível salvar",
  copied: "Copiado",
  view: {
    loadFailed: "Não foi possível carregar sua conta",
    settingUp: "Preparando seu plano {plan}",
    settingUpNew: "Preparando seu novo plano",
    checkout: "Levando você ao pagamento do {plan}",
    signIn: "Entrar",
  },
  arrival: {
    thanks: "Obrigado por fazer o upgrade!",
    thanksDetail: "Seu upgrade pode levar um minuto para aparecer.",
    cancelled: "Pagamento cancelado",
    nothingCharged: "Nada foi cobrado.",
    credit: "Obrigado! Seu crédito está a caminho.",
    creditDetail: "Pode levar um minuto para aparecer aqui.",
    goBack: "Voltar",
    testMode: "Modo de teste: você voltou para o Free.",
  },
  tabs: {
    label: "Conta",
    plan: "Plano e cobrança",
    preferences: "Preferências",
    profile: "Perfil",
    // Under each tab's name in the side menu, from lg up.
    about: {
      plan: "Seu plano, uso e pagamentos",
      preferences: "Busca de vagas e e-mails",
      profile: "Seus dados e informações",
    },
  },
  plan: {
    eyebrow: "Seu plano",
    srTitle: "Seu plano: ",
    pills: {
      current: "Plano atual",
      failed: "Pagamento recusado",
      ends: "Termina em {day}",
      trialLeft: "Teste · {left}",
      trial: "Teste",
      active: "Ativo",
      setToEnd: "Programado para terminar",
    },
    endsToday: "termina hoje",
    daysLeft: { one: "falta {count} dia", other: "faltam {count} dias" },
    per: { "2week": "/2 semanas", month: "/mês", "3month": "/3 meses" },
    nothingMore: "Nada mais a pagar",
    from: "a partir de {day}",
    until: "até {day}",
    renews: "renova em {day}",
    heldTitle: "Seu último pagamento não foi aprovado",
    heldDetail: "Por enquanto você está no Free. Atualize seu cartão para recuperar seu plano.",
    held: "{title}. {detail}",
    free: "O Free tem {fixes} ajustes de linha e {tailors} versões personalizadas por mês.",
    tryPro: "Experimente o {pro}: {trial}",
    trialSentence: {
      month: "{price} por {days} dias, depois {plan} por mês.",
    },
    trialEnding:
      "Seu teste termina em {day} e o {name} não vai começar, então você não paga mais nada.",
    trialStarts: {
      "2week":
        "Você pagou {trial} pelo teste. Em {day}, o {name} começa a {price} a cada 2 semanas. Avisamos você um dia antes.",
      month:
        "Você pagou {trial} pelo teste. Em {day}, o {name} começa a {price} por mês. Avisamos você um dia antes.",
      "3month":
        "Você pagou {trial} pelo teste. Em {day}, o {name} começa a {price} a cada 3 meses. Avisamos você um dia antes.",
    },
    endsOn:
      "Seu plano termina em {day}, e sua conta passa para o Free nessa data. Você não será cobrado de novo.",
    setToEnd:
      "Seu plano está programado para terminar, e sua conta passa para o Free nessa data. Você não será cobrado de novo.",
    renewsOn: {
      "2week":
        "Seu plano renova em {day} por {price} a cada 2 semanas. Cancele quando quiser antes disso.",
      month: "Seu plano renova em {day} por {price} por mês. Cancele quando quiser antes disso.",
      "3month":
        "Seu plano renova em {day} por {price} a cada 3 meses. Cancele quando quiser antes disso.",
    },
    renewsEach: {
      "2week": "Seu plano renova a cada 2 semanas por {price}. Cancele quando quiser.",
      month: "Seu plano renova todo mês por {price} por mês. Cancele quando quiser.",
      "3month": "Seu plano renova a cada 3 meses por {price}. Cancele quando quiser.",
    },
    longer: "Pague a cada 3 meses: {price} por 3 meses.",
    longerSaves: "Pague a cada 3 meses: {price}, {saved} a menos que no mensal.",
    how: {
      trial:
        "Um plano não pode mudar de duração no meio do período. Cancele seu teste e, quando ele acabar, escolha 3 meses na página de preços.",
      trialBefore:
        "Um plano não pode mudar de duração no meio do período. Cancele seu teste antes de {day} e, quando ele acabar, escolha 3 meses na página de preços.",
      paid: "Um plano não pode mudar de duração no meio do período. Cancele e, quando o período atual acabar, escolha 3 meses na página de preços.",
      paidBefore:
        "Um plano não pode mudar de duração no meio do período. Cancele antes de {day} e, quando o período atual acabar, escolha 3 meses na página de preços.",
    },
    updateCard: "Atualizar cartão",
    howToSwitch: "Como trocar",
    testMode: "Modo de teste",
    testModeLine: "Cancelar ou atualizar seu cartão leva você de volta ao Free.",
    compare: "Comparar planos",
    tryFor: "Experimente o {plan} por {price}",
    upgradeTo: "Fazer upgrade para o {plan}",
    resumeTrial: "Retomar o teste",
    resumePlan: "Retomar o plano",
    change: "Mudar de plano",
    cancelTrial: "Cancelar o teste",
    cancelPlan: "Cancelar o plano",
  },
  usage: {
    title: "Uso",
    meters: {
      tailor: "Versões personalizadas",
      letter: "Cartas e respostas",
      fix: "Ajustes de linha",
      import: "Leituras de currículo com IA",
      draft: "Rascunhos com o Otto",
    },
    trialEnds: "Este teste · termina em {day}",
    trial: "Este teste",
    monthResets: "Este mês · reinicia em {day}",
    month: "Este mês",
    allUsed: "Tudo usado por enquanto.",
    allUsedTrial: "Tudo usado. Você terá mais quando o teste acabar, em {day}.",
    allUsedOn: "Tudo usado. Você terá mais em {day}.",
    used: "{used} de {limit} usados",
    of: "de {limit}",
    proOnly: "Cartas, leituras de currículo com IA e mais personalização vêm com o {pro}.",
    hideRest: "Esconder os outros limites",
    showRest: "Mostrar todos os limites",
    basicReader: "Uploads depois das leituras com IA continuam funcionando, com o leitor básico.",
  },
  credit: {
    title: "Crédito",
    neverExpires: "Não expira",
    about: {
      one: "cerca de {count} versão personalizada",
      other: "cerca de {count} versões personalizadas",
    },
    none: "Ainda sem crédito",
    usable: "Usado só quando o que está incluído no mês acaba.",
    waits:
      "O crédito funciona no {pro}, depois que qualquer teste terminar. Seu saldo espera até lá.",
    add: "Adicionar crédito",
    buys: "{price} = {list}",
    or: "{list} ou {last}",
    from: "{buys}. A partir de {min}, em dólares inteiros.",
    hideHistory: "Esconder o histórico de crédito",
    showHistory: "Mostrar o histórico de crédito",
    historyFailed: "Não foi possível carregar seu histórico de crédito",
    nothing: "Nada ainda.",
    added: "Crédito adicionado",
    takenBack: "Crédito retirado após um reembolso",
    aiHelp: "Ajuda da IA",
    labels: {
      tailor: { one: "{count} versão personalizada", other: "{count} versões personalizadas" },
      letter: { one: "{count} carta", other: "{count} cartas" },
      fix: { one: "{count} ajuste de linha", other: "{count} ajustes de linha" },
      import: {
        one: "{count} leitura de currículo com IA",
        other: "{count} leituras de currículo com IA",
      },
      draft: { one: "{count} rascunho com o Otto", other: "{count} rascunhos com o Otto" },
    },
  },
  payment: {
    title: "Forma de pagamento",
    ending: "{brand} com final {last4}",
    expires: "Vence em {date}",
    lastCard: "O cartão do seu último pagamento",
    keptBy: "Seu cartão fica guardado com a Dodo Payments.",
    merchant:
      "Cobrado pela Dodo Payments, nossa revendedora oficial (merchant of record). As cobranças aparecem como DODOPAY na sua fatura.",
  },
  history: {
    title: "Histórico de cobranças",
    loadFailed: "Não foi possível carregar seus pagamentos",
    none: "Nenhum pagamento ainda.",
    date: "Data",
    item: "Item",
    amount: "Valor",
    status: "Status",
    invoice: "Nota",
    plusTax: "mais impostos, se houver",
    invoiceFailed: "Não foi possível baixar essa nota",
    download: "Baixar a nota de {item}, {date}",
    statuses: {
      paid: "Pago",
      processing: "Processando",
      failed: "Recusado",
      refunded: "Reembolsado",
      upcoming: "Próximo",
    },
  },
  status: {
    pickUp: "Continuar de onde parou",
    dashboard: "Ir para o seu painel",
    stillShowing: "Ainda aparece {plan}?",
    checkAgain: "Verificar de novo",
    slowFree:
      "Os pagamentos podem levar alguns minutos para chegar até nós. Verifique de novo daqui a pouco ou escreva para <link>{email}</link>.",
    slowPaid:
      "Os pagamentos podem levar alguns minutos para chegar até nós, então verifique de novo daqui a pouco. Se seu cartão foi recusado, você continua no {plan}: atualize seu cartão abaixo e tente de novo, ou escreva para <link>{email}</link>.",
    finishing: "Concluindo seu upgrade",
    finishingDetail:
      "Seu upgrade pode levar um minuto para aparecer. Esta página verifica de novo sozinha.",
  },
  preferences: {
    jobSearch: "Busca de emprego",
    jobSearchIntro:
      "Onde você pode trabalhar e o que está procurando, para Vagas mostrar primeiro as vagas certas.",
  },
  work: {
    title: "Onde você pode trabalhar",
    intro:
      "Onde você mora, seu fuso horário e sua necessidade de visto. Vagas marca as vagas que dizem que não podem contratar você e pode escondê-las. Só você vê isso.",
    loadFailed: "Não foi possível carregar seu perfil de trabalho",
  },
  lookingFor: {
    title: "O que você procura",
    intro:
      "O cargo, o nível e o lugar que Vagas mostra primeiro. Deduzido do seu currículo até você escolher.",
    loadFailed: "Não foi possível carregar o que você procura",
    change: "Toque em uma parte para mudar. Salva automaticamente.",
    pick: "Toque em uma parte para escolher um cargo e um nível. Salva automaticamente.",
  },
  // The switch for optional emails, in the Reminders group (components/notifications/email-updates.tsx).
  emailUpdates: {
    label: "Me envie vagas novas toda semana",
    hint: "Vagas novas às segundas e uma dica de vez em quando, como a de janeiro. Dá para parar aqui ou em qualquer e-mail.",
    on: "Os e-mails de vagas estão ativados.",
    off: "Os e-mails de vagas estão desativados.",
  },
  profile: {
    title: "E-mail e login",
    google:
      "Você entra com o Google ou com um código de 6 dígitos enviado a este e-mail. Sem senha.",
    code: "Você entra com um código de 6 dígitos enviado a este e-mail. Sem senha.",
    signOut: "Sair",
    signOutFailed: "Não foi possível sair",
    signedOut: "Você saiu da conta.",
  },
  data: {
    title: "Seus dados",
    intro:
      "Um arquivo ZIP com os currículos salvos na sua conta, suas cartas, respostas e mensagens, e as vagas que você acompanha.",
    download: "Baixar meus dados",
    failed: "Não foi possível baixar seus dados",
  },
  deleteAccount: {
    title: "Excluir conta",
    intro: "Exclui sua conta e tudo o que está salvo nela. Não dá para desfazer.",
    alsoCancels: "Isso também cancela seu plano.",
    downloadFirst: "Baixe seus dados antes se quiser guardá-los.",
    failed: "Não foi possível excluir sua conta",
    dialogTitle: "Excluir sua conta?",
    dialogIntro:
      "Isso exclui sua conta, os currículos com backup nela e seu histórico de uso. Não dá para desfazer.",
    cancel: "Cancelar",
    cancelsPlan: "Isso também cancela seu plano",
    endsNow: "Seu plano pago termina na hora, e você não será cobrado de novo.",
    credit: "Seu crédito de {credit} é removido junto e não pode ser usado de novo.",
    browser: "Os currículos salvos neste navegador também são apagados.",
    word: "EXCLUIR",
    type: "Digite <b>{word}</b> para confirmar",
  },
  extension: {
    title: "Extensão do Chrome",
    connected:
      "Conectada desde {date}. Ela compara as vagas com o seu currículo na própria página e salva as vagas no seu quadro.",
    connectedIn:
      "Conectada em {count} navegadores desde {date}. Ela compara as vagas com o seu currículo na própria página e salva as vagas no seu quadro.",
    pitch:
      "Veja como seu currículo combina com qualquer vaga, salve vagas no seu quadro e preencha candidaturas em um clique.",
    disconnected: "O Otto para Chrome foi desconectado",
    everyBrowser: "Em todos os navegadores em que estava.",
    disconnectFailed: "Não foi possível desconectar",
    disconnect: "Desconectar",
    soon: "Em breve",
    soonStore: "Em breve na Chrome Web Store.",
    add: "Adicionar ao Chrome",
    connect: {
      meta: "Conecte a extensão do Otto",
      title: "Conecte a extensão do Otto",
      doneTitle: "O Otto está na sua busca de emprego",
      intro:
        "Um toque liga a extensão à sua conta, para o selo comparar as vagas com o seu currículo.",
      doneIntro:
        "Abra qualquer vaga. O selo do Otto mostra como seu currículo combina, e se você pode aceitar a vaga, antes de você ler uma palavra.",
      checkingAccount: "Verificando sua conta",
      looking: "Procurando a extensão",
      connecting: "Conectando",
      missing: "A extensão do Otto ainda não está neste navegador",
      added: "Já adicionei",
      missingStore:
        "Adicione a extensão ao Chrome e volte para esta aba. Se você acabou de adicionar, recarregue esta página.",
      missingSoon:
        "O Otto para Chrome chega em breve à Chrome Web Store. Se você já tem, recarregue esta página.",
      failed: "Não conectou",
      tryAgain: "Tentar de novo",
      connectedAs: "Conectado como {email}",
      steps: {
        open: {
          title: "Abra uma vaga",
          text: "O selo do Otto mostra sua compatibilidade sozinho.",
        },
        fill: {
          title: "Comece a candidatura",
          text: "Clique em Preencher com o Otto (Pro). Seus dados e seu currículo entram sozinhos.",
        },
        send: {
          title: "Confira e envie",
          text: "Leia cada resposta e clique em Enviar você mesmo.",
        },
      },
      allSites: {
        title: "Deixe o Otto abrir sozinho em qualquer site de vagas",
        text: "Um clique numa janelinha do Otto. Depois o Otto aparece nas vagas de qualquer site e fica quieto no resto.",
        button: "Ativar",
        on: "O Otto abre sozinho em qualquer site de vagas.",
      },
      matches: "Ver suas vagas",
      close: "Fechar esta aba",
    },
  },
} satisfies Translation<Messages["account"]>;
