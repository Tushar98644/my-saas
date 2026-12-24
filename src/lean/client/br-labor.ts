import {
  BRL,
  LABOR_FORM_ID,
  LABOR_KINDS,
  laborResult,
} from "@/features/salaries/lib/br-labor-form";
import { parseComma, runForm, written, type Fields } from "./answer";

for (const kind of LABOR_KINDS) {
  const form = document.querySelector<HTMLFormElement>(`form#${LABOR_FORM_ID[kind]}`);
  if (form)
    runForm(
      form,
      (fields: Fields) => {
        const result = laborResult(kind, fields as Record<string, string>);
        return result && { rows: written(BRL, result.rows), note: result.note };
      },
      parseComma,
    );
}
