// Words for Spain's sueldo neto calculator (src/lean/pages/salary-es-net.tsx), its script
// (src/lean/client/es-net.ts), the line on each yearly amount page in Spanish (src/lean/pages/salary-amount.tsx),
// the salary hub and the free tools page. Spanish alone: the page has no other language. {placeholders} are amounts
// the pages work out from src/features/salaries/lib/es-net.ts.

// The calculator's slug under /es/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const ES_NET_SLUG = "calculadora-sueldo-neto";

export const ES_NET_WORDS = {
  title: "Calculadora de sueldo neto 2026 (España): IRPF y SS",
  description:
    "Calcula tu sueldo neto en 2026 con la retención de IRPF y la Seguridad Social, en 12 o 14 pagas y con hijos. {gross} brutos al año son {net} netos.",
  eyebrow: "Sueldo neto en España",
  h1: "Calculadora de sueldo neto 2026",
  lead: "Escribe tu sueldo bruto y mira cuánto cobras después de la Seguridad Social y la retención de IRPF, con las tablas de 2026: {gross} brutos al año son {net} netos, {month14} al mes en 14 pagas.",
  updated:
    "Actualizado el 15/12/2026 con la Orden PJC/297/2026 (cotización) y el algoritmo de retenciones 2026 de la Agencia Tributaria. Régimen general, contrato indefinido, fuera de Navarra y el País Vasco.",
  form: {
    title: "Calcula tu sueldo neto",
    gross: "Sueldo bruto (€)",
    period: "Periodo",
    periods: { year: "Al año", month: "Al mes" },
    pagas: "Pagas",
    children: "Hijos",
    underThree: "Hijos menores de 3 años",
    alone: "Los hijos viven solo conmigo (familia monoparental)",
    result: "Resultado",
    empty: "Escribe el sueldo bruto para ver el sueldo neto.",
  },
  rows: {
    gross: "Sueldo bruto anual",
    ss: "Seguridad Social",
    irpf: "Retención de IRPF",
    net: "Sueldo neto anual",
    month12: "Neto al mes (12 pagas)",
    month14: "Neto al mes (14 pagas)",
  },
  notes: {
    rate: "Tipo de retención: {rate}. Base de retención: {base}; mínimo personal y familiar: {minimum}.",
    exempt: "Hasta {exempt} brutos al año no se retiene IRPF en tu situación.",
  },
  exampleTitle: "Ejemplo: {gross} brutos al año",
  exampleSteps: [
    "Seguridad Social: {ssRate} de {gross} (4,70% contingencias comunes, 1,55% desempleo, 0,10% formación profesional y 0,15% MEI) = {ss}.",
    "Base de retención: {gross} − {ss} − {expenses} de otros gastos = {base}. Con este sueldo no hay reducción por rendimientos del trabajo.",
    "Cuota: la escala sobre {base} da {scaleBase}, menos la escala sobre el mínimo personal de {minimum}, {scaleMinimum}: {quota}. Tipo: {quota} ÷ {gross} = {rate}, y la retención, {tax}.",
    "Sueldo neto: {gross} − {ss} − {tax} = {net}, es decir {month12} al mes en 12 pagas o {month14} en 14.",
  ],
  tableTitle: "Sueldo neto en 2026 por sueldo bruto anual",
  tableIntro:
    "Sin hijos. Abre un sueldo para ver también cuánto es al mes, a la semana y por hora.",
  tableHead: {
    gross: "Bruto anual",
    ss: "Seguridad Social",
    irpf: "IRPF",
    month14: "Neto al mes (14 pagas)",
    net: "Neto anual",
  },
  minimum: "{salary} (SMI)",
  ssTitle: "Cotización a la Seguridad Social en 2026",
  ssIntro:
    "Lo que paga el trabajador con contrato indefinido, sobre el sueldo con las pagas extra prorrateadas. La base máxima es {max} al mes: por encima solo se paga la cotización de solidaridad.",
  ssHead: { item: "Concepto", rate: "Trabajador" },
  ssItems: {
    common: "Contingencias comunes",
    unemployment: "Desempleo",
    training: "Formación profesional",
    mei: "Mecanismo de Equidad Intergeneracional (MEI)",
    total: "Total",
  },
  solidarity:
    "Cotización de solidaridad (sobre lo que pasa de la base máxima): {r1} hasta {b1} al mes, {r2} hasta {b2} y {r3} por encima.",
  irpfTitle: "Escala de retención del IRPF 2026",
  irpfIntro:
    "Es la escala del artículo 85 del Reglamento del IRPF, que junta la parte estatal y la autonómica: la empresa retiene con ella en todas las comunidades salvo Navarra y el País Vasco. La escala de tu comunidad solo cambia la declaración de la renta.",
  irpfHead: { band: "Base de retención", rate: "Tipo" },
  bandFirst: "hasta {to}",
  band: "de {from} a {to}",
  bandTop: "más de {from}",
  stepsTitle: "Cómo se calcula la retención",
  steps: [
    "Base: sueldo bruto menos la Seguridad Social, {expenses} de otros gastos y la reducción por rendimientos del trabajo: {full} hasta {fullUpTo} de rendimiento neto, que baja hasta cero en {upTo}. Con más de dos hijos se restan {many} más.",
    "Mínimo personal y familiar: {personal}, más {child1} por el primer hijo, {child2} por el segundo, {child3} por el tercero y {child4} por cada uno más, y {under3} por cada hijo menor de 3 años. Los hijos cuentan la mitad si los comparte con el otro progenitor.",
    "Cuota: la escala sobre la base menos la escala sobre el mínimo. Hasta {capUpTo} de sueldo, nunca más del 43% de lo que pasa de la cuantía exenta.",
    "Tipo: la cuota entre el sueldo bruto, con dos decimales. No hay retención hasta {exempt} al año sin hijos ({exempt1} con un hijo y {exempt2} con dos o más).",
  ],
  faqTitle: "Preguntas frecuentes",
  faq: [
    {
      question: "¿Cuánto es {gross} brutos al año en neto?",
      answer:
        "{net} al año en 2026, sin hijos: {month12} al mes en 12 pagas o {month14} en 14 pagas. Se restan {ss} de Seguridad Social y {tax} de IRPF (un tipo del {rate}).",
    },
    {
      question: "¿Cobro menos en 14 pagas que en 12?",
      answer:
        "No: el sueldo neto anual es el mismo. En 14 pagas se reparte en 12 mensualidades y dos pagas extra, así que cada nómina es más pequeña ({month14} frente a {month12} con {gross} brutos).",
    },
    {
      question: "¿Por qué mi nómina no coincide al céntimo?",
      answer:
        "La empresa usa los datos de tu modelo 145 (hijos, ascendientes, discapacidad, préstamo de vivienda) y puede regularizar el tipo durante el año. La declaración de la renta ajusta luego lo retenido al impuesto real, con la escala de tu comunidad.",
    },
    {
      question: "¿Cuánto se cobra con el salario mínimo en 2026?",
      answer:
        "El SMI de 2026 es {smi} al año ({smiMonth} al mes en 14 pagas). Se retienen {smiTax} de IRPF y la deducción por SMI de la Ley del IRPF se aplica después, en la declaración de la renta.",
    },
    {
      question: "¿Qué es el MEI que aparece en la nómina?",
      answer:
        "El Mecanismo de Equidad Intergeneracional, una cotización para las pensiones. En 2026 es el 0,90% del sueldo: el 0,75% lo paga la empresa y el 0,15%, el trabajador.",
    },
  ],
  linksTitle: "Ver también",
  hubLink: "Calculadora de sueldo por hora, mes y año",
  mexicoLink: "Calculadora de sueldo neto en México",
  sourcesTitle: "Fuentes",
  sources: [
    {
      text: "Orden PJC/297/2026: bases y tipos de cotización 2026 (BOE)",
      href: "https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296",
    },
    {
      text: "Algoritmo de cálculo del tipo de retención 2026 (Agencia Tributaria)",
      href: "https://sede.agenciatributaria.gob.es/static_files/Sede/Programas_ayuda/Retenciones/2026/Algoritmo%20Retenciones-2026_10sept.pdf",
    },
    {
      text: "Reglamento del IRPF, artículos 80 a 89 (BOE)",
      href: "https://www.boe.es/buscar/act.php?id=BOE-A-2007-6820",
    },
    {
      text: "Real Decreto 126/2026: salario mínimo interprofesional 2026 (BOE)",
      href: "https://www.boe.es/buscar/doc.php?id=BOE-A-2026-3815",
    },
  ],
  // The line on each yearly amount page in Spanish.
  amount: {
    title: "Sueldo neto",
    intro:
      "Sin hijos, con contrato indefinido, con la Seguridad Social y la retención de IRPF de 2026.",
    calc: "Calcula tu sueldo neto con hijos",
  },
  // The salary hub's and the free tools page's link.
  link: "Calculadora de sueldo neto 2026 (España)",
  linkText:
    "Del sueldo bruto al neto, con la Seguridad Social, la retención de IRPF, 12 o 14 pagas e hijos.",
} as const;
