export function logoLetter(company: string): string {
  const words = company.match(/\p{L}+/gu) ?? [];
  const word = words.length > 1 && words[0]!.toLowerCase() === "the" ? words[1]! : words[0];
  return word ? Array.from(word)[0]!.toLocaleUpperCase() : "\u00b7";
}
