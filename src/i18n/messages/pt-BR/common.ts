import type { Messages } from "..";
import type { Translation } from "../../types";

// Words shared by every page, in Brazilian Portuguese.
export default {
  skipToContent: "Pular para o conteúdo",
  otto: "Otto, a lontra",
  video: { play: "Reproduzir", pause: "Pausar" },
  brand: {
    tagline: "Toda a sua busca de emprego, em um só lugar.",
    description:
      "O Otto encontra todo dia vagas que combinam com seu currículo. A extensão dele para Chrome mostra sua compatibilidade em qualquer vaga e preenche a candidatura para você revisar e enviar.",
  },
  toast: { region: "Notificações", dismiss: "Dispensar" },
} satisfies Translation<Messages["common"]>;
