// Words for Mexico's finiquito and aguinaldo calculators (src/lean/pages/salary-mx-labor.tsx), their script
// (src/lean/client/mx-labor.ts), the Spanish salary hub and the free tools page. Spanish alone, under /es.
// {placeholders} are amounts the page works out from src/features/salaries/lib/mx-labor.ts.

// The calculators' slugs under /es/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const MX_FINIQUITO_SLUG = "calculadora-finiquito-mexico";
export const MX_AGUINALDO_SLUG = "calculadora-aguinaldo-mexico";

const LFT = "https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf";
const LISR = "https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf";
const RLISR = "https://www.diputados.gob.mx/LeyesBiblio/regley/Reg_LISR_060516.pdf";
const PROFEDET = "https://www.gob.mx/profedet";

export const MX_LABOR_SOURCES = {
  lft: { text: "Ley Federal del Trabajo (Cámara de Diputados)", href: LFT },
  lisr: { text: "Ley del Impuesto sobre la Renta, artículos 93, 95 y 96", href: LISR },
  rlisr: { text: "Reglamento de la Ley del ISR, artículo 174", href: RLISR },
  uma: {
    text: "Unidad de Medida y Actualización 2026 (INEGI)",
    href: "https://www.inegi.org.mx/temas/uma/",
  },
  minimum: {
    text: "Salarios mínimos 2026 (CONASAMI)",
    href: "https://www.gob.mx/conasami/articulos/se-publican-en-el-diario-oficial-de-la-federacion-los-salarios-minimos-vigentes-a-partir-del-1-de-enero-de-2026",
  },
  profedet: { text: "Procuraduría Federal de la Defensa del Trabajo (PROFEDET)", href: PROFEDET },
} as const;

