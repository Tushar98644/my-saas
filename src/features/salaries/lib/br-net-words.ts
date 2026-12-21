import DATA from "@/data/salaries/br-net.json";

// Words for Brazil's salário líquido calculator (src/lean/pages/salary-net.tsx), its script
// (src/lean/client/br-net.ts), the line on each monthly amount page (src/lean/pages/salary-amount.tsx), the salary
// hub and the free tools page. Portuguese alone: the page has no other language. {placeholders} are amounts the
// pages work out from src/features/salaries/lib/br-net.ts.

// The calculator's slug under /pt-br/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const BR_NET_SLUG = "calculadora-salario-liquido";

export const BR_NET_WORDS = DATA;
