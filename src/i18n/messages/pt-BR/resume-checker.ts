import type { Messages } from "..";
import type { Translation } from "../../types";

// The free resume checker page and its tool, in Brazilian Portuguese (você); each check's own words are in file-checks.ts.
export default {
  meta: {
    title: "Verificador de currículo grátis: o que o software vê",
    description:
      "Envie seu currículo em PDF ou Word e veja o texto que o software de recrutamento lê e quais verificações passam ou falham. Sem conta, sem e-mail.",
  },
  toolName: "Verificador de currículo do {brand}",
  eyebrow: "Grátis. Sem conta, sem e-mail",
  title: "Verificador de currículo grátis:",
  titleEm: "veja como o software de recrutamento lê seu arquivo",
  intro:
    "Envie seu currículo em PDF ou Word. O verificador tira o texto dele do jeito que a maioria dos softwares de recrutamento faz e roda {count} verificações no arquivo. Cada uma passa, pode melhorar ou precisa de ajuste. Sem nota única.",
  tool: {
    label: "Escolha o arquivo do seu currículo para verificar",
    drop: "Solte seu currículo aqui ou clique para escolher",
    formats: "PDF ou Word (.docx), até {size} e {pages} páginas",
    reading: "Verificando {name}…",
    kept: "Seu arquivo vai para o nosso servidor para o texto ser lido, é verificado com regras fixas, sem IA, e depois é descartado. Não o armazenamos.",
    failed: "Algo deu errado ao verificar esse arquivo. Tente de novo em um minuto.",
    limited: "Você já usou as verificações grátis de hoje",
    report: {
      title: "O que o software de recrutamento vê em {name}",
      again: "Verificar outro arquivo",
    },
    builder: {
      title: "Corrija o que o verificador encontrou",
      body: "O estúdio grátis lê este arquivo e mostra estas verificações ao lado do seu currículo. Ajuste linhas à mão ou com o Otto ({fixes} ajustes de linha grátis por mês) e depois baixe um PDF limpo. Ele também mostra vagas abertas que combinam com este currículo, sem conta.",
      cta: "Corrigir no estúdio",
      failed: "O estúdio não abriu. Confira sua conexão e tente de novo.",
    },
  },
  checks: {
    title: "O que o verificador olha",
    intro:
      "{count} verificações no próprio arquivo, as mesmas que o estúdio faz a cada envio. Cada uma diz o que encontrou e como corrigir.",
  },
  faqTitle: "Perguntas sobre o verificador",
  faq: {
    looksAt: {
      question: "O que o verificador olha?",
      answer:
        "O próprio arquivo: se o software de recrutamento consegue tirar o texto, se encontra seu e-mail e telefone no texto principal, e não só no cabeçalho ou rodapé, se há títulos de seção claros e se colunas, tabelas, caixas de texto, imagens ou caracteres de ícone atrapalham. Ele também olha o formato das datas, o tamanho e os marcadores.",
    },
    noScore: {
      question: "Por que não há uma nota?",
      answer:
        "Um único número diria mais do que uma verificação de arquivo sabe. Cada sistema de recrutamento lê e classifica currículos do seu jeito, então o verificador mostra cada verificação e o texto que tirou, e deixa o julgamento com você. Para uma pontuação de compatibilidade de 0 a 100 contra uma vaga, com cada ponto à mostra, use a verificação de compatibilidade grátis.",
    },
    readText: {
      question: "O que é “O que o software lê”?",
      answer:
        "O texto que o verificador tirou do seu arquivo, linha por linha, na ordem em que leu. A maioria dos sistemas de recrutamento tira o texto de um jeito bem parecido, embora os sistemas reais variem um pouco. Se algo falta ali ou está fora de ordem, vale a pena corrigir.",
    },
    stored: {
      question: "Meu arquivo fica guardado?",
      answer:
        "Não. Seu arquivo vai para o nosso servidor para o texto ser lido, é verificado com regras fixas, sem IA, e depois é descartado. Só anotamos dados como o tamanho e o número de páginas, para manter o serviço funcionando. Você não precisa de conta nem de e-mail.",
    },
    free: {
      question: "É grátis mesmo?",
      answer:
        "Sim. Sem conta, sem e-mail e sem cartão. Para continuar grátis para todos, um dispositivo pode verificar até {checks} arquivos por dia.",
    },
    files: {
      question: "Quais arquivos ele lê?",
      answer:
        "Arquivos PDF e Word (.docx) de até {size} e {pages} páginas. Um PDF escaneado ou uma foto de currículo não tem texto que o software de recrutamento consiga ler, e o verificador avisa.",
    },
    jobMatch: {
      question: "Ele compara meu currículo com uma vaga?",
      answer:
        "Não, este verifica o arquivo. Para ver quais habilidades uma vaga cita e quais seu currículo mostra, use a <link>verificação de compatibilidade</link> grátis.",
    },
    next: {
      question: "O que acontece depois da verificação?",
      answer:
        "Nada, a menos que você queira. “Corrigir no estúdio” abre o estúdio grátis com seu arquivo, onde você ajusta linhas à mão ou com o Otto e baixa um PDF limpo. O Otto também encontra todo dia vagas que combinam com seu currículo. Veja <link>o que o Pro inclui</link>.",
    },
  },
  closing: {
    otto: "Otto, a lontra, lendo um currículo",
    title: "Currículo pronto? Encontre vagas que combinem.",
    cta: "Ver vagas que combinam com seu currículo",
    note: "O Otto encontra todo dia vagas que combinam com seu currículo.",
  },
} satisfies Translation<Messages["resumeChecker"]>;
