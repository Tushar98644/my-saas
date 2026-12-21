import DATA from "@/data/salaries/mx-labor.json";

// Words for Mexico's finiquito and aguinaldo calculators (src/lean/pages/salary-mx-labor.tsx), their script
// (src/lean/client/mx-labor.ts), the Spanish salary hub and the free tools page. Spanish alone, under /es.
// {placeholders} are amounts the page works out from src/features/salaries/lib/mx-labor.ts.

// The calculators' slugs under /es/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const MX_FINIQUITO_SLUG = "calculadora-finiquito-mexico";
export const MX_AGUINALDO_SLUG = "calculadora-aguinaldo-mexico";

export const MX_LABOR_SOURCES = DATA.sources;
export const MX_FINIQUITO_WORDS = DATA.finiquito;
export const MX_AGUINALDO_WORDS = DATA.aguinaldo;

// The other pages' links, shared by both calculators and the sueldo neto calculator.
export const MX_LABOR_LINKS = DATA.links;
