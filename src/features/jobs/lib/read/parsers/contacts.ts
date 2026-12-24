// GDPR: registers print contact people in the ad, so e-mails and phone numbers are cut out.

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONES = [
  /(?<![\d.,$£])(?:\+|00)[1-9]\d{0,2}(?:[\s().-]{0,3}\d){7,12}(?!\d)/g,
  // A leading zero and 9 to 11 digits in all, so never a date.
  /(?<![\d.,$£+-])\(?0\d(?:[\s()-]{0,2}\d){7,9}(?![\d-])/g,
  /(?<![\d.,$£+-])(?:1[\s.-])?\(?[2-9]\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?![\d-])/g,
];
const CONTACT_LINE = /聯\s?絡\s?(?:人|電\s?話|窗\s?口)[^\n]*/g;

export function withoutPeople(text: string): string {
  let out = text.replace(EMAIL, "").replace(CONTACT_LINE, "");
  for (const phone of PHONES) out = out.replace(phone, "");
  return out
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Text with any small letter is left as written.
export function calmCase(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (/\p{Ll}/u.test(clean) || !/[A-Z]{4}/.test(clean)) return clean;
  return clean.replace(/[A-Z][A-Z'’]*/g, (word, at: number) => {
    if (/^(?:I{1,3}|IV|VI{0,3}|LLC|LLP|LP|PLLC|USA|US|HVAC|CDL|RV|AC)$/.test(word)) return word;
    if (clean[at - 1] === " " && /^(?:OF|AND|THE|FOR|IN|AT|TO|A)$/.test(word))
      return word.toLowerCase();
    return word[0] + word.slice(1).toLowerCase();
  });
}
