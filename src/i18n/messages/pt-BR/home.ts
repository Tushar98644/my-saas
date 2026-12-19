import type { Messages } from "..";
import type { Translation } from "../../types";

// The buyer questions llms-full.txt answers for the home page, in Brazilian Portuguese.
export default {
  faq: {
    items: {
      matches: {
        question: "O Otto encontra vagas que combinam com meu currículo?",
        answer:
          "Sim. Todo dia o Otto lê as vagas abertas nas páginas de carreira das empresas e em fontes públicas de vagas e compara cada uma com o seu currículo. Elas chegam uma por vez, como cartões: deslize para a direita para salvar uma vaga e para a esquerda para pular, e o Otto pergunta o motivo para aprender o que você não quer. O Free mostra suas {matches} vagas mais próximas por dia; o {pro} mostra todas.",
      },
      apply: {
        question: "O Otto se candidata às vagas por mim?",
        answer:
          "Não, de propósito. No {pro}, o Otto preenche a candidatura com o seu currículo no próprio formulário da vaga e escreve rascunhos de respostas às perguntas. Você confere tudo e clica em Enviar, então nada é enviado sem você ler.",
      },
      free: {
        question: "Baixar é grátis mesmo?",
        answer:
          "Sim. Editar, as verificações do recrutador e os downloads em PDF são grátis, sem paywall no último passo, e o Free inclui {fixes} ajustes de linha e {tailors} versões personalizadas por mês com o Otto. O Pro soma todos os links de candidatura, o resto da ajuda de IA do Otto, mais formatos, mais currículos e downloads em Word.",
      },
      ats: {
        question: "O que é um ATS?",
        answer:
          "Um sistema de rastreamento de candidatos (applicant tracking system): o software que a maioria dos empregadores usa para receber e organizar candidaturas. Ele lê o texto do seu arquivo, e layouts elaborados podem embaralhar esse texto. O Otto mostra exatamente o que ele lê.",
      },
      invent: {
        question: "O Otto vai inventar coisas no meu currículo?",
        answer:
          "Não. O Otto pede fatos, como números e resultados, e só usa o que você conta para ele. Você revisa cada mudança antes de ela entrar no seu currículo.",
      },
      talk: {
        question: "Posso falar em vez de digitar?",
        answer:
          "Sim. As caixas onde você escreve para o Otto têm um microfone, inclusive nas perguntas do Otto quando ele ajusta uma linha. Aperte e fale, depois aperte de novo quando terminar. Funciona em qualquer navegador moderno. Em alguns navegadores, como Brave e Firefox, você precisa estar logado. O Otto guarda só o texto.",
      },
      account: {
        question: "Preciso de uma conta?",
        answer:
          "Não para revisar, editar ou baixar. Os backups, os {fixes} ajustes de linha e as {tailors} versões personalizadas por mês do Otto precisam de uma conta grátis: entre com o Google ou com um código de 6 dígitos enviado por e-mail, sem senha. O resto da ajuda de IA do Otto e a lista completa de vagas compatíveis (o Free mostra as {matches} mais próximas) vêm com o {pro}. {trialHeadline}: {trialSentence}",
      },
      data: {
        question: "Onde meus dados ficam guardados?",
        answer:
          "Seus currículos ficam salvos no seu navegador. Se você entrar na sua conta, também guardamos um backup para você abri-los em qualquer dispositivo. Lemos os arquivos enviados para extrair o texto e depois os descartamos. Os detalhes estão na nossa <link>política de privacidade</link>.",
      },
      cancel: {
        question: "Posso cancelar quando quiser?",
        answer:
          "Sim. Cancele seu plano na página da sua conta quando quiser. Você continua com ele até o fim do período que pagou, e não é cobrado de novo.",
      },
      anyJob: {
        question: "Funciona para qualquer vaga?",
        answer:
          "Sim, do primeiro emprego a cargos de nível sênior, em qualquer área. A personalização funciona com qualquer vaga que você colar. O Otto lê melhor currículos escritos em inglês. Os <link>exemplos de currículo</link> mostram {count} cargos, de recém-formados a vendas.",
      },
    },
  },
} satisfies Translation<Messages["home"]>;