export const MX_FINIQUITO_WORDS = {
  title: "Calculadora de finiquito 2026 (México): renuncia y despido",
  description:
    "Calcula tu finiquito o liquidación 2026 en México por renuncia o despido, con ISR. Con {monthly} al mes, 3.5 años y despido injustificado: {net} netos.",
  eyebrow: "Finiquito y liquidación en México",
  h1: "Calculadora de finiquito y liquidación 2026 en México",
  lead: "Escribe tu sueldo, tus fechas y el motivo de salida, y mira tu finiquito por renuncia o tu liquidación por despido, con la Ley Federal del Trabajo y el ISR de 2026. Ejemplo: {monthly} al mes, 3 años y medio, despido injustificado: {gross} brutos, {net} netos.",
  updated:
    "Actualizado el 15/12/2026 con la Ley Federal del Trabajo (vacaciones de la reforma de 2023), la UMA 2026 ({uma} al día), el salario mínimo 2026 ({minimumDay} al día) y la tarifa del ISR 2026.",
  form: {
    title: "Calcula tu finiquito",
    monthly: "Sueldo mensual bruto ($)",
    start: "Fecha de ingreso",
    end: "Último día trabajado",
    reason: "Motivo de salida",
    reasons: {
      renuncia: "Renuncia voluntaria",
      despido: "Despido injustificado (liquidación)",
      justificado: "Despido justificado",
    },
    twenty: "20 días por año (art. 50)",
    twentyOptions: { no: "No", yes: "Sí" },
    pending: "Días de sueldo sin pagar",
    pendingVacation: "Vacaciones de años anteriores sin tomar (días)",
    aguinaldoDays: "Días de aguinaldo al año",
    premium: "Prima vacacional (%)",
    result: "Resultado",
    empty: "Escribe tu sueldo y dos fechas válidas (la salida después del ingreso).",
  },
  rows: {
    salary: "Sueldo pendiente",
    aguinaldo: "Aguinaldo proporcional",
    vacation: "Vacaciones",
    premium: "Prima vacacional",
    seniority: "Prima de antigüedad",
    indemnity: "Indemnización de 3 meses",
    twenty: "20 días por año",
    gross: "Total bruto",
    tax: "ISR retenido",
    imss: "IMSS de los días pendientes",
    net: "Total neto",
  },
  notes: {
    years:
      "Antigüedad: {years} años y {yearDays} días. Salario diario {daily}, integrado {integrated}. Vacaciones de este año de servicio: {vacationDays} días.",
    noSeniority: "Por renuncia, la prima de antigüedad solo se paga con 15 años o más.",
  },
  exampleTitle: "Ejemplo: despido injustificado con {monthly} al mes",
  exampleIntro:
    "Ingreso el {start}, último día el {end} (3 años y {yearDays} días), {pending} días de sueldo sin pagar, aguinaldo de 15 días y prima vacacional del 25%, con los 20 días por año.",
  exampleSteps: [
    "Salario diario: {monthly} ÷ 30 = {daily} (art. 89). Salario integrado: {daily} × (1 + (15 + {vacationDays} × 25%) ÷ 365) = {integrated}.",
    "Sueldo pendiente: {pending} días × {daily} = {salary}.",
    "Aguinaldo: 15 días × {daily} × {aguinaldoShare} días trabajados en 2026 ÷ 365 = {aguinaldo}.",
    "Vacaciones: el cuarto año de servicio da {vacationDays} días; por {yearDays} días de ese año, {vacationDays} × {yearDays} ÷ 365 días × {daily} = {vacation}, y la prima del 25% = {premium}.",
    "Prima de antigüedad: 12 días × {seniorityBase} (el integrado, que no pasa de 2 salarios mínimos, {cap}) × {exact} años = {seniority}.",
    "Indemnización: 90 días × {integrated} = {indemnity}; 20 días por año: 20 × {integrated} × {exact} = {twenty}.",
    "ISR: quedan exentos {exemptAguinaldo} del aguinaldo, {exemptPremium} de la prima vacacional y {exemptSeparation} de la indemnización y la prima de antigüedad (90 UMA por {exemptYears} años). Se retienen {tax} y {imss} de IMSS.",
    "Total: {gross} brutos, {net} netos. Si hubiera renunciado, su finiquito sería de {resignGross} brutos y {resignNet} netos.",
  ],
  rulesTitle: "Qué incluye el finiquito y qué la liquidación",
  rulesIntro:
    "El finiquito paga lo que ya ganaste y se paga siempre, renuncies o te despidan. La liquidación suma la indemnización por un despido injustificado.",
  rulesHead: { item: "Concepto", resign: "Renuncia", fired: "Despido injustificado", law: "Ley" },
  rules: [
    { item: "Días trabajados sin pagar", resign: "Sí", fired: "Sí", law: "LFT art. 82 y 88" },
    {
      item: "Aguinaldo proporcional (mínimo 15 días al año)",
      resign: "Sí",
      fired: "Sí",
      law: "LFT art. 87",
    },
    {
      item: "Vacaciones no tomadas y proporcionales",
      resign: "Sí",
      fired: "Sí",
      law: "LFT art. 76 y 79",
    },
    { item: "Prima vacacional (mínimo 25%)", resign: "Sí", fired: "Sí", law: "LFT art. 80" },
    {
      item: "Prima de antigüedad: 12 días por año, salario tope de 2 salarios mínimos",
      resign: "Solo con 15 años o más",
      fired: "Sí, con cualquier antigüedad",
      law: "LFT art. 162",
    },
    {
      item: "Indemnización de 3 meses de salario integrado",
      resign: "No",
      fired: "Sí",
      law: "LFT art. 48",
    },
    {
      item: "20 días de salario por año",
      resign: "No",
      fired: "Si el patrón se niega a reinstalarte, o si tú rescindes por su culpa",
      law: "LFT art. 49, 50 y 52",
    },
  ],
  vacationTitle: "Días de vacaciones por año de servicio (desde 2023)",
  vacationIntro:
    "Artículo 76 de la Ley Federal del Trabajo, reformado en el DOF del 27/12/2022. Al salir te pagan la parte del año en curso (art. 79) más los días de años anteriores que no tomaste.",
  vacationHead: { years: "Año de servicio", days: "Días" },
  vacationRows: [
    { years: "1", year: 1 },
    { years: "2", year: 2 },
    { years: "3", year: 3 },
    { years: "4", year: 4 },
    { years: "5", year: 5 },
    { years: "6 a 10", year: 6 },
    { years: "11 a 15", year: 11 },
    { years: "16 a 20", year: 16 },
    { years: "21 a 25", year: 21 },
    { years: "26 a 30", year: 26 },
  ],
  isrTitle: "ISR del finiquito y la liquidación en 2026",
  isrIntro:
    "Artículo 93 de la Ley del ISR: estas partes no pagan impuesto, con la UMA de 2026 ({uma} al día). Lo que pasa de ellas sí paga.",
  isrHead: { item: "Concepto", exempt: "Exento", amount: "Monto 2026" },
  isrRows: {
    aguinaldo: "Aguinaldo (fr. XIV)",
    premium: "Prima vacacional (fr. XIV)",
    separation: "Indemnizaciones y prima de antigüedad (fr. XIII)",
  },
  isrUma: { aguinaldo: "30 UMA", premium: "15 UMA", separation: "90 UMA por año de servicio" },
  isrYear: "{amount} por año",
  isrMethod:
    "Cómo calculamos la retención: el sueldo pendiente y las vacaciones con la tasa del ISR de tu sueldo mensual (tarifa del art. 96 y subsidio para el empleo, en proporción a los días); el aguinaldo y la prima vacacional gravados con el método del art. 174 del Reglamento; la indemnización y la prima de antigüedad gravadas con la tasa del ISR de tu último sueldo mensual entre ese sueldo, o con la tarifa si son menores que un mes de sueldo (art. 96, último párrafo). Para la exención, una fracción de más de seis meses cuenta como año completo. Con el salario mínimo, las prestaciones mínimas de ley no pagan ISR (fr. I).",
  faqTitle: "Preguntas frecuentes",
  faq: [
    {
      question: "¿Cuánto me toca de finiquito si renuncio?",
      answer:
        "Los días trabajados que no te han pagado, el aguinaldo y las vacaciones proporcionales con su prima vacacional, y las vacaciones de años anteriores que no tomaste. La prima de antigüedad solo si llevas 15 años o más. En el ejemplo de arriba, {resignGross} brutos.",
    },
    {
      question: "¿Qué diferencia hay entre finiquito y liquidación?",
      answer:
        "El finiquito es lo que ya ganaste y se paga en cualquier salida. La liquidación es el finiquito más la indemnización por despido injustificado: 3 meses de salario integrado, la prima de antigüedad y, cuando aplican, 20 días por año.",
    },
    {
      question: "¿Cuándo se pagan los 20 días por año?",
      answer:
        "La ley los da cuando el patrón se niega a reinstalarte (art. 49), o cuando tú terminas la relación por una falta del patrón, como no pagarte o cambiarte las condiciones (art. 51 y 52). Si te despiden y solo reclamas la indemnización, el artículo 48 da 3 meses; muchos convenios suman los 20 días de todos modos.",
    },
    {
      question: "¿Me pagan prima de antigüedad si me despiden con menos de 15 años?",
      answer:
        "Sí. En un despido, justificado o no, se paga con cualquier antigüedad: 12 días por año, con un salario de hasta 2 salarios mínimos ({cap} al día en 2026). Por renuncia solo a partir de 15 años.",
    },
    {
      question: "¿El finiquito paga ISR?",
      answer:
        "Solo lo que pasa de los montos exentos: 30 UMA del aguinaldo ({exemptAguinaldoMax}), 15 UMA de la prima vacacional ({exemptPremiumMax}) y 90 UMA por año de servicio de la indemnización y la prima de antigüedad ({exemptSeparationMax} por año). El sueldo y las vacaciones pagan como tu sueldo de siempre.",
    },
    {
      question: "¿Cuánto tiempo tengo para reclamar?",
      answer:
        "Dos meses desde el despido para reclamar la indemnización o la reinstalación (art. 518), y un año para el resto, como el finiquito o la prima de antigüedad (art. 516). La PROFEDET te asesora gratis.",
    },
  ],
  limits:
    "No incluye salarios caídos (art. 48), reparto de utilidades, horas extra ni prestaciones de tu contrato. Zona de salario mínimo general.",
  linksTitle: "Ver también",
  sourcesTitle: "Fuentes",
  // The salary hub's and the free tools page's link.
  link: "Calculadora de finiquito y liquidación 2026 (México)",
  linkText:
    "Finiquito por renuncia y liquidación por despido: aguinaldo, vacaciones, prima de antigüedad, 3 meses, 20 días por año e ISR.",
} as const;

