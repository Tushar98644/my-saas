// The other mark and spaces only group digits.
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

export function decimalMarkOf(tag: string): "." | "," {
  const part = new Intl.NumberFormat(tag).formatToParts(1.5).find((p) => p.type === "decimal");
  return part?.value === "," ? "," : ".";
}
