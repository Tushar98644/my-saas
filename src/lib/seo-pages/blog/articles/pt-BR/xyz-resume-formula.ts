import { PLANS } from "@/config/plans";
import { SEO_PATHS, blogPath, examplePath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "xyz-resume-formula",
  title: "Fórmula XYZ no currículo: 30 exemplos por profissão",
  crumb: "Fórmula XYZ no currículo",
  description:
    "A fórmula XYZ do Google para o currículo, “conquistei X, medido por Y, fazendo Z”, com modelo para preencher e 30 exemplos de varejo, enfermagem e mais.",
  topic: "Currículo",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "A fórmula XYZ transforma uma atribuição em um resultado: “Conquistei [X], medido por [Y], fazendo [Z]”. X é o que você conseguiu, Y é o número ou a prova, e Z é como você fez. Abaixo você encontra uma versão para preencher, uma forma mais curta e 30 exemplos de seis tipos de profissão.",
  top: {
    kind: "template",
    title: "O modelo XYZ para preencher",
    intro:
      "Preencha os colchetes para uma linha do seu currículo e leia em voz alta. Se ocupar mais de duas linhas na página, use a forma curta mais abaixo.",
    parts: [
      {
        label: "X: o resultado",
        hint: "O que mudou graças a você",
        text: "[verbo de ação no passado] [o que você melhorou, construiu, corrigiu ou entregou]",
      },
      {
        label: "Y: a medida",
        hint: "Um número, ou a escala se você não tiver número",
        text: "[quanto, quantos, em quanto tempo ou para quem: “para 40 clientes por dia”, “de 5 dias para 2”]",
      },
      {
        label: "Z: como você fez",
        hint: "A habilidade ou a ação que importa para a vaga",
        text: "[gerúndio + o que você fez de fato, citando uma ferramenta ou um método do anúncio se fizer sentido]",
      },
    ],
  },
  sections: [
    {
      id: "where-it-came-from",
      title: "De onde vem a fórmula XYZ",
      blocks: [
        {
          type: "p",
          text: "A fórmula é atribuída a Laszlo Bock, ex-líder de pessoas do Google, que a compartilhou como dica para escrever um currículo melhor ([Inc.](https://www.inc.com/bill-murphy-jr/google-recruiters-say-these-5-resume-tips-including-x-y-z-formula-will-improve-your-odds-of-getting-hired-at-google.html)). Em uma entrevista ao The New York Times, ele a formulou como “I accomplished X, relative to Y, by doing Z” (conquistei X, em relação a Y, fazendo Z) ([Government Executive](https://www.govexec.com/management/2016/03/google-just-revealed-incredibly-simple-formula-killer-resumes/126536/)).",
        },
        {
          type: "p",
          text: "Não é uma regra só para o Google. Serve para qualquer profissão porque obriga você a dizer as três coisas que quem lê uma linha procura: o que você fez, quão bem e como.",
        },
      ],
    },
    {
      id: "how-to-write-one",
      title: "Como escrever uma linha XYZ",
      blocks: [
        {
          type: "ol",
          items: [
            "**Comece por uma atribuição.** Pegue uma linha simples do seu currículo, como “Atendimento de reclamações de clientes”.",
            "**Pergunte “e daí?”.** O que melhorou porque foi você que fez? Menos reclamações, respostas mais rápidas, um cliente mais satisfeito. Isso é o X.",
            "**Encontre a medida.** Uma contagem, um prazo, dinheiro, uma nota ou a escala (quantas pessoas, com que frequência). Isso é o Y.",
            "**Diga o como.** A ação ou a habilidade por trás, de preferência uma que o anúncio pede. Isso é o Z.",
            "**Mude a ordem se soar melhor.** As partes podem vir em qualquer ordem. Muitas linhas ficam melhores com o resultado e o como juntos: “Reduzi os pedidos de reembolso em um terço reescrevendo os e-mails de confirmação de pedido”.",
          ],
        },
        {
          type: "note",
          text: "Todos os exemplos abaixo são inventados, para mostrar a forma. Use os seus próprios números reais; nunca invente um.",
        },
      ],
    },
    {
      id: "retail-examples",
      title: "Exemplos de varejo",
      blocks: [
        {
          type: "ul",
          items: [
            "Aumentei as vendas adicionais no caixa de cerca de 15 para 25 por dia oferecendo pilhas e capas em cada compra de eletrônicos.",
            "Reduzi as filas do caixa no fim de semana para menos de 5 minutos treinando 4 pessoas do estoque para abrir um segundo caixa.",
            "Reduzi as perdas do corredor de cosméticos em cerca de 1.200 dólares por trimestre colocando os itens de maior valor à vista do balcão.",
            "Terminei o inventário mensal em 2 noites em vez de 3 dividindo a loja em zonas e designando um leitor de código de barras por zona.",
            "Tive a melhor nota da loja na pesquisa de satisfação por 3 meses seguidos cumprimentando cada cliente no primeiro minuto depois de entrar no setor.",
          ],
        },
      ],
    },
    {
      id: "nursing-examples",
      title: "Exemplos de enfermagem",
      blocks: [
        {
          type: "ul",
          items: [
            "Reduzi o tempo da passagem de plantão de cerca de 40 para 25 minutos implantando uma folha de passagem de uma página à beira do leito em uma unidade cirúrgica de 30 leitos.",
            "Reduzi as quedas de pacientes na unidade de 6 para 2 por trimestre liderando rondas a cada hora e checagens de alarme de leito em pacientes de alto risco.",
            "Treinei 12 enfermeiros recém-formados no primeiro ano do programa de mentoria da unidade criando com a educadora uma lista de competências de 6 semanas.",
            "Passei de concluir a orientação de alta com a maioria dos pacientes para concluí-la com todos acrescentando uma etapa de verificação do que foi aprendido ao checklist de alta.",
            "Identifiquei 3 erros de medicação antes da administração em um ano conferindo à beira do leito os medicamentos de alto risco com a prescrição.",
          ],
        },
      ],
    },
    {
      id: "teaching-examples",
      title: "Exemplos de docência",
      blocks: [
        {
          type: "ul",
          items: [
            "Passei de cerca de metade para dois terços dos meus alunos do ensino fundamental lendo no nível da série em um ano organizando grupos pequenos de leitura três vezes por semana.",
            "Reduzi em mais ou menos um terço as tarefas não entregues em duas turmas de álgebra publicando listas semanais e escrevendo para as famílias toda sexta-feira.",
            "Criei uma unidade de 10 aulas sobre ciência do clima que hoje é usada pelos 4 professores de ciências do departamento.",
            "Fiz o clube de robótica do contraturno crescer de 8 para 30 alunos inscrevendo a escola em uma competição regional e recrutando membros no intervalo.",
            "Migrei as notas do departamento para um diário de classe online compartilhado em um trimestre treinando 9 professores em duas sessões à tarde.",
          ],
        },
      ],
    },
    {
      id: "customer-support-examples",
      title: "Exemplos de atendimento ao cliente",
      blocks: [
        {
          type: "ul",
          items: [
            "Reduzi o tempo de primeira resposta a chamados por e-mail de 9 horas para 2 criando respostas prontas para as 20 perguntas mais frequentes.",
            "Reduzi os chamados de cobrança em cerca de 150 por mês escrevendo 12 artigos da central de ajuda sobre faturas e reembolsos.",
            "Mantive uma satisfação do cliente de 4,8 de 5 em mais de 2.000 chats acompanhando cada chat não resolvido em menos de um dia.",
            "Retive em um trimestre 8 contas que tinham pedido cancelamento oferecendo uma chamada de configuração e resolvendo os problemas de implantação.",
            "Reduzi o treinamento de novos atendentes de 4 semanas para 2 gravando uma biblioteca de casos reais explicados passo a passo.",
          ],
        },
        {
          type: "p",
          text: `Para um currículo completo de suporte, veja o [exemplo de currículo de atendimento ao cliente](${examplePath("customer-support")}).`,
        },
      ],
    },
    {
      id: "hospitality-examples",
      title: "Exemplos de hotelaria e restaurantes",
      blocks: [
        {
          type: "ul",
          items: [
            "Aumentei a nota das avaliações online do hotel de 4,1 para 4,5 em um ano respondendo a cada avaliação e resolvendo com a governança as 3 reclamações mais repetidas.",
            "Reduzi o tempo de espera dos pedidos na cozinha nas noites de sexta de 22 para 15 minutos reorganizando a linha em estações de preparo e de montagem.",
            "Diminuí o desperdício semanal de comida em cerca de 300 dólares passando a níveis de estoque diários e à etiquetagem de primeiro que entra, primeiro que sai.",
            "Fechei 14 eventos privados em uma temporada criando um cardápio de eventos simples e respondendo a cada consulta no mesmo dia.",
            "Treinei 10 pessoas novas do salão em um verão escrevendo um guia de cardápio e vinhos de 2 páginas e formando uma dupla de cada uma com alguém experiente.",
          ],
        },
      ],
    },
    {
      id: "software-and-data-examples",
      title: "Exemplos de software e dados",
      blocks: [
        {
          type: "ul",
          items: [
            "Reduzi o tempo de carregamento da página de checkout de 3,2 para 1,4 segundo com carregamento sob demanda de imagens e removendo dois scripts sem uso.",
            "Eliminei as cobranças duplicadas durante as quedas do sistema de pagamentos levando as novas tentativas para uma fila com chaves de idempotência.",
            "Economizei cerca de 6 horas por semana do time de analytics substituindo um relatório manual no Excel por um painel agendado com SQL e Looker.",
            "Passei de várias cargas noturnas de dados com falha por mês para nenhuma em um trimestre adicionando ao pipeline checagens de contagem de linhas e alertas.",
            "Lancei o modo offline do app 2 semanas antes do previsto dividindo o trabalho em 5 versões pequenas atrás de feature flags.",
          ],
        },
        {
          type: "p",
          text: `Veja exemplos completos de [engenheiro de software](${examplePath("software-engineer")}) e de [analista de dados](${examplePath("data-analyst")}).`,
        },
      ],
    },
    {
      id: "short-form",
      title: "Quando a XYZ fica longa demais: a forma curta",
      blocks: [
        {
          type: "p",
          text: "Uma linha XYZ completa pode ocupar três linhas na página. Quando isso acontecer, fique com o resultado e a medida, e reduza o como a poucas palavras:",
        },
        {
          type: "example",
          title: "Completa e curta",
          context: "A mesma linha inventada, de dois jeitos",
          text: "Completa: Reduzi o tempo de primeira resposta a chamados por e-mail de 9 horas para 2 criando respostas prontas para as 20 perguntas mais frequentes e enviando os chamados de cobrança para uma fila separada. Curta: Reduzi o tempo de primeira resposta de 9 horas para 2 com respostas prontas e triagem de chamados.",
          why: "A forma curta mantém o número e o método, que é o que procura quem lê na diagonal, e tira o detalhe que você pode explicar na entrevista de emprego.",
        },
      ],
    },
    {
      id: "xyz-vs-star-vs-car",
      title: "XYZ, STAR e CAR",
      blocks: [
        {
          type: "table",
          caption: "Três fórmulas e para que serve cada uma",
          head: ["Fórmula", "Partes", "Melhor para"],
          rows: [
            ["XYZ", "Resultado, medida, como", "Linhas do currículo"],
            [
              "CAR",
              "Desafio (challenge), ação, resultado",
              "Linhas do currículo com um problema que vale citar",
            ],
            ["STAR", "Situação, tarefa, ação, resultado", "Respostas faladas em uma entrevista"],
          ],
        },
        {
          type: "p",
          text: "Todas dizem a mesma coisa de jeitos diferentes: o que você fez e o que resultou disso. A XYZ é a mais compacta, por isso cabe em uma linha. A STAR deixa espaço para o contexto, por isso cabe em uma resposta de entrevista.",
        },
      ],
    },
    {
      id: "no-number",
      title: "Não tem um número para usar?",
      blocks: [
        {
          type: "p",
          text: `Nem toda profissão tem um painel de métricas. E pode ser a escala em vez de um resultado: quantas pessoas você atendeu, com que frequência, de que tamanho era o orçamento, quantas unidades. “Dei suporte a 30 professores” ou “em um restaurante com capacidade para 120 pessoas” dão uma ideia do tamanho. Estimativas valem se você deixar claro (“cerca de”, “aproximadamente”) e puder explicar de onde vêm. Para mais formas de encontrar um número, veja [como quantificar resultados no currículo sem números](${blogPath("quantify-resume-without-numbers")}).`,
        },
      ],
    },
    {
      id: "test-your-lines",
      title: "Teste as suas linhas",
      blocks: [
        {
          type: "tool",
          tool: "bulletChecker",
          text: "Cole as suas linhas no verificador de tópicos gratuito. Ele marca as que começam fracas, não dizem o resultado ou usam frases feitas, para você saber quais precisam da fórmula XYZ.",
        },
        {
          type: "p",
          text: `Com uma conta gratuita do Otto, você também tem ${PLANS.free.limits.fix} melhorias de linha com IA por mês no [criador de currículo](${SEO_PATHS.resumeBuilder}). Para entender por que linhas focadas em resultado importam quando ninguém responde, leia [por que não me chamam para entrevistas?](${blogPath("why-am-i-not-getting-interviews")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "O que é a fórmula XYZ do currículo?",
      answer:
        "É um padrão para uma linha do currículo: “Conquistei [X], medido por [Y], fazendo [Z]”. X é o resultado, Y é o número ou a prova, e Z é a ação ou a habilidade por trás.",
    },
    {
      question: "Quem criou a fórmula XYZ?",
      answer:
        "Ela é atribuída a Laszlo Bock, ex-líder de pessoas do Google, que a compartilhou como dica de currículo e a descreveu em uma entrevista ao The New York Times como “I accomplished X, relative to Y, by doing Z”.",
    },
    {
      question: "Todas as linhas precisam seguir a fórmula XYZ?",
      answer:
        "Não. Use nas suas linhas mais fortes, principalmente nas duas ou três primeiras de cada emprego. Em volta delas cabem algumas linhas curtas sobre escopo ou ferramentas.",
    },
    {
      question: "A fórmula XYZ serve para um currículo em inglês?",
      answer:
        "Sim. Funciona do mesmo jeito em um currículo em português e em um resume em inglês; o que costuma mudar é o tamanho, os nomes das seções e o costume sobre foto e dados pessoais, que no Brasil em geral ficam de fora.",
    },
    {
      question: "E se os meus resultados foram trabalho em equipe?",
      answer:
        "Diga isso e cite a sua parte: “Ajudei a reduzir o tempo de espera na cozinha de 22 para 15 minutos redesenhando com o chef a disposição da estação de preparo”. Assumir sozinho o resultado de uma equipe é fácil de perceber em uma entrevista.",
    },
  ],
  tools: ["bulletChecker", "aiResumeCheck", "jobMatch"],
  related: [
    "quantify-resume-without-numbers",
    "resume-for-ai-screening",
    "why-am-i-not-getting-interviews",
  ],
};

export default article;
