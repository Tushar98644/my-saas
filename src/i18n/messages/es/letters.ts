import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  page: {
    title: "Cartas",
    and: "{list} y {last}",
    write: "Escribir",
    noResume: "Necesito un currículum para escribir. Agrega uno y vuelve aquí.",
    jobs: { one: "{count} empleo", other: "{count} empleos" },
    from: "a partir de “{title}”",
    newest: "Mostrando tus {shown} más recientes guardadas de {total}.",
    loading: "Cargando tus cartas",
  },
  counts: {
    letter: { one: "{count} carta", other: "{count} cartas" },
  },
  kinds: {
    letter: "Carta de presentación",
  },
  picker: "Qué escribir",
  targets: {
    untitled: "Empleo sin título",
    savedJob: "oferta guardada",
    tailoredCopy: "copia adaptada",
    saved: "Otto usa la oferta guardada con tu copia adaptada.",
    feed: "Otto lee la oferta desde tu pestaña Empleos.",
    link: "Otto lee la oferta desde su enlace.",
    paste: "No hay ninguna oferta guardada para este. Pega su enlace o el texto abajo.",
    for: "Para",
    another: "Otro empleo: pega su enlace",
  },
  quick: {
    unkept: {
      letter: "No se pudo guardar esta carta",
    },
  },
  boxes: {
    placeholder: "Pega la oferta o su enlace",
    question: "La pregunta, tal como la hace la postulación",
  },
  write: {
    letterTitle: "Escribir una carta de presentación",
    letterNote:
      "Escribiré unas 200 palabras a partir de tu currículum y esta oferta, sin inventar nada.",
    letterLabel: "Escribir mi carta",
    sent: ", la versión que enviaste.",
    tailored: ", la copia adaptada a este empleo.",
    lastEdited: ", el currículum que editaste por última vez.",
    resume: "Currículum desde el cual escribir",
    tailoredOption: "{title} (adaptado)",
    writtenFrom: "Escrito a partir de <b>{title}</b>",
    another: "Usar otro currículum",
    question: "La pregunta",
    pasteBelow: "{failure} Mejor pega la oferta abajo.",
    tooShort: "Esa oferta es demasiado corta para escribir.",
    upload: "Subir un currículum",
  },
  reader: {
    from: "De “{source}”",
    setStyle: "Definir tu estilo",
    styleParts: {
      tones: { natural: "Natural", warm: "Cálido", direct: "Directo", formal: "Formal" },
      lengths: { standard: "Estándar", shorter: "Más corto" },
      spellings: { us: "Inglés de EE. UU.", uk: "Inglés británico" },
      notes: "tus notas",
      join: " · ",
    },
    saving: "Guardando…",
    saved: "Guardado",
    download: "Descargar PDF",
    again: "Escribir de nuevo",
    note: "Nota: {count} de {max}",
    words: { one: "{count} palabra", other: "{count} palabras" },
    all: "Todas las cartas",
    post: "Oferta",
    copy: "Copiar",
    writtenFrom:
      "Aquí está, escrita a partir de “{source}”. Léela una vez y luego cópiala o envíala como correo.",
    unsaved: "No se guardó en tu cuenta",
    subject: "Asunto",
    email: "Correo",
    question: "Pregunta",
    actions: "Acciones",
  },
} satisfies Translation<Messages["letters"]>;
