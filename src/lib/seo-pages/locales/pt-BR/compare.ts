import type { CompareTranslation, CompareValues } from "../../compare";

// Comparisons of Otto Sensei with other resume tools, in Brazilian Portuguese.
export default function compare(v: CompareValues): CompareTranslation {
  const freeResumes = v.plural(
    { one: "{count} currículo", other: "{count} currículos" },
    v.freeResumes,
  );
  const freeApplications = v.plural(
    { one: "{count} candidatura acompanhada", other: "{count} candidaturas acompanhadas" },
    v.freeApplications,
  );

  const OTTO = {
    what: {
      answer: "Toda a busca de emprego",
      detail: `Revise e crie seu currículo, depois encontre vagas abertas ranqueadas para ele. O Pro adiciona uma cópia personalizada, carta de apresentação e mensagens de contato para cada vaga, até ${v.proApplications} candidaturas que se atualizam pelo seu e-mail, preparação para entrevistas e um site de portfólio.`,
    },
    score: {
      answer: "Cada ponto explicado",
      detail:
        "A verificação de compatibilidade grátis pontua seu currículo contra uma vaga, de 0 a 100, e mostra cada ponto: habilidades, cargo, anos, formação, arquivo e local.",
    },
    free: {
      answer: `${freeResumes}, sem cartão`,
      detail: `Revise, corrija e baixe em PDF nos formatos ${v.freeFormats}, com ${v.fixes} ajustes de linha por mês do Otto, suas ${v.freeJobMatches} vagas mais compatíveis e ${freeApplications}.`,
    },
    paid: {
      answer: `Pro: ${v.proMonthly} por mês`,
      detail: `Ou ${v.proTwoWeeks} por 2 semanas, ou ${v.proThreeMonths} por 3 meses. Cancele quando quiser.`,
    },
    downloads: {
      answer: "PDFs grátis, sem limite",
      detail: `Nos formatos ${v.freeFormats}. Todos os formatos e os downloads em Word (.docx) vêm com o Pro.`,
    },
    formats: {
      answer: `${v.templateCount} formatos, ${v.freeTemplateCount} grátis`,
      detail: `Cada um copia um layout de currículo muito usado: ${v.freeFormats} no Free, todos no Pro.`,
    },
    jobs: {
      answer: "Compatíveis com seu currículo",
      detail: `Vagas abertas das páginas de carreira das empresas e de feeds públicos de vagas, lidas todo dia. O Free mostra suas ${v.freeJobMatches} mais compatíveis; o Pro mostra todas.`,
    },
    systems: {
      answer: `Identifica ${v.systemCount} sistemas de recrutamento`,
      detail: "Pelo link da vaga, com notas com fontes sobre como cada um lida com candidaturas.",
    },
    apply: {
      answer: "Você clica em Enviar",
      detail:
        "O Otto para Chrome mostra sua compatibilidade na própria vaga. No Pro, o Fill with Otto preenche o formulário com seu currículo; você confere e envia.",
    },
  };

  const SHOWN_SCORE = {
    title: "Uma pontuação que mostra cada ponto",
    text: "Não existe uma pontuação padrão de ATS: cada sistema de recrutamento ranqueia os candidatos do seu jeito, e nenhum mostra um número para você. A verificação de compatibilidade grátis do Otto dá uma pontuação de 0 a 100 e mostra de onde vem cada ponto: habilidades, cargo, anos, formação, arquivo e local.",
  };

  const FREE_PDFS = {
    title: "Downloads em PDF são grátis",
    text: "Revisar, editar e baixar um currículo em PDF não custa nada, sem limite de downloads.",
  };

  const EMPLOYER_JOBS = {
    title: "Vagas dos próprios sites dos empregadores",
    text: "O Otto lê as páginas de carreira das empresas e feeds públicos de vagas todo dia e ranqueia as vagas com base no seu currículo. O Pro abre o link de cada vaga original.",
  };

  const SOURCED_NOTES = {
    title: "Notas com fontes sobre sistemas de recrutamento",
    text: `As notas do Otto sobre ${v.systemCount} sistemas de recrutamento trazem, cada uma, o link da página de onde vêm.`,
  };

  const READ_BACK = {
    title: "Formatos testados lendo o PDF de volta",
    text: "Todo formato é uma coluna de texto real, e cada PDF é testado lendo-o de volta.",
  };

  return {
    jobscan: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Um scanner de currículo",
            detail:
              "Compara seu currículo com uma vaga e dá uma taxa de compatibilidade, além de um criador de currículo, controle de vagas, vagas compatíveis, otimização do LinkedIn, um gerador de carta de apresentação, candidatura automática e treino de entrevista com IA.",
          },
        },
        {
          label: "Pontuação",
          otto: OTTO.score,
          them: {
            answer: "Uma taxa de compatibilidade",
            detail:
              "Uma para cada análise, com meta de pelo menos 75%. Ela se baseia primeiro nas habilidades técnicas, depois no nível de escolaridade (só quando a vaga pede pós-graduação), no cargo, nas habilidades comportamentais e em outras palavras-chave.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Análises mensais grátis",
            detail:
              "Análises de currículo todo mês (cinco, segundo o blog do Jobscan), o criador de currículo e um teste do Premium de 7 dias.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: "Premium, mensal ou trimestral",
            detail: "O Jobscan lista os preços na página de planos dele.",
          },
        },
        {
          label: "Vagas",
          otto: OTTO.jobs,
          them: {
            answer: "Vagas compatíveis e candidatura automática",
            detail:
              "Vagas compatíveis com seu currículo. Com a candidatura automática, você revisa cada candidatura antes do envio.",
          },
        },
        {
          label: "Sistemas de recrutamento",
          otto: OTTO.systems,
          them: {
            answer: "Detecta sistemas conhecidos",
            detail:
              "Informa o sistema de rastreamento de candidatos de uma vaga quando reconhece o sistema da empresa.",
          },
        },
      ],
      differences: [SHOWN_SCORE],
      extras: [FREE_PDFS, EMPLOYER_JOBS, SOURCED_NOTES],
      sources: [
        { label: "Página inicial do Jobscan" },
        { label: "Tutorial do Jobscan" },
        { label: `Blog do Jobscan, “Jobscan vs Rezi” (${v.date("2026-06-18")})` },
        { label: `Blog do Jobscan, “Jobscan vs Huntr” (${v.date("2026-08-07")})` },
      ],
    },
    rezi: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Um criador de currículo com IA",
            detail:
              "Com um agente de currículo com IA, um revisor de currículo e scanner de palavras-chave, um gerador de carta de apresentação, treino de entrevista com IA e busca de vagas.",
          },
        },
        {
          label: "Pontuação",
          otto: OTTO.score,
          them: {
            answer: "O Rezi Score",
            detail:
              "Avalia seu currículo com base em 23 métricas-chave, seção por seção. Limitado no Free, completo no Pro.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "1 currículo, 3 PDFs",
            detail:
              "Mais 1 entrevista com IA. O Rezi Score e o direcionamento de palavras-chave com IA são limitados.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: `Pro: ${v.reziPro} por mês`,
            detail: `Com currículos, downloads em PDF e entrevistas com IA ilimitados, e uma revisão de especialista por mês. Lifetime: ${v.usd(149)} uma vez, com os recursos do Pro, mas sem a revisão mensal.`,
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: { answer: "3 PDFs no Free", detail: "Ilimitados no Pro." },
        },
        { label: "Vagas", otto: OTTO.jobs, them: { answer: "Uma ferramenta de busca de vagas" } },
      ],
      differences: [
        SHOWN_SCORE,
        { ...FREE_PDFS, text: `${FREE_PDFS.text} O plano Free do Rezi inclui 3 downloads em PDF.` },
        {
          title: "Um preço mensal menor",
          text: `O Otto Pro custa ${v.proMonthly} por mês; o Rezi Pro custa ${v.reziPro} por mês.`,
        },
      ],
      extras: [EMPLOYER_JOBS],
      sources: [{ label: "Página de preços do Rezi" }, { label: "Página inicial do Rezi" }],
    },
    kickresume: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Criador de currículo e carta",
            detail:
              "Com um redator com IA, um verificador de currículo para ATS, um criador de site pessoal, um portal de vagas e apps para iOS e Android.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "4 modelos básicos de currículo",
            detail:
              "Mais 4 modelos de carta de apresentação, 1 modelo básico de site e downloads ilimitados. O redator com IA e o verificador de currículo não estão incluídos.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: "Premium, com preço por país",
            detail: `${v.usd(9)} por um mês, ${v.usd(18)} por três ou ${v.usd(48)} por um ano. Adiciona 40+ modelos, o redator com IA, o verificador de currículo para ATS, a importação do LinkedIn e de PDF, e os apps para celular.`,
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: { answer: "Ilimitados em todos os planos" },
        },
        {
          label: "Modelos",
          otto: OTTO.formats,
          them: {
            answer: "40+ no Premium",
            detail: "4 no Free. O Premium adiciona mais cores e fontes.",
          },
        },
      ],
      differences: [
        {
          title: "Revisão de currículo no Free",
          text: "A visão do recrutador grátis do Otto mostra o texto que o software de recrutamento extrai do seu arquivo, com um motivo claro para cada problema. O verificador de currículo para ATS do Kickresume vem com o Premium.",
        },
        {
          title: "Ajuda de IA no Free",
          text: `O Free inclui ${v.fixes} ajustes de linha por mês com o Otto. O redator com IA do Kickresume vem com o Premium.`,
        },
      ],
      extras: [READ_BACK, EMPLOYER_JOBS],
      sources: [
        { label: "Página de preços do Kickresume" },
        { label: "Página inicial do Kickresume" },
      ],
    },
    "resume-io": {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Criador de currículo e carta",
            detail:
              "Com um redator com IA, uma ferramenta de pontuação de ATS, um portal de vagas, conexão com recrutadores, candidatura automática feita pela equipe dele, treino de entrevista, um analisador de salário e cursos.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "1 currículo, downloads em TXT",
            detail:
              "Um currículo e uma carta de apresentação, downloads só em TXT, e compartilhamento e análises limitados.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: "Planos semanais ou anuais",
            detail:
              "Com preço por país, e currículos, cartas de apresentação e downloads em PDF ilimitados. Os cards dos planos dizem pagamento único; as perguntas frequentes dizem que um teste de 7 dias vira uma assinatura mensal, a menos que você cancele.",
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: {
            answer: "Só TXT no plano grátis",
            detail:
              "Os downloads em PDF vêm com um plano pago, e os modelos dele são baixados em Word ou PDF.",
          },
        },
      ],
      differences: [
        {
          ...FREE_PDFS,
          text: `${FREE_PDFS.text} O plano grátis do Resume.io baixa só em TXT.`,
        },
        {
          title: "Cobrança mensal",
          text: "O Otto Pro é cobrado a cada 2 semanas, a cada mês ou a cada 3 meses, e você cancela pela sua conta. O Resume.io vende um plano de uma semana ou de um ano.",
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [
        { label: "Página de preços do Resume.io" },
        { label: "Página inicial do Resume.io" },
      ],
    },
    enhancv: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Um criador de currículo com IA",
            detail:
              "Com sugestões de conteúdo, uma verificação de ATS e feedback do currículo, personalização com pontuação de compatibilidade, tradução, um gerador de carta de apresentação, ajuda com entrevistas, um portal de vagas e um controle de vagas.",
          },
        },
        {
          label: "Pontuação",
          otto: OTTO.score,
          them: {
            answer: "Uma pontuação de ATS",
            detail:
              "O feedback do currículo dá uma pontuação de ATS, e a personalização mostra uma pontuação de compatibilidade com uma vaga.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Grátis por 7 dias",
            detail:
              "Todos os modelos e ferramentas de design, seções básicas, até 12 itens de seção e a marca do Enhancv.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: "Pro, com preço por país",
            detail:
              "Cobrado por mês, a cada 3 meses ou a cada 6 meses. Adiciona até 300 currículos e cartas de apresentação, sugestões de conteúdo, a verificação de ATS, seções Pro e nada de marca.",
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: {
            answer: "PDF, não Word",
            detail: "As perguntas frequentes dele dizem que os currículos são baixados em PDF.",
          },
        },
      ],
      differences: [
        {
          title: "Um plano grátis sem data de fim",
          text: "O plano Free do Otto não tem limite de tempo. O plano Free do Enhancv vale por 7 dias.",
        },
        SHOWN_SCORE,
      ],
      extras: [FREE_PDFS, EMPLOYER_JOBS],
      sources: [{ label: "Página de preços do Enhancv" }, { label: "Página inicial do Enhancv" }],
    },
    novoresume: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Criador de currículo e carta",
            detail:
              "Com modelos com design, um verificador de ATS que pontua seu arquivo, ferramentas de escrita com IA e um criador de carta de apresentação no Pro.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "1 currículo, 1 página",
            detail:
              "8 modelos, 30 temas de cor, 2 créditos de IA por mês e o verificador de ATS. Não expira, e o PDF leva a marca do Novoresume.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: "Pro, com preço por país",
            detail:
              "Mensal, trimestral ou anual até você cancelar, ou um Pass de um mês cobrado uma vez. O Pro adiciona até 144 documentos de 25 páginas, todos os modelos, o criador de carta de apresentação e 40 créditos de IA por mês.",
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: {
            answer: "PDF com marca no Free",
            detail:
              "O Pro remove a marca. Um download que pede upgrade funciona depois que os recursos do Pro são trocados por recursos grátis.",
          },
        },
      ],
      differences: [
        {
          title: "PDFs grátis sem marca",
          text: "O Otto não coloca marca nos PDFs que você baixa de graça. Os PDFs grátis do Novoresume levam a marca dele.",
        },
        SHOWN_SCORE,
      ],
      extras: [FREE_PDFS, EMPLOYER_JOBS],
      sources: [
        { label: "Página de preços do Novoresume" },
        { label: "Página inicial do Novoresume" },
      ],
    },
    zety: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: { answer: "Um criador de currículo online" },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: { answer: "Uma versão grátis", detail: "Downloads só em TXT." },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: `${v.usd(1.95)} por 14 dias`,
            detail: `O teste se renova por ${v.usd(25.95)} a cada 4 semanas. Ou pague ${v.usd(71.4)} adiantado por um ano (${v.usd(5.95)} por mês). Garantia de reembolso de 14 dias.`,
          },
        },
        {
          label: "Downloads",
          otto: OTTO.downloads,
          them: {
            answer: "Só TXT na versão grátis",
            detail: "Downloads em PDF e Word exigem um plano pago.",
          },
        },
      ],
      differences: [
        { ...FREE_PDFS, text: `${FREE_PDFS.text} A versão grátis do Zety baixa só em TXT.` },
        {
          title: "Um preço menor mês a mês",
          text: `O Otto Pro custa ${v.proMonthly} por mês, cobrado mensalmente. O teste de ${v.usd(1.95)} do Zety se renova por ${v.usd(25.95)} a cada 4 semanas.`,
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [{ label: "Página de preços do Zety" }],
    },
    teal: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Um app de currículo",
            detail: "Com um plano grátis e um plano pago, o Teal+.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: { answer: "Sim, um plano grátis" },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: `Teal+: ${v.usd(13)} por semana`,
            detail: `Ou ${v.usd(29)} a cada 30 dias, ou ${v.usd(79)} a cada 90 dias.`,
          },
        },
      ],
      differences: [
        {
          title: "Um preço mensal menor",
          text: `O Otto Pro custa ${v.proMonthly} por mês. O Teal+ custa ${v.usd(29)} a cada 30 dias.`,
        },
      ],
      extras: [FREE_PDFS, SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [
        { label: "Central de ajuda do Teal, “Teal vs Teal+”" },
        { label: "Blog do Teal, “Best resume apps”" },
      ],
    },
    canva: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Uma ferramenta de design geral",
            detail:
              "Currículos são uma das coisas que você pode fazer com ele; não foi feito só para isso.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Grátis, com modelos",
            detail: "O plano grátis dele inclui modelos grátis.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: "Canva Pro, por país",
            detail: "Os preços variam por país, então confira o seu na página de preços do Canva.",
          },
        },
      ],
      differences: [
        {
          title: "Feito para quem busca emprego",
          text: "O Otto foi feito só para currículos e candidaturas a vagas: ele mostra o texto que o software de recrutamento lê do seu arquivo e aponta cada problema. O Canva é uma ferramenta de design geral.",
        },
      ],
      extras: [READ_BACK, FREE_PDFS, EMPLOYER_JOBS],
      sources: [{ label: "Página de preços do Canva Pro" }],
    },
    simplify: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Vagas e preenchimento automático",
            detail:
              "Vagas compatíveis, o Copilot para preencher candidaturas no navegador, um controle de vagas com Gmail e um criador de currículo. O Autopilot se candidata às vagas que você escolhe.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Sim, o básico grátis",
            detail:
              "Busca de vagas e compatibilidades, o preenchimento do Copilot, o criador de currículo e o controle de vagas.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: `Simplify+: ${v.usd(39.99)} por mês`,
            detail: `Ou ${v.usd(19.99)} por semana, ou ${v.usd(89.99)} a cada 3 meses. Adiciona adaptação do currículo com IA, cartas de apresentação e respostas com IA, rascunhos de e-mail, ferramentas de indicação e ${v.number(100)} créditos do Autopilot por semana.`,
          },
        },
        {
          label: "Candidatura",
          otto: OTTO.apply,
          them: {
            answer: "Preenchimento ou Autopilot",
            detail:
              "O Copilot preenche os formulários para você enviar. O Autopilot envia as candidaturas por você, usando um crédito para cada uma enviada.",
          },
        },
      ],
      differences: [
        {
          title: "Um preço mensal menor",
          text: `O Otto Pro custa ${v.proMonthly} por mês. O Simplify+ custa ${v.usd(39.99)} por mês.`,
        },
        {
          title: "Correções com IA no Free",
          text: `O Free inclui ${v.fixes} correções de linha por mês com o Otto. A adaptação do currículo com IA do Simplify vem com o Simplify+.`,
        },
      ],
      extras: [READ_BACK, SOURCED_NOTES],
      sources: [
        {
          label:
            "Central de ajuda do Simplify, “What's included in Simplify+ (features and pricing)”",
        },
        { label: "Central de ajuda do Simplify, “Autopilot credits and failed applications”" },
        { label: "Perguntas frequentes do Simplify" },
      ],
    },
    huntr: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Controle de vagas e currículos",
            detail:
              "Um controle de vagas, contatos e entrevistas, com criador de currículo, currículos adaptados com IA, cartas de apresentação, um verificador de currículo e preenchimento de candidaturas.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Sim, sempre grátis",
            detail: `Currículos base ilimitados, exportação em PDF, todos os modelos, 2 currículos adaptados, controle de até ${v.number(100)} vagas, e contatos e preenchimentos ilimitados.`,
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: `Pro: ${v.usd(40)} por mês`,
            detail: `Ou ${v.usd(90)} a cada 3 meses, ou ${v.usd(160)} a cada 6 meses. Adiciona currículos adaptados ilimitados, cartas de apresentação com IA, revisões do currículo com IA e controle de vagas ilimitado.`,
          },
        },
        {
          label: "Modelos",
          otto: OTTO.formats,
          them: { answer: "Todos grátis" },
        },
      ],
      differences: [
        {
          title: "Um preço mensal menor",
          text: `O Otto Pro custa ${v.proMonthly} por mês. O Huntr Pro custa ${v.usd(40)} por mês.`,
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS, READ_BACK],
      sources: [{ label: "Página de preços do Huntr" }],
    },
    jobright: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Vagas compatíveis com IA",
            detail:
              "Vagas compatíveis com seu currículo, preenchimento com um clique em sistemas de recrutamento como Workday, Greenhouse e Lever, currículos adaptados, contatos para indicação e um copiloto com IA, o Orion.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Grátis para começar",
            detail:
              "As páginas dele convidam a testar grátis; os recursos e limites que você recebe dependem do seu plano.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: "Aparecem na sua conta",
            detail:
              "As páginas dele dizem que há planos diferentes e pedem para conferir lá os detalhes, o preço e as condições de renovação.",
          },
        },
        {
          label: "Vagas",
          otto: OTTO.jobs,
          them: {
            answer: "Compatibilidade com IA",
            detail:
              "Ordenadas pelo seu currículo e suas preferências, além de uma lista de vagas remotas nos EUA que, segundo ele, é atualizada a cada hora.",
          },
        },
      ],
      differences: [
        {
          title: "Preços à vista",
          text: `Os preços do Otto são públicos: o Pro custa ${v.proMonthly} por mês, ${v.proTwoWeeks} por 2 semanas ou ${v.proThreeMonths} por 3 meses. As páginas do Jobright pedem para conferir os detalhes e preços do plano na sua conta.`,
        },
      ],
      extras: [FREE_PDFS, SHOWN_SCORE, READ_BACK],
      sources: [
        { label: "Página inicial do Jobright" },
        { label: "Página de vagas compatíveis com IA do Jobright" },
        { label: "Página do criador de currículo com IA do Jobright" },
        { label: "Página de preenchimento automático do Jobright" },
        { label: "Página de indicações do Jobright" },
        { label: "Página de vagas remotas do Jobright" },
      ],
    },
    lazyapply: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Candidatura automática",
            detail:
              "O Job GPT dele se candidata por você em sites como Greenhouse, Dice, Indeed e ZipRecruiter, com e-mails pedindo indicação e um painel de estatísticas.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Sem plano grátis",
            detail: "Todos os planos são pagos por ano. A busca de vagas remotas é grátis.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: `A partir de ${v.usd(99)} por ano`,
            detail: `Basic: ${v.usd(99)} por ano para ${v.number(15)} candidaturas por dia. Premium: ${v.usd(149)} para ${v.number(150)} por dia. Ultimate: ${v.usd(999)} para ${v.number(1500)} por dia. Política de reembolso de 30 dias.`,
          },
        },
        {
          label: "Candidatura",
          otto: OTTO.apply,
          them: {
            answer: "Candidata-se por você",
            detail:
              "Preenche e envia candidaturas com seus dados; quantas por dia depende do plano.",
          },
        },
      ],
      differences: [
        {
          title: "Um plano grátis",
          text: "O plano Free do Otto verifica, corrige e baixa um currículo sem custo. Todos os planos do LazyApply são pagos por ano.",
        },
        {
          title: "Você envia cada candidatura",
          text: "O Otto preenche o formulário e deixa com você a revisão final e o botão Enviar. O LazyApply envia as candidaturas por você.",
        },
      ],
      extras: [EMPLOYER_JOBS, SHOWN_SCORE],
      sources: [{ label: "Página de preços do LazyApply" }],
    },
    careerflow: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Um kit de carreira",
            detail:
              "Um criador de currículo com IA, controle de vagas, otimizador de LinkedIn, cartas de apresentação com IA, preenchimento automático, controle de contatos e simulações de entrevista com IA.",
          },
        },
        {
          label: "Pontuação",
          otto: OTTO.score,
          them: {
            answer: "Uma pontuação ATS",
            detail: "O Premium adiciona uma pontuação ATS e um analisador de palavras-chave.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Basic, com limites",
            detail:
              "A extensão do Chrome, busca de recrutadores e guias, com controle de vagas, preenchimento, criador de currículo e análise de lacunas de habilidades limitados, e análise básica do LinkedIn e do currículo.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: `Premium: ${v.usd(23.99)} por mês`,
            detail: `Ou ${v.usd(8.99)} por semana, ${v.usd(54.99)} a cada 3 meses ou ${v.usd(172.99)} por ano. O Premium Plus, com simulações de entrevista com IA, custa ${v.usd(44.99)} por mês.`,
          },
        },
      ],
      differences: [
        {
          title: "Um preço menor mês a mês",
          text: `O Otto Pro custa ${v.proMonthly} por mês. O Careerflow Premium custa ${v.usd(23.99)} por mês.`,
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS, FREE_PDFS],
      sources: [{ label: "Página inicial do Careerflow, com planos e preços" }],
    },
    flowcv: {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Um criador de currículo",
            detail: "Com modelos, exportação em PDF e cartas de apresentação.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Sim, 1 currículo",
            detail:
              "E 1 carta de apresentação, com downloads em PDF ilimitados, todos os modelos e sem marca d'água.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: `Pro: ${v.usd(5)} por mês`,
            detail: `Cobrado por ano, ${v.usd(60)}. Acrescenta currículos e cartas de apresentação ilimitados, um rastreador de vagas e ferramentas de escrita com IA.`,
          },
        },
      ],
      differences: [
        {
          title: "Vagas encontradas para você",
          text: `O plano Pro do FlowCV traz um rastreador para as vagas que você encontra. O Otto também encontra vagas abertas todo dia e as compara com o seu currículo: suas ${v.freeJobMatches} mais compatíveis no Free, todas no Pro.`,
        },
        {
          title: "Candidaturas preenchidas",
          text: "No Pro, o Otto para Chrome preenche a candidatura com o seu currículo no próprio formulário da vaga, e você confere e clica em Enviar. A página de preços do FlowCV não lista preenchimento de formulários.",
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [{ label: "Preços do FlowCV" }, { label: "Página inicial do FlowCV" }],
    },
    "reactive-resume": {
      rows: [
        {
          label: "O que é",
          otto: OTTO.what,
          them: {
            answer: "Criador de código aberto",
            detail:
              "Um criador de currículo grátis, sob a licença MIT, que você pode hospedar por conta própria.",
          },
        },
        {
          label: "Plano grátis",
          otto: OTTO.free,
          them: {
            answer: "Grátis, sem pagamento",
            detail: "Sem plano pago. 18 modelos, com exportação em PDF, Word, Markdown e JSON.",
          },
        },
        {
          label: "Planos pagos",
          otto: OTTO.paid,
          them: {
            answer: "Sem planos pagos",
            detail:
              "Os recursos de IA usam a sua própria chave de um provedor como OpenAI ou Anthropic, paga a esse provedor.",
          },
        },
      ],
      differences: [
        {
          title: "IA sem chave própria",
          text: `A IA do Reactive Resume precisa da sua própria chave de um provedor de IA. A ajuda com IA do Otto vem com o plano: ${v.fixes} ajustes de linha por mês no Free, mais no Pro.`,
        },
        {
          title: "Vagas encontradas para você",
          text: "O Otto encontra vagas abertas todo dia e as compara com o seu currículo. A página inicial do Reactive Resume não lista recomendação de vagas.",
        },
      ],
      extras: [EMPLOYER_JOBS, SHOWN_SCORE],
      sources: [{ label: "Página inicial do Reactive Resume" }],
    },
  };
}
