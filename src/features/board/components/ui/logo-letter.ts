// The first letter of a company's name (skipping "The", digits and symbols), or a middle dot when it has no letter.
export function logoLetter(company: string): string {
  const words = company.match(/\p{L}+/gu) ?? [];
  const word = words.length > 1 && words[0]!.toLowerCase() === "the" ? words[1]! : words[0];
  return word ? Array.from(word)[0]!.toLocaleUpperCase() : "\u00b7";
}
