// Words for Mexico's sueldo neto calculator (src/lean/pages/salary-mx-net.tsx), its script
// (src/lean/client/mx-net.ts), the Spanish salary hub and the free tools page. Spanish alone, under /es.
// {placeholders} are amounts the page works out from src/features/salaries/lib/mx-net.ts.

// The calculator's slug under /es/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const MX_NET_SLUG = "calculadora-sueldo-neto-mexico";

export const MX_NET_WORDS = {
  title: "Calculadora de sueldo neto 2026 (México): ISR e IMSS",
  description:
    "Calcula tu sueldo neto mensual en México en 2026: ISR con la tarifa 2026, subsidio para el empleo y cuotas IMSS. Un sueldo de {gross} deja {net} netos.",
  eyebrow: "Sueldo neto en México",
  h1: "Calculadora de sueldo neto 2026 en México",
  lead: "Escribe tu sueldo mensual bruto y mira cuánto recibes después del ISR y del IMSS, con la tarifa de 2026, el subsidio para el empleo y la UMA de 2026: {gross} al mes dejan {net}.",
  updated:
    "Actualizado el 15/12/2026 con el Anexo 8 de la RMF 2026 (DOF 28/12/2025), el decreto del subsidio para el empleo (DOF 31/12/2025) y la UMA 2026.",
  form: {
    title: "Calcula tu sueldo neto",
    gross: "Sueldo mensual bruto ($)",
    result: "Resultado",
    empty: "Escribe el sueldo mensual para ver el sueldo neto.",
  },
  rows: {
    gross: "Sueldo bruto",
    isr: "ISR según tarifa",
    subsidy: "Subsidio para el empleo",
    tax: "ISR retenido",
    imss: "Cuotas del IMSS",
    net: "Sueldo neto",
  },
  notes: {
    minimum:
      "Con el salario mínimo ({minimum} al mes) no se retiene ISR y el patrón paga tus cuotas del IMSS.",
    sbc: "Salario base de cotización: {sbc} al día.",
    subsidy: "El subsidio de {subsidy} se resta del ISR, pero lo que sobra no se paga.",
  },
  exampleTitle: "Ejemplo: sueldo de {gross} al mes",
  exampleSteps: [
    "ISR: {gross} cae en el renglón que empieza en {from}: cuota fija de {fixed} más {rate} del excedente = {isr}.",
    "Subsidio para el empleo: el sueldo no pasa de {subsidyUpTo}, así que se restan {subsidy} y el ISR retenido es {tax}.",
    "IMSS: salario diario de {daily} por el factor de integración {factor} = {sbc} de salario base de cotización; el {imssRate} durante 30.4 días = {imss}.",
    "Sueldo neto: {gross} − {tax} − {imss} = {net}.",
  ],
  tableTitle: "Sueldo neto en 2026 por sueldo mensual",
  tableIntro: "Sueldos mensuales brutos, con las prestaciones mínimas de ley.",
  tableHead: { gross: "Sueldo bruto", tax: "ISR", imss: "IMSS", net: "Sueldo neto" },
  minimum: "{salary} (salario mínimo)",
  isrTitle: "Tarifa mensual del ISR 2026",
  isrIntro:
    "Anexo 8 de la Resolución Miscelánea Fiscal 2026, artículo 96 de la Ley del ISR: cuota fija más el porcentaje sobre lo que pasa del límite inferior.",
  isrHead: {
    from: "Límite inferior",
    to: "Límite superior",
    fixed: "Cuota fija",
    rate: "% excedente",
  },
  onwards: "en adelante",
  subsidyTitle: "Subsidio para el empleo 2026",
  subsidyText:
    "El 15.02% de la UMA mensual ({uma}), es decir {subsidy} al mes, para sueldos de hasta {subsidyUpTo}. Se resta del ISR del mes; si es mayor que el ISR, la diferencia no se entrega.",
  imssTitle: "Cuotas del IMSS del trabajador en 2026",
  imssIntro:
    "Sobre el salario base de cotización: el sueldo diario con aguinaldo de 15 días y prima vacacional del 25% sobre 12 días de vacaciones (factor {factor}), hasta 25 UMA ({ceiling} al día).",
  imssHead: { item: "Seguro", rate: "Trabajador" },
  imssItems: {
    excess: "Enfermedad y maternidad (excedente de 3 UMA, {excessFrom} al día)",
    cash: "Prestaciones en dinero",
    pensioners: "Gastos médicos de pensionados",
    disability: "Invalidez y vida",
    retirement: "Cesantía en edad avanzada y vejez",
  },
  faqTitle: "Preguntas frecuentes",
  faq: [
    {
      question: "¿Cuánto es el sueldo neto de {gross} al mes?",
      answer:
        "{net} en 2026: se retienen {tax} de ISR (después de {subsidy} de subsidio para el empleo) y {imss} de cuotas del IMSS.",
    },
    {
      question: "¿Quién recibe el subsidio para el empleo en 2026?",
      answer:
        "Quien gana hasta {subsidyUpTo} al mes. Son {subsidy}, el 15.02% de la UMA mensual, y se restan del ISR; nunca se pagan en efectivo.",
    },
    {
      question: "¿Se paga ISR con el salario mínimo?",
      answer:
        "No. La Ley del ISR prohíbe retener a quien gana solo el salario mínimo ({minimumDay} al día en 2026, {minimum} al mes), y el patrón paga sus cuotas del IMSS.",
    },
    {
      question: "¿Por qué mi recibo no coincide al centavo?",
      answer:
        "Tu patrón calcula el IMSS con los días reales del mes y tu salario base de cotización real (con tus prestaciones, que pueden ser mayores que las de ley), y en enero el subsidio usó la UMA de 2025.",
    },
  ],
  linksTitle: "Ver también",
  hubLink: "Calculadora de sueldo por hora, mes y año",
  spainLink: "Calculadora de sueldo neto en España",
  sourcesTitle: "Fuentes",
  sources: [
    {
      text: "Anexo 8 de la Resolución Miscelánea Fiscal 2026: tarifas del ISR (DOF 28/12/2025)",
      href: "https://dof.gob.mx/nota_detalle.php?codigo=5777219&fecha=28/12/2025",
    },
    {
      text: "Decreto del subsidio para el empleo (DOF 31/12/2025)",
      href: "https://dof.gob.mx/nota_detalle.php?codigo=5777649&fecha=31/12/2025",
    },
    {
      text: "Unidad de Medida y Actualización 2026 (INEGI)",
      href: "https://www.inegi.org.mx/temas/uma/",
    },
    {
      text: "Salarios mínimos 2026 (CONASAMI)",
      href: "https://www.gob.mx/conasami/articulos/se-publican-en-el-diario-oficial-de-la-federacion-los-salarios-minimos-vigentes-a-partir-del-1-de-enero-de-2026",
    },
    {
      text: "Ley del Seguro Social (Cámara de Diputados)",
      href: "https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf",
    },
  ],
  // The salary hub's and the free tools page's link.
  link: "Calculadora de sueldo neto 2026 (México)",
  linkText:
    "Del sueldo mensual bruto al neto, con el ISR de 2026, el subsidio para el empleo y las cuotas del IMSS.",
} as const;
