import type { Messages } from "..";
import type { Translation } from "../../types";

// The Chrome extension's page, in Brazilian Portuguese.
export default {
  h1: "Candidate-se no site da empresa. O Otto preenche o formulário.",
  lede: "O Otto para Chrome compara cada vaga com seu currículo, bem onde você a lê. Com o Pro, ele preenche a candidatura e anexa seu currículo. Você confere cada resposta e clica em enviar.",
  add: "Adicionar ao Chrome, grátis",
  seeHow: "Ver como funciona",
  needs: "Precisa de uma conta grátis do Otto Sensei. Em 9 idiomas.",
  again: "Ver de novo",
  how: "Como funciona a candidatura",
  steps: {
    open: {
      title: "Abra uma vaga",
      text: "Em um site de vagas ou na página de carreiras de uma empresa. O selo do Otto mostra sua compatibilidade, sem nenhum clique.",
    },
    fill: {
      title: "Clique em Preencher com o Otto",
      text: "Ele preenche o formulário com seu currículo e suas respostas salvas, e anexa a cópia personalizada para aquela vaga.",
    },
    check: {
      title: "Confira e envie",
      text: "Você pode editar cada resposta. O Otto nunca envia uma candidatura por você.",
    },
  },
  does: "O que ela faz",
  free: "Grátis",
  pro: "Pro",
  features: {
    match: {
      title: "Sua compatibilidade em cada vaga",
      text: "Quantas das habilidades da vaga seu currículo mostra, como “7 de 9 habilidades encontradas”, e quais faltam.",
    },
    rights: {
      title: "Se você pode aceitar a vaga",
      text: "Uma linha clara sobre permissão de trabalho, como “Exige autorização de trabalho nos EUA”, antes de você gastar tempo.",
    },
    save: {
      title: "Salve a vaga",
      text: "Um clique coloca a vaga no seu quadro do Otto com uma cópia do anúncio, porque os anúncios saem do ar.",
    },
    fill: {
      title: "Preencher com o Otto",
      text: "Preenche os formulários com seu currículo e as respostas que você salvou, e anexa seu currículo.",
    },
    draft: {
      title: "Escrever com o Otto",
      text: "Escreve uma primeira resposta para cada pergunta aberta com base no seu currículo. Você edita antes de enviar.",
    },
    private: {
      title: "Privado por padrão",
      text: "A comparação roda no seu computador. Verificar uma vaga não envia nada a lugar nenhum; só Salvar e Preencher se conectam à sua conta.",
    },
  },
  end: {
    title: "Encontre a vaga aqui. Candidate-se lá, mais rápido.",
    text: "Veja todas as vagas abertas no Otto e deixe a extensão cuidar do formulário no site da empresa.",
  },
  browse: "Ver vagas",
} satisfies Translation<Messages["boardExtension"]>;
