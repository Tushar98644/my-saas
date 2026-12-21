// Public registers print the people to call in the ad itself. Their e-mail addresses and phone numbers are cut out of
// the text before it is stored; the ad's own page has them (GDPR; docs/job-sources.md).

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONES = [
  // +44 20 3960 0649, +1 (203) 803-0071, 00886 2 2345 6789
  /(?<![\d.,$£])(?:\+|00)[1-9]\d{0,2}(?:[\s().-]{0,3}\d){7,12}(?!\d)/g,
  // 020 3960 0649, (02)2345-6789, 0912-345-678: a leading zero and 9 to 11 digits in all, so never a date.
  /(?<![\d.,$£+-])\(?0\d(?:[\s()-]{0,2}\d){7,9}(?![\d-])/g,
  // (203) 803-0071, 203-803-0071, 203.803.0071, 2038030071
  /(?<![\d.,$£+-])(?:1[\s.-])?\(?[2-9]\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?![\d-])/g,
];
// "聯絡人：王小姐" (contact person), to the end of its line.
const CONTACT_LINE = /聯\s?絡\s?(?:人|電\s?話|窗\s?口)[^\n]*/g;

export function withoutPeople(text: string): string {
  let out = text.replace(EMAIL, "").replace(CONTACT_LINE, "");
  for (const phone of PHONES) out = out.replace(phone, "");
  return out
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// "LANDSCAPE LABORER II" as "Landscape Laborer II"; text with any small letter is left as written.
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
