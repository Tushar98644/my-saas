// La página "Acerca de" (/about) en español: src/i18n/messages/en/about.ts.
export default {
  meta: {
    title: "Acerca de Otto Sensei: quién lo hace y cómo se financia",
    description:
      "Otto Sensei lo hace Tushar, su fundador. Qué hace Otto, qué no hace nunca, cómo se financia con los planes {pro}, y cómo escribirnos por correo.",
  },
  crumb: "Acerca de",
  eyebrow: "Acerca de",
  title: "Quién hace",
  titleEm: "{brand}",
  intro:
    "Otto Sensei lo hace Tushar, su fundador. Otto busca empleos que encajan con tu currículum, te muestra lo que el software de selección no verá y adapta tu currículum a cada empleo. Tú siempre pulsas Enviar.",
  does: {
    title: "Qué hace Otto",
    items: {
      jobs: "Cada día busca vacantes abiertas en las páginas de empleo de las empresas y en bolsas públicas, y las compara con tu currículum.",
      check:
        "Te muestra el texto que el software de selección extrae de tu currículum y qué revisiones del archivo pasan o fallan.",
      tailor:
        "Adapta tu currículum a una oferta de empleo y redacta la carta de presentación para ella.",
      fill: "Con {pro}, Otto para Chrome rellena el formulario de la solicitud con tu currículum, para que lo revises.",
    },
  },
  doesnt: {
    title: "Lo que Otto nunca hace",
    items: {
      apply:
        "Nunca se postula por ti. Otto rellena formularios y redacta notas; nada se envía hasta que pulsas Enviar.",
      numbers: "No inventa cifras. Cuando una línea necesita una, Otto te pide la real.",
      keep: "No guarda el archivo de una revisión gratis. La revisión lee tu archivo y luego lo borra. Tu currículum solo se guarda cuando lo guardas en una cuenta.",
    },
  },
  free: {
    title: "Revisiones gratis, sin cuenta",
    text: "La revisión del currículum y la verificación de compatibilidad son gratis y no piden cuenta, ni correo, ni tarjeta.",
  },
  paid: {
    title: "Cómo se financia Otto",
    text: "Con las personas que eligen {pro}. No hay anuncios, y no vendemos tus datos ni los compartimos con fines publicitarios. <link>Mira los planes</link> o lee <link>la política de privacidad</link>.",
  },
  contact: {
    title: "Contacto",
    text: "Preguntas, errores o ideas: escribe a <link>{email}</link>.",
  },
  founderAlt: "Tushar, el fundador de Otto Sensei",
  action: "Añadir mi currículum",
  closing: {
    title: "Mira cómo lee tu currículum el software de selección",
    otto: "Otto leyendo un currículum",
    note: "Gratis, sin cuenta.",
  },
} as const;
