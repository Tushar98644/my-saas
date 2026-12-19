import type { Messages } from "..";
import type { Translation } from "../../types";

// The sign-in page around the form, in Brazilian Portuguese.
export default {
  title: "Entre ou comece grátis",
  note: "Use o Google, ou enviamos um código de 6 dígitos por e-mail. Sem senha para lembrar.",
  alertTitle: "Entre para ativar seu alerta",
  alertNote:
    "Suas escolhas ficam guardadas. Você volta à sua busca, e o alerta é salvo na sua conta.",
  heading: "O que você tem com uma conta grátis",
  get: {
    save: "Salvar seu currículo e editar em qualquer computador",
    fit: "Ver as {count} vagas abertas que mais combinam com ele",
    tailor: "Personalizá-lo para {count} vagas por mês",
    track: "Acompanhar cada vaga a que você se candidata",
    email: "Receber às segundas um e-mail com as novas vagas que combinam com você, se quiser",
  },
} satisfies Translation<Messages["boardSignIn"]>;
