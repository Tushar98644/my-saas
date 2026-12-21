// Lowercase ASCII words, so "Zürich", "Zurich" and "ZURICH" read alike; "St." and "Saint" too. Apart from the city
// list, so the browser can read typed places the same way.
export function cityKey(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bsaint\b/g, "st")
    .replace(/\bsainte\b/g, "ste")
    .replace(/\bft\b/g, "fort")
    .replace(/\bmt\b/g, "mount")
    .trim();
}
