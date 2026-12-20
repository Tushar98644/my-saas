import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cancel: "Cancelar",
  stages: {
    reading: "O Otto está lendo a vaga.",
    comparing: "O Otto está comparando a vaga com seu currículo.",
    writing: "O Otto está escrevendo suas linhas personalizadas.",
    still: "Ainda escrevendo. Vagas longas levam um pouco mais.",
  },
  otto: {
    intro: "Cole o link de uma vaga. Eu mostro o que ela pede e o que você já tem.",
    working: "Óculos no rosto. Leva até um minuto. Você pode sair desta etapa, eu continuo.",
    cancelled: "Parei. Pode contar como 1 versão personalizada, porque eu já tinha começado.",
    screener: {
      noRequirements:
        "Não encontrei requisitos claros nesta vaga. Uma vaga mais completa funciona melhor.",
      niceOnly:
        "Esta vaga não tem requisitos obrigatórios. Seu currículo mostra {shown} de {total} desejáveis.",
      oneProven:
        "Seu currículo comprova o único requisito obrigatório. Os filtros conferem exatamente isso.",
      allProven:
        "Seu currículo comprova os {total} requisitos obrigatórios. Os filtros conferem um por um.",
      noneProven:
        "Ainda não encontro provas dos {total} requisitos obrigatórios. Vamos ver um por um.",
      someProven: {
        one: "Seu currículo comprova {proven} de {total} requisitos obrigatórios. Vamos ver o que falta.",
        other:
          "Seu currículo comprova {proven} de {total} requisitos obrigatórios. Vamos ver os outros {count}.",
      },
    },
  },
  free: {
    otto: "Aqui está cada habilidade que esta vaga pede e onde seu currículo mostra.",
    usage:
      "Sem conta, você vê quais habilidades a vaga pede e onde você as mostra. Uma conta grátis tem {count} versões personalizadas por mês.",
    title: "Deixe o Otto personalizar",
    missing: "Linhas para o que falta",
    used: {
      one: "Você já usou sua {count} versão personalizada grátis deste mês.",
      other: "Você já usou suas {count} versões personalizadas grátis deste mês.",
    },
    account: {
      one: "Uma conta grátis tem {count} versão personalizada por mês.",
      other: "Uma conta grátis tem {count} versões personalizadas por mês.",
    },
    signIn: "Entrar",
  },
  left: "{left} de {limit} versões personalizadas restantes {period}.",
  pastedPost: "A vaga que você colou",
  empty: "Adicione um currículo primeiro",
  bar: {
    label: "A vaga para a qual você está personalizando",
    change: "Trocar vaga",
    back: "Voltar para a vaga",
  },
  backToResults: "Voltar aos resultados",
  questions: {
    count: "Pergunta {n} de {total}",
    listed: "Você lista {name}. Onde você usou?",
    postSays: "A vaga diz: {text}",
    yes: "Sim, adicionar",
    add: "Adicionar uma linha",
    no: "Não",
    skip: "Pular",
    done: "Era só disso que eu precisava",
    doneNote: "Seu currículo está pronto para usar.",
    skipped: {
      one: "Você pulou {count} pergunta.",
      other: "Você pulou {count} perguntas.",
    },
    again: "Responder",
    nothing: "Seu currículo já mostra o que esta vaga pede",
    unclear: "Esta vaga não diz o que pede",
  },
  fit: {
    title: "O quanto combina",
    must: {
      one: "Esta vaga tem {count} requisito obrigatório. Seu trabalho comprova {proven}.",
      other: "Esta vaga tem {count} requisitos obrigatórios. Seu trabalho comprova {proven}.",
    },
    nice: {
      one: "Esta vaga tem {count} requisito desejável. Seu trabalho comprova {proven}.",
      other: "Esta vaga tem {count} requisitos desejáveis. Seu trabalho comprova {proven}.",
    },
    skills: {
      one: "Esta vaga cita {count} habilidade. Seu trabalho comprova {proven}.",
      other: "Esta vaga cita {count} habilidades. Seu trabalho comprova {proven}.",
    },
    on: "Comprovado",
    listed: "Só citado",
    off: "Faltando",
    notes: {
      on: "Uma linha do seu trabalho mostra isso",
      listed: "Na sua lista de habilidades, sem uma linha sobre isso",
      off: "Não está no seu currículo",
    },
    extra: "Também conta",
    more: { one: "Mostrar mais {count}", other: "Mostrar mais {count}" },
  },
  copy: {
    title: "Seu currículo para esta vaga",
    bestFirst: "Melhores linhas primeiro",
    summary: "Novo resumo",
    see: "Ver",
    hide: "Ocultar",
    use: "Usar este currículo",
    note: "O original continua igual.",
    ready: "Seu currículo está pronto",
    open: "Continuar para se candidatar",
    another: "Criar outro",
  },
  savedJobFailed: "Não foi possível abrir essa vaga salva",
  errors: {
    signedOut: "Sua sessão foi encerrada. Entre de novo para continuar.",
    refused: "Não consigo trabalhar com essa vaga. Tente colar só a descrição da vaga.",
    badPost: "Essa vaga não foi enviada direito. Confira se é a vaga completa e tente de novo.",
  },
  row: {
    newLine: "Sua nova linha, para o currículo personalizado",
    removeLine: "Remover linha",
    showLine: "Ver a linha",
    unproven:
      "Esta linha vai para o currículo personalizado, mas não cita {name}, então um filtro não vai contá-la.",
    staysOff: "Fica fora do seu currículo.",
    changeAnswer: "Mudar resposta",
  },
  addLine: {
    where: "Onde você fez isso?",
    what: "O que você fez?",
    whatHint: "Poucas palavras bastam. O Otto não adiciona nada que você não disse.",
    whatFirst: "Primeiro diga onde e o que você fez. Poucas palavras bastam.",
    placeholder: "Acompanhei duas pessoas novas no primeiro mês delas",
    placeholderWith: "Configurei nossos servidores de staging com {name}",
    noTarget:
      "Adicione primeiro um emprego ou projeto em Ajustar linhas e depois volte para adicionar esta linha.",
    write: "Escrever a linha",
    useMine: "Usar minhas palavras",
    cancel: "Cancelar",
    usesFix: "Escrever a linha usa 1 ajuste de linha.",
    newLine: "Sua nova linha",
    newLineHint: "Vai para o currículo personalizado, em {place}.",
    brackets: "Primeiro preencha ou apague o que está entre [colchetes].",
    nameIt: "Cite {name} na linha para que um filtro consiga encontrar.",
    claimsMore:
      "O Otto escreveu “{verb}”, que diz mais do que você disse. Mude se não estiver certo.",
    droppedHelp:
      "Você disse que ajudou; esta linha soa como se você tivesse feito sozinho. Coloque de volta se for mais justo.",
    add: "Adicionar esta linha",
    back: "Voltar",
  },
  results: {
    label: "Resultados da personalização",
    gone: "Esse currículo não existe mais",
    goneNote: "Escolha outro e tente de novo.",
    tips: "Dicas para esta vaga",
    tipCount: { one: "{count} dica", other: "{count} dicas" },
  },
  changes: {
    skills: {
      one: "Adiciona {count} habilidade à sua seção de Habilidades",
      other: "Adiciona {count} habilidades à sua seção de Habilidades",
    },
    none: "Nenhuma mudança escolhida. Suas linhas ficam como estão.",
  },
  recent: {
    title: "Vagas recentes",
    saved: "Salva:",
    tailored: "Personalizada antes:",
    failed: "Não foi possível abrir essa vaga",
    failedNote: "Tente de novo daqui a pouco.",
  },
  system: {
    uses: "Esta vaga usa {system}",
    howItReads: "como ele lê você",
    notes: { one: "{count} nota sobre {system}", other: "{count} notas sobre {system}" },
    questions:
      "Perguntas deste formulário que podem ser configuradas para recusar você automaticamente",
    required: "Obrigatória",
    yesNo: "Sim ou não",
    choices: "{count} opções",
    answerTruthfully:
      "Não sei quais esta empresa usa. Responda com a verdade e sempre do mesmo jeito.",
  },
  kit: {
    title: "Carta de apresentação",
    letterWritten: "Carta de apresentação escrita",
  },
  letter: {
    title: "Carta de apresentação",
    words: "{count} palavras",
    about:
      "Cerca de 200 palavras: o cargo, seus fatos mais próximos e por que esta vaga. Só com seu currículo.",
    check: "Confira antes de enviar",
    copy: "Copiar",
    download: "Baixar PDF",
    rewrite: "Escrever uma nova",
    write: "Escrever uma carta de apresentação",
    pdfFailed: "Seu PDF não saiu",
    pdfFailedNote: "Tente de novo ou copie a carta.",
  },
  answers: {
    title: "Responder a uma pergunta da candidatura",
    question: "A pergunta",
    hint: "Com seu currículo e esta vaga. Confira cada frase antes de colar: o Otto nunca envia nada.",
    placeholder: "Por que você quer trabalhar aqui?",
    whole: "Cole a pergunta inteira do formulário, como “Por que você quer trabalhar aqui?”",
    draft: "Rascunhar uma resposta",
    remove: "Remover esta resposta",
    copy: "Copiar",
    words: "{count} palavras",
  },
  reasons: {
    places: {
      at: "{title} em {company}",
      line: "{place}, linha {number}",
      experience: "Experiência",
      project: "Projeto",
      education: "Formação",
      jobTitle: "Cargo",
      certifications: "Certificações",
      summary: "Resumo",
      skills: "Habilidades",
      skillsGroup: "Habilidades: {label}",
      headline: "Título profissional",
    },
    problems: {
      duty: "parece uma descrição de cargo",
      "no-result": "não diz o que mudou",
      "weak-start": "começa fraca",
      "stock-phrase": "usa um clichê",
      "first-person": "diz eu ou nós",
      tense: "está no presente para um emprego que você já deixou",
    },
    years: {
      one: " A vaga pede {asked}+ anos; as datas dos seus empregos somam cerca de {count} ano.",
      other: " A vaga pede {asked}+ anos; as datas dos seus empregos somam cerca de {count} anos.",
    },
    spelled:
      " A vaga diz “{term}” e a sua linha diz de outro jeito. Alguns sistemas só buscam as palavras exatas, então use “{term}” uma vez também.",
    added: "Sua linha nova mostra isso. Ela vai para o currículo personalizado.",
    onlyIn: "Só em {where}. Mostre também em uma linha sobre o que você fez.",
    onlyInPlaces: {
      jobTitle: "um cargo",
      certifications: "suas certificações",
      education: "sua formação",
      summary: "seu resumo",
    },
    shownOutside: "Aparece {where}, não em um emprego.",
    outsidePlaces: {
      project: "no seu projeto {name}",
      education: "na sua formação",
      other: "em {name}",
    },
    atWork: " Se você usou no trabalho, diga isso nesse emprego.",
    shownWithProblem: "Aparece em {where}, mas essa linha {problem}.",
    shownAt: "Aparece em uma linha em {where}.",
    declined: "Você disse que não tem.",
    otherForm:
      "Seu currículo diz “{written}”; a vaga diz “{asked}”. Buscas por palavra-chave só acham a forma digitada, então escreva as duas uma vez: “{both}”.",
    listed:
      "Só na sua {list}. Nenhuma linha de emprego mostra você usando isso, e os filtros procuram no que você fez.",
    lists: {
      headline: "linha de título profissional",
      skills: "lista de habilidades",
      group: "lista de habilidades ({group})",
    },
    missingMust: "A vaga pede isso, e nada no seu currículo diz isso ainda.",
    missingNice: "Um diferencial para esta vaga. Nada no seu currículo diz isso ainda.",
    lineNote: "Mostra {names} ({kind}). {next}",
    lineKinds: { must: "um requisito obrigatório", nice: "um requisito desejável" },
    keepNearTop: "Deixe perto do topo.",
    fixFirst: {
      missing: {
        one: "{count} requisito obrigatório não está no seu currículo: {names}",
        other: "{count} requisitos obrigatórios não estão no seu currículo: {names}",
      },
      missingReason: "Se você já fez, diga onde. Se não, diga não, e nada é adicionado.",
      listed: {
        one: "{count} requisito obrigatório só está na sua lista de habilidades: {names}",
        other: "{count} requisitos obrigatórios só estão na sua lista de habilidades: {names}",
      },
      listedReason:
        "Os filtros procuram isso em uma linha sobre o que você fez. Mostre onde você usou.",
      spelled: "A vaga diz “{asked}”; seu currículo diz “{written}”",
      spelledReason:
        "Buscas por palavra-chave só acham a forma digitada. Escreva as duas uma vez: “{both}”.",
      weak: {
        one: "{count} linha que mostra um requisito obrigatório está fraca",
        other: "{count} linhas que mostram requisitos obrigatórios estão fracas",
      },
      title: "Seu título profissional não cita esta vaga",
      noSummary: "Nenhum resumo no topo",
      summary: "Seu resumo não fala desta vaga",
    },
    headline: {
      must: "Requisitos obrigatórios comprovados: {proven} de {total}",
      nice: "Desejáveis: {proven} de {total}",
      join: " · ",
    },
    title: {
      headline: "Seu título profissional bate com o cargo da vaga, “{title}”.",
      latest: "Seu último cargo bate com o cargo da vaga, “{title}”.",
      missing:
        "O cargo da vaga é “{title}”. Se combina com você, coloque abaixo do seu nome. Recrutadores buscam por cargo.",
      differs:
        "O cargo da vaga é “{title}”; seu título profissional diz “{headline}”. Se a vaga combina com você, use esse cargo no título ou no resumo. Nunca mude o cargo de um emprego anterior.",
    },
    summary: {
      missing:
        "Você não tem resumo. Duas linhas no topo que citem esta vaga e o que você tem de mais parecido ajudam quem lê por cima.",
      names: "Seu resumo cita {what}.",
      theTitle: "o cargo",
      differs: "Seu resumo não cita esta vaga nem os requisitos obrigatórios dela.",
      suggest: " Você mostra {names} nas suas linhas; diga isso no topo também.",
    },
    targets: { aJob: "Um emprego", project: "Projeto: {name}", untitled: "sem nome" },
    asks: {
      used: "Você já usou {term}?",
      experience: "Você tem experiência com {phrase}?",
    },
  },
  skip: {
    note: "Sem uma vaga em mente? Baixe como está.",
    action: "Pular para Baixar",
  },
} satisfies Translation<Messages["studioTailor"]>;
