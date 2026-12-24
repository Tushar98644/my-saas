// A CTC up to 100 is read as lakhs (12 is ₹12,00,000). data-i says how far a CTC goes.
import {
  IN_MAX_CTC,
  inHand,
  inHandRows,
  parseCtc,
  type PfBasis,
} from "@/features/salaries/lib/in-tax";
import { runForm } from "./answer";

const form = document.querySelector<HTMLFormElement>("form#ih");
const ctc = form?.querySelector<HTMLInputElement>("[name=a]");
if (form && ctc)
  runForm(
    form,
    ({ a = "", p, t }) => {
      const example = a.trim() === "";
      const value = parseCtc(example ? ctc.placeholder : a);
      if (!value) return null;
      const { i: text, n: note = "" } = form.dataset;
      if (value > IN_MAX_CTC) return { wrong: "a", text };
      const pay = inHand(value, { pf: p as PfBasis, professionalTax: Number(t || 0) });
      return { rows: inHandRows(pay), note, example };
    },
    parseCtc,
  );
