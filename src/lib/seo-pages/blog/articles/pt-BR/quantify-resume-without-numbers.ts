import { PLANS } from "@/config/plans";
import { SEO_PATHS, blogPath, examplePath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "quantify-resume-without-numbers",
  title: "Como quantificar resultados no currículo sem números",
  crumb: "Quantificar resultados no CV",
  description:
    "Sem metas nem KPIs? Como quantificar resultados no currículo: o que contar em seis profissões, estimativas honestas, exemplos e um verificador grátis.",
  topic: "Currículo",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Todo guia de currículo diz “coloque números”, um conselho fácil para quem trabalha com vendas. Se ninguém entrega um relatório para você, os números continuam lá: quantas pessoas você atendeu, com que frequência, de que tamanho, em quanto tempo. Aqui está onde encontrá-los e o que escrever quando realmente não há nenhum.",
  top: {
    kind: "checklist",
    title: "Cinco tipos de número que você já tem",
    intro:
      "Repasse o seu último emprego com estas cinco perguntas. Anote todas as respostas, mesmo que aproximadas, antes de escrever uma única linha.",
    items: [
      "Quantos: pessoas atendidas, chamados fechados, itens repostos, alunos, pacientes, processos tratados.",
      "Com que frequência: por turno, por dia, por semana, a cada trimestre.",
      "De que tamanho: orçamento, tamanho da turma ou da equipe, tamanho da loja, número de unidades, tamanho de uma lista ou base de dados.",
      "Em quanto tempo: prazos de entrega, tempo economizado, prazos cumpridos, a rapidez com que deram mais responsabilidade a você.",
      "Posição ou escolha: melhor vendedor de uma equipe de 12, escolhido para treinar os novos, chamado de novo para uma segunda temporada.",
    ],
  },
  sections: [
    {
      id: "number-finder",
      title: "Localizador de números: o que contar em seis profissões",
      blocks: [
        {
          type: "p",
          text: "Encontre a sua profissão, ou a mais parecida, e veja o que normalmente dá para contar. As linhas de exemplo são inventadas, para mostrar a forma.",
        },
        {
          type: "table",
          caption: "O que você pode contar, por profissão",
          head: ["Profissão", "O que você pode contar", "Linha de exemplo (inventada)"],
          rows: [
            [
              "Varejo",
              "Clientes por turno, caixa do dia, itens repostos, trocas e devoluções, tamanho da equipe",
              "Atendi cerca de 120 clientes por turno no caixa mais movimentado da loja",
            ],
            [
              "Enfermagem",
              "Pacientes por plantão, leitos da unidade, admissões, enfermeiros novos acompanhados",
              "Atendi 5 ou 6 pacientes por plantão em uma unidade de clínica médica e cirúrgica de 32 leitos",
            ],
            [
              "Docência",
              "Alunos, turmas, séries, reuniões com famílias, projetos organizados",
              "Dei aulas de biologia para 4 turmas do ensino médio, cerca de 110 alunos por ano",
            ],
            [
              "Atendimento ao cliente",
              "Chamados por dia, canais, tempo de resposta, artigos de ajuda escritos",
              "Fechei cerca de 40 chamados por dia por chat e e-mail para 2 produtos",
            ],
            [
              "Restaurantes e hotelaria",
              "Clientes por noite, mesas, eventos, pessoas treinadas",
              "Servi de 60 a 80 clientes por noite em um restaurante com capacidade para 90 pessoas",
            ],
            [
              "Software",
              "Usuários, requisições, tempo de build ou de carregamento, incidentes, serviços sob a sua responsabilidade",
              "Reduzi o build noturno de cerca de 40 para 15 minutos para uma equipe de 20 engenheiros",
            ],
          ],
        },
      ],
    },
    {
      id: "ranges-and-estimates",
      title: "Faixas e estimativas honestas valem",
      blocks: [
        {
          type: "p",
          text: "Você não precisa de um relatório para usar um número. Precisa conseguir explicá-lo. “Cerca de 40 chamados por dia” é honesto se esse era um dia normal. Faixas (“5 ou 6 pacientes”), números redondos (“cerca de 300 seguidores”) e mínimos (“mais de 200 eventos”) funcionam.",
        },
        {
          type: "p",
          text: "**O teste da entrevista de emprego:** se alguém perguntasse “de onde vem esse número?”, você conseguiria responder em uma frase? “Eu costumava ficar com cinco ou seis pacientes, mais no plantão noturno” passa no teste. Um número que você não consegue explicar não entra no currículo.",
        },
      ],
    },
    {
      id: "before-and-after",
      title: "Linhas antes e depois",
      blocks: [
        {
          type: "note",
          text: "Estas linhas são inventadas. Use para ver a forma e depois coloque os seus próprios números reais.",
        },
        {
          type: "example",
          title: "Varejo",
          context: "Vendedor de loja",
          text: "Antes: Responsável por atender os clientes e manter a loja organizada. Depois: Atendi cerca de 120 clientes por turno e reorganizei 6 corredores toda semana antes da chegada da mercadoria nova.",
          why: "“Responsável por” vira o que você fez, com quantos e com que frequência.",
        },
        {
          type: "example",
          title: "Assistente administrativo",
          context: "Apoio de escritório",
          text: "Antes: Gestão de agendas de diretores. Depois: Gerenciei as agendas de 3 diretores e organizei cerca de 25 reuniões por semana em 2 fusos horários.",
          why: "A tarefa é a mesma; o alcance é o que a torna real.",
        },
        {
          type: "example",
          title: "Docência",
          context: "Professor do ensino médio",
          text: "Antes: Coordenei um clube no contraturno. Depois: Criei um clube de programação no contraturno que passou de 6 para 22 alunos no primeiro ano.",
          why: "Um número de antes e outro de depois mostram crescimento sem precisar de notas de prova.",
        },
        {
          type: "example",
          title: "Atendimento ao cliente",
          context: "Analista de suporte",
          text: "Antes: Redação de artigos de ajuda. Depois: Escrevi 12 artigos de ajuda sobre cobrança que a equipe agora coloca nas respostas em vez de escrever tudo de novo.",
          why: "Quantos, mais quem usa o seu trabalho, substitui um número que você não tem.",
        },
      ],
    },
    {
      id: "no-number",
      title: "Quando realmente não há número",
      blocks: [
        {
          type: "p",
          text: "Tem trabalho que não se conta bem. Mesmo assim, você pode deixar uma linha concreta com um destes recursos:",
        },
        {
          type: "ul",
          items: [
            "**Alcance:** quem ou o que foi atingido. “para os 4 escritórios regionais”, “para a escola inteira”.",
            "**Quem usou:** “um checklist que hoje toda pessoa nova recebe no primeiro dia”.",
            "**Antes e depois:** “troquei a lista de reservas em papel por um formulário compartilhado, e ninguém mais reservou a mesma sala duas vezes”.",
            "**Reconhecimento ou escolha:** “escolhido para treinar os novos funcionários”, “citado no relatório trimestral de opiniões de clientes”.",
            "**Primeiras vezes:** “a primeira pessoa da equipe a…”, “montei o primeiro ponto de retirada de pedidos online da loja”.",
          ],
        },
      ],
    },
    {
      id: "words-that-hide",
      title: "Palavras que escondem o que você fez",
      blocks: [
        {
          type: "p",
          text: "A falta de um número costuma denunciar um verbo vago. Estas expressões descrevem um cargo, não uma ação, então não há nada para contar:",
        },
        {
          type: "table",
          caption: "Começos vagos e o que escrever no lugar",
          head: ["Em vez de", "Diga o que você realmente fez"],
          rows: [
            [
              "Responsável pelas escalas",
              "Organizei os turnos de 14 funcionários de meio período em 3 faixas de horário",
            ],
            [
              "Colaborei no lançamento",
              "Escrevi os e-mails do lançamento e respondi às dúvidas do primeiro dia",
            ],
            [
              "Atendimento a clientes",
              "Atendi cerca de 50 ligações por dia sobre pedidos e devoluções",
            ],
            ["Trabalhei no site", "Refiz a página de contato e corrigi 30 links quebrados"],
            [
              "Participei do processo seletivo",
              "Entrevistei 10 candidatos e apliquei os testes técnicos",
            ],
          ],
        },
        {
          type: "p",
          text: `Se ainda for difícil deixar a ação concreta, anote o que você fazia em uma terça-feira normal, hora por hora. As respostas costumam trazer números. Está adaptando o currículo para uma vaga específica? [Adaptar o currículo com o ChatGPT](${blogPath("tailor-resume-with-chatgpt")}) explica como colocar essas linhas com as palavras do anúncio sem inventar nada.`,
        },
      ],
    },
    {
      id: "not-every-line",
      title: "Nem toda linha precisa de um número",
      blocks: [
        {
          type: "p",
          text: "Um currículo em que toda linha termina em um número parece uma planilha, e faz pensar quais estão inflados. Use números onde eles mostram tamanho ou resultado. Deixe outras linhas mostrarem uma habilidade, uma ferramenta ou uma responsabilidade, sem mais. Alguns números sólidos e verdadeiros por emprego valem mais que um número em cada linha.",
        },
        {
          type: "p",
          text: `Para ver como fica em uma página completa, veja os [exemplos de currículo](${SEO_PATHS.resumeExamples}), como os de [atendimento ao cliente](${examplePath("customer-support")}) e [assistente administrativo](${examplePath("administrative-assistant")}).`,
        },
      ],
    },
    {
      id: "test-your-lines",
      title: "Teste três linhas agora",
      blocks: [
        {
          type: "tool",
          tool: "bulletChecker",
          text: "Cole três linhas do seu currículo no verificador de tópicos gratuito. Ele mostra quais começam fracas, não dizem o resultado ou usam frases feitas.",
        },
        {
          type: "p",
          text: `Quer ajuda para reescrever as fracas? Uma conta gratuita do Otto inclui ${PLANS.free.limits.fix} melhorias de linha com IA por mês no [criador de currículo](${SEO_PATHS.resumeBuilder}); o ${PLANS.pro.name} inclui ${PLANS.pro.limits.fix}. Compare cada sugestão com o que realmente aconteceu antes de ficar com ela.`,
        },
        {
          type: "p",
          text: `Depois, confira o arquivo inteiro no [verificador de currículo](${SEO_PATHS.resumeChecker}) gratuito para ver o texto que o software de recrutamento extrai dele.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Como quantifico o meu currículo se no meu trabalho não há números?",
      answer:
        "Conte o que você tratou: pessoas, tarefas, itens ou pedidos, e com que frequência. Se nada se conta bem, descreva o alcance, quem usou o seu trabalho ou o que mudou depois que você fez.",
    },
    {
      question: "Posso colocar números aproximados no currículo?",
      answer:
        "Sim, se a estimativa for honesta e você puder explicá-la. Use “cerca de”, uma faixa ou “mais de”. Não arredonde para cima do que era de verdade uma semana normal.",
    },
    {
      question: "E se os meus números forem confidenciais?",
      answer:
        "Descreva a escala sem o número: “para o maior cliente da empresa”, “um orçamento de sete dígitos” se for um dado público, ou uma mudança em termos relativos, como “reduzi a espera mais ou menos pela metade”.",
    },
    {
      question: "Quantas linhas do currículo deveriam ter números?",
      answer:
        "Não existe um número fixo. Procure ter alguns números sólidos em cada emprego recente, onde eles mostram tamanho ou resultado, e deixe as outras linhas descreverem habilidades, sem mais.",
    },
    {
      question: "É ruim escrever “responsável por” no currículo?",
      answer:
        "É fraco, porque nomeia uma função, não o que você fez com ela. Troque por um verbo de ação e o que resultou dele: “Organizei os turnos de 14 funcionários” em vez de “Responsável pelas escalas”.",
    },
  ],
  tools: ["bulletChecker", "resumeChecker", "aiResumeCheck"],
  related: [
    "tailor-resume-with-chatgpt",
    "entry-level-jobs-requiring-experience",
    "can-ats-read-pdf",
  ],
};

export default article;
