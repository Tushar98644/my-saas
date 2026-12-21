import DATA from "@/data/salaries/mx-net.json";

// Words for Mexico's sueldo neto calculator (src/lean/pages/salary-mx-net.tsx), its script
// (src/lean/client/mx-net.ts), the Spanish salary hub and the free tools page. Spanish alone, under /es.
// {placeholders} are amounts the page works out from src/features/salaries/lib/mx-net.ts.

// The calculator's slug under /es/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const MX_NET_SLUG = "calculadora-sueldo-neto-mexico";

export const MX_NET_WORDS = DATA;
