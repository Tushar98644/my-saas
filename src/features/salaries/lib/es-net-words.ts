import DATA from "@/data/salaries/es-net.json";

// Words for Spain's sueldo neto calculator (src/lean/pages/salary-es-net.tsx), its script
// (src/lean/client/es-net.ts), the line on each yearly amount page in Spanish (src/lean/pages/salary-amount.tsx),
// the salary hub and the free tools page. Spanish alone: the page has no other language. {placeholders} are amounts
// the pages work out from src/features/salaries/lib/es-net.ts.

// The calculator's slug under /es/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const ES_NET_SLUG = "calculadora-sueldo-neto";

export const ES_NET_WORDS = DATA;
