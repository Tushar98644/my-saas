import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  page: {
    title: "Cartas",
    and: "{list} e {last}",
    write: "Escrever",
    noResume: "Preciso de um currículo para escrever. Adicione um e volte aqui.",
    jobs: { one: "{count} vaga", other: "{count} vagas" },
    from: "a partir de “{title}”",
    newest: "Mostrando suas {shown} mais recentes salvas de {total}.",
    loading: "Carregando suas cartas",
  },
  counts: {
    letter: { one: "{count} carta", other: "{count} cartas" },
  },
  kinds: {
    letter: "Carta de apresentação",
  },
  picker: "O que escrever",
  targets: {
    untitled: "Vaga sem título",
    savedJob: "vaga salva",
    tailoredCopy: "cópia personalizada",
    saved: "O Otto usa a vaga salva com sua cópia personalizada.",
    feed: "O Otto lê a vaga na sua aba Vagas.",
    link: "O Otto lê a vaga pelo link.",
    paste: "Não há vaga salva para esta. Cole o link ou o texto abaixo.",
    for: "Para",
    another: "Outra vaga: cole o link",
  },
  quick: {
    unkept: {
      letter: "Não foi possível guardar esta carta",
    },
  },
  boxes: {
    placeholder: "Cole a vaga ou o link dela",
    question: "A pergunta, do jeito que a candidatura faz",
  },
  write: {
    letterTitle: "Escrever uma carta de apresentação",
    letterNote:
      "Vou escrever umas 200 palavras a partir do seu currículo e desta vaga, sem inventar nada.",
    letterLabel: "Escrever minha carta",
    sent: ", a versão que você enviou.",
    tailored: ", a cópia personalizada para esta vaga.",
    lastEdited: ", o currículo que você editou por último.",
    resume: "Currículo para escrever",
    tailoredOption: "{title} (personalizado)",
    writtenFrom: "Escrito a partir de <b>{title}</b>",
    another: "Usar outro currículo",
    question: "A pergunta",
    pasteBelow: "{failure} Cole a vaga abaixo.",
    tooShort: "Essa vaga é curta demais para escrever.",
    upload: "Enviar um currículo",
  },
  reader: {
    from: "De “{source}”",
    setStyle: "Definir seu estilo",
    styleParts: {
      tones: { natural: "Natural", warm: "Caloroso", direct: "Direto", formal: "Formal" },
      lengths: { standard: "Padrão", shorter: "Mais curto" },
      spellings: { us: "Inglês americano", uk: "Inglês britânico" },
      notes: "suas notas",
      join: " · ",
    },
    saving: "Salvando…",
    saved: "Salvo",
    download: "Baixar PDF",
    again: "Escrever de novo",
    note: "Nota: {count} de {max}",
    words: { one: "{count} palavra", other: "{count} palavras" },
    all: "Todas as cartas",
    post: "Vaga",
    copy: "Copiar",
    writtenFrom:
      "Aqui está, escrita a partir de “{source}”. Leia uma vez, depois copie ou envie como e-mail.",
    unsaved: "Não foi salvo na sua conta",
    subject: "Assunto",
    email: "E-mail",
    question: "Pergunta",
    actions: "Ações",
  },
} satisfies Translation<Messages["letters"]>;
