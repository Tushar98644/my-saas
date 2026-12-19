import type { Messages } from "..";
import type { Translation } from "../../types";

// The sign-in page around the form, in Spanish.
export default {
  title: "Ingresa o empieza gratis",
  note: "Usa Google, o te enviamos por correo un código de 6 dígitos. Sin contraseñas que recordar.",
  alertTitle: "Ingresa para activar tu alerta",
  alertNote:
    "Tus opciones se conservan. Vuelves a tu búsqueda y la alerta queda guardada en tu cuenta.",
  heading: "Lo que tienes con una cuenta gratis",
  get: {
    save: "Guardar tu currículum y editarlo en cualquier computadora",
    fit: "Ver los {count} empleos abiertos que mejor encajan con él",
    tailor: "Adaptarlo a {count} empleos al mes",
    track: "Llevar la cuenta de cada empleo al que te postulas",
    email: "Recibir los lunes un correo con los empleos nuevos que encajan contigo, si quieres",
  },
} satisfies Translation<Messages["boardSignIn"]>;