export const MX_AGUINALDO_WORDS = {
  title: "Calculadora de aguinaldo 2026 (México): proporcional e ISR",
  description:
    "Calcula tu aguinaldo 2026 en México: 15 días o los tuyos, proporcional por días trabajados, exento de 30 UMA e ISR. Con {monthly} al mes son {net} netos.",
  eyebrow: "Aguinaldo en México",
  h1: "Calculadora de aguinaldo 2026 en México",
  lead: "Escribe tu sueldo mensual, tus días de aguinaldo y los días que trabajaste en el año, y mira tu aguinaldo bruto, el ISR y el neto. Con {monthly} al mes y el año completo: {gross} brutos, {net} netos.",
  updated:
    "Actualizado el 15/12/2026 con la Ley Federal del Trabajo, la UMA 2026 ({uma} al día) y la tarifa del ISR 2026.",
  form: {
    title: "Calcula tu aguinaldo",
    monthly: "Sueldo mensual bruto ($)",
    days: "Días de aguinaldo",
    worked: "Días trabajados en 2026",
    result: "Resultado",
    empty: "Escribe tu sueldo mensual para ver tu aguinaldo.",
  },
  rows: {
    daily: "Salario diario",
    gross: "Aguinaldo bruto",
    exempt: "Parte exenta",
    taxed: "Parte gravada",
    isr: "ISR retenido",
    net: "Aguinaldo neto",
  },
  notes: {
    isr96:
      "ISR con el método del art. 174 del Reglamento. Si tu patrón lo suma a tu sueldo del mes (art. 96), serían {isr96}.",
    free: "No paga ISR: no pasa de 30 UMA ({exempt}) o ganas el salario mínimo.",
  },
  deadline: "Se paga antes del 20 de diciembre (art. 87).",
  exampleTitle: "Ejemplo: aguinaldo con {monthly} al mes",
  exampleSteps: [
    "Salario diario: {monthly} ÷ 30 = {daily} (art. 89 de la Ley Federal del Trabajo).",
    "Aguinaldo del año completo: 15 días × {daily} = {gross}.",
    "Exento: 30 UMA × {umaDay} = {exempt}; gravado: {gross} − {exempt} = {taxed}.",
    "ISR (art. 174 del Reglamento): {taxed} ÷ 365 × 30.4 = {month}, que sumado al sueldo del mes sube el ISR en {extra}; la tasa {rate} sobre {taxed} = {isr}.",
    "Aguinaldo neto: {gross} − {isr} = {net}.",
    "Con medio año (182 días): 15 × {daily} × 182 ÷ 365 = {halfGross} brutos, {halfNet} netos.",
  ],
  tableTitle: "Aguinaldo 2026 por sueldo mensual",
  tableIntro: "15 días, el año completo, ISR con el método del art. 174 del Reglamento.",
  tableHead: { monthly: "Sueldo mensual", gross: "Aguinaldo", isr: "ISR", net: "Neto" },
  minimum: "{salary} (salario mínimo)",
  rulesTitle: "Reglas del aguinaldo en 2026",
  rulesHead: { item: "Regla", value: "2026", law: "Ley" },
  rules: [
    { item: "Mínimo", value: "15 días de salario", law: "LFT art. 87" },
    { item: "Fecha límite", value: "Antes del 20 de diciembre", law: "LFT art. 87" },
    {
      item: "Si no trabajaste el año completo",
      value: "La parte proporcional a los días trabajados",
      law: "LFT art. 87",
    },
    { item: "Salario diario", value: "Sueldo mensual ÷ 30", law: "LFT art. 89" },
    { item: "Exento de ISR", value: "30 UMA: {exempt}", law: "LISR art. 93 fr. XIV" },
    {
      item: "ISR de lo que pasa",
      value: "Art. 174 del Reglamento o art. 96",
      law: "LISR art. 96, RLISR art. 174",
    },
  ],
  isrMethod:
    "El art. 174 del Reglamento es opcional para el patrón: lleva la parte gravada a un mes (÷ 365 × 30.4), la suma a tu sueldo mensual, y la tasa del ISR extra se aplica a toda la parte gravada. Con el art. 96 la parte gravada se suma a tu sueldo del mes. Con el salario mínimo, los 15 días de ley no pagan ISR (art. 93 fr. I).",
  faqTitle: "Preguntas frecuentes",
  faq: [
    {
      question: "¿Cuándo se paga el aguinaldo 2026?",
      answer:
        "Antes del 20 de diciembre de 2026: el artículo 87 de la Ley Federal del Trabajo lo fija para todos los trabajadores con patrón.",
    },
    {
      question: "¿Cuánto aguinaldo me toca si no trabajé el año completo?",
      answer:
        "La parte proporcional: 15 días (o los de tu contrato) × salario diario × días trabajados ÷ 365. Con {monthly} al mes y medio año, {halfGross}.",
    },
    {
      question: "¿Cuánto del aguinaldo está exento de ISR en 2026?",
      answer:
        "30 veces la UMA diaria: {exempt}. Solo lo que pasa de ahí paga ISR. Si ganas el salario mínimo, tu aguinaldo de 15 días no paga ISR.",
    },
    {
      question: "¿Me pagan aguinaldo en el finiquito si renuncio o me despiden?",
      answer:
        "Sí, la parte proporcional de los días trabajados en el año, sin importar el motivo de salida. La calculadora de finiquito lo suma con las vacaciones y las demás prestaciones.",
    },
    {
      question: "¿Qué hago si no me pagan el aguinaldo?",
      answer:
        "Pídelo por escrito a tu patrón y, si no paga, acude a la PROFEDET (asesoría gratuita) o al Centro de Conciliación de tu estado. Tienes un año para reclamarlo (art. 516).",
    },
  ],
  linksTitle: "Ver también",
  sourcesTitle: "Fuentes",
  link: "Calculadora de aguinaldo 2026 (México)",
  linkText:
    "Aguinaldo de 15 días o más, proporcional a los días trabajados, con la parte exenta de 30 UMA y el ISR.",
} as const;

// The other pages' links, shared by both calculators and the sueldo neto calculator.
export const MX_LABOR_LINKS = {
  finiquito: "Calculadora de finiquito y liquidación (México)",
  aguinaldo: "Calculadora de aguinaldo (México)",
  net: "Calculadora de sueldo neto 2026 (México)",
  hub: "Calculadora de sueldo por hora, mes y año",
} as const;
