/** @jsxImportSource @/lean */
// Parts the salary hub and amount pages share for Brazil: the calculator's choice of CLT week (src/lib/pay/clt.ts),
// read by src/lean/client/calc.ts.
import { CLT_WEEKS, type CltWeek } from "@/lib/pay/clt";
import { CLT_WORDS } from "@/lib/pay/local-words";

export function CltSelect({ today }: { today: CltWeek }) {
  return (
    <label>
      {CLT_WORDS.calc.label}
      <select name="j">
        {CLT_WEEKS.map((week) => (
          <option value={String(week.divisor)} selected={week === today}>
            {CLT_WORDS.calc.options[week.hours]}
          </option>
        ))}
      </select>
    </label>
  );
}
