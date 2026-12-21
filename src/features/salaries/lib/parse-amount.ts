// Reads an amount the way the page's language writes it: the other mark and spaces only group digits.
// Used by the lean pages' calculator script (src/lean/client/calc.ts).
export function parseAmount(text: string, decimal: "." | "," = "."): number | null {
  const group = decimal === "." ? "," : ".";
  const plain = text
    .replace(/[\s  ]/g, "")
    .split(group)
    .join("")
    .replace(decimal, ".")
    .replace(/^[^\d.]+|[^\d.]+$/g, "");
  const value = Number(plain);
  return plain && Number.isFinite(value) && value > 0 ? value : null;
}

// The decimal mark of an Intl locale tag: "," for fr-FR and de-DE, "." for en-US.
export function decimalMarkOf(tag: string): "." | "," {
  const part = new Intl.NumberFormat(tag).formatToParts(1.5).find((p) => p.type === "decimal");
  return part?.value === "," ? "," : ".";
}
