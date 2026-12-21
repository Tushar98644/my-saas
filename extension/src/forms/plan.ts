import { findPlaces, rightsRegionOf } from "@/features/eligibility/lib/places";
import {
  customAnswer,
  payText,
  type ApplyAnswers,
  type Pay,
} from "@/features/extension/lib/answers";
import type { FillContact, FillDate, FillJob, FillProfile } from "@/features/extension/lib/types";
import {
  classify,
  isYesNoQuestion,
  type AnswerField,
  type SchoolField,
  type Target,
  type WorkField,
} from "./classify";
import type { Question } from "./scan";

export type Want =
  | { kind: "text"; value: string }
  // Pick the option that reads like one of these, in order (a select, radios, a combobox, a list).
  | { kind: "choice"; values: string[] }
  | { kind: "yes"; value: boolean }
  | { kind: "check"; value: boolean }
  | { kind: "file" };

// Where an answer typed in the panel is kept, so the next form gets it without asking.
export type Store =
  | { kind: "answer"; field: AnswerField }
  | { kind: "rights"; place: string; need: "authorized" | "sponsorship" }
  | { kind: "custom"; question: string };

export type AskInput = "text" | "yesno" | "choice" | "multi" | "pay";

export type Planned =
  | { status: "fill"; question: Question; target: Target; want: Want }
  | { status: "ask"; question: Question; target: Target; store: Store; input: AskInput }
  | { status: "draft"; question: Question; target: Target }
  | { status: "protected"; question: Question; target: Target }
  // Otto fills this from the resume, and the resume has nothing for it.
  | { status: "missing"; question: Question; target: Target }
  | { status: "skip"; question: Question; target: Target };

export type PostContext = { title: string; company: string; location: string; text: string };

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function norm(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// The option that answers: yes or no by its first word; otherwise the closest wording, tried in order.
export function pickOption(options: readonly string[], want: Want): number {
  if (options.length === 0) return -1;
  if (want.kind === "yes") {
    const pattern = want.value ? /^(?:yes|y|true)\b/ : /^(?:no|n|false)\b/;
    return options.findIndex((option) => pattern.test(norm(option)));
  }
  if (want.kind !== "choice" && want.kind !== "text") return -1;
  const values = want.kind === "choice" ? want.values : [want.value];
  const normalized = options.map(norm);
  for (const raw of values) {
    const value = norm(raw);
    if (!value) continue;
    const exact = normalized.indexOf(value);
    if (exact >= 0) return exact;
    const starts = normalized.findIndex(
      (option) => option.startsWith(value) || value.startsWith(option),
    );
    if (starts >= 0 && normalized[starts]!.length > 1) return starts;
    const within = normalized.findIndex(
      (option) => option.length > 2 && (option.includes(value) || value.includes(option)),
    );
    if (within >= 0) return within;
  }
  // Last, the shortest option holding every telling word ("University of Texas at Austin" in "University of Texas, Austin").
  for (const raw of values) {
    const words = significantWords(raw);
    if (words.length === 0) continue;
    let best = -1;
    normalized.forEach((option, index) => {
      const own = new Set(option.split(" "));
      if (!words.every((word) => own.has(word))) return;
      if (best < 0 || option.length < normalized[best]!.length) best = index;
    });
    if (best >= 0) return best;
  }
  return -1;
}

const STOP_WORDS = new Set(["of", "the", "at", "and", "in", "for", "a", "an", "de"]);

export function significantWords(text: string): string[] {
  return norm(text)
    .split(" ")
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

const DEGREE_LEVELS: [RegExp, string[]][] = [
  [/\bph\.?\s?d\b|\bdoctor|\bdphil\b/i, ["doctor", "phd", "ph d"]],
  [/\bm\.?\s?b\.?\s?a\b/i, ["mba", "master of business", "master"]],
  [/\bmaster|\bm\.?\s?(?:s|sc|a|tech|eng|e|phil|com|ca)\b\.?|\bpost ?grad/i, ["master"]],
  [/\bbachelor|\bb\.?\s?(?:s|sc|a|tech|e|eng|com|ca|ba|ba)\b\.?|\bundergrad/i, ["bachelor"]],
  [/\bassociate/i, ["associate"]],
  [/\bdiploma/i, ["diploma"]],
  [/\bhigh school|\bsecondary|\b12th\b|\bhsc\b|\bged\b/i, ["high school", "secondary"]],
];

export function degreeChoices(degree: string): string[] {
  const found = DEGREE_LEVELS.find(([pattern]) => pattern.test(degree));
  return [degree, ...(found ? found[1] : [])].filter(Boolean);
}

function monthText(question: Question, date: FillDate | null): Want | null {
  if (!date?.month) return null;
  const name = MONTHS[date.month - 1]!;
  if (question.kind === "text" || question.kind === "combobox") {
    return { kind: "text", value: String(date.month).padStart(2, "0") };
  }
  return {
    kind: "choice",
    values: [name, name.slice(0, 3), String(date.month).padStart(2, "0"), String(date.month)],
  };
}

function yearText(question: Question, date: FillDate | null): Want | null {
  if (!date) return null;
  const year = String(date.year);
  return question.kind === "text"
    ? { kind: "text", value: year }
    : { kind: "choice", values: [year] };
}

function dateText(date: FillDate | null): string {
  if (!date) return "";
  return date.month ? `${String(date.month).padStart(2, "0")}/${date.year}` : String(date.year);
}

function asText(question: Question, value: string, extra: string[] = []): Want | null {
  if (!value) return null;
  if (question.kind === "text" || question.kind === "textarea") return { kind: "text", value };
  return { kind: "choice", values: [value, ...extra] };
}

function yesNo(question: Question, value: boolean | null): Want | null {
  if (value === null) return null;
  if (question.kind === "text" || question.kind === "textarea") {
    return { kind: "text", value: value ? "Yes" : "No" };
  }
  return { kind: "yes", value };
}

// A list of dialling codes beside the phone ("Country code": "United States (+1)"): the phone's own code,
// the person's country first where several share it. Norm drops the "+", so the option is named whole.
const DIAL_CODE_LABEL = /\b(?:country|dial(?:l?ing)?|calling|phone|area)\s*code\b/i;

function dialCodeWant(question: Question, contact: FillContact): Want | null {
  const country = countryName(contact.country);
  const code = /^\s*(?:\+|00)(\d{1,3})\b/.exec(contact.phone)?.[1];
  if (!code) return country ? { kind: "choice", values: [country] } : null;
  const own = new RegExp(`(?:^|[^\\d])\\+\\s?${code}(?!\\d)|\\(\\s*${code}\\s*\\)`);
  const listed = question.options.filter((option) => own.test(option));
  if (listed.length === 0) return null;
  const home = country
    ? listed.find((option) => norm(option).startsWith(norm(country)))
    : undefined;
  const usual =
    code === "1" ? listed.find((option) => /united states|\busa?\b/i.test(option)) : undefined;
  return { kind: "choice", values: [home ?? usual ?? listed[0]!] };
}

// "Other" only where the form says to pick it for a school it doesn't list.
function otherIfAsked(question: Question): string[] {
  return /\bother\b/i.test(question.label) ? ["other"] : [];
}

function workEntry(question: Question, fill: FillProfile): FillJob | undefined {
  return fill.work[question.index] ?? (question.index === 0 ? fill.work[0] : undefined);
}

function workWant(question: Question, fill: FillProfile, field: WorkField): Want | null {
  const job = workEntry(question, fill);
  if (!job) return null;
  switch (field) {
    case "company":
    case "title":
    case "location":
    case "description":
      return asText(question, job[field]);
    case "current":
      return { kind: "check", value: job.current };
    case "startMonth":
      return monthText(question, job.start);
    case "startYear":
      return yearText(question, job.start);
    case "endMonth":
      return job.current ? null : monthText(question, job.end);
    case "endYear":
      return job.current ? null : yearText(question, job.end);
    case "start":
      return asText(question, dateText(job.start));
    case "end":
      return job.current ? null : asText(question, dateText(job.end));
  }
}

function schoolWant(question: Question, fill: FillProfile, field: SchoolField): Want | null {
  const school = fill.education[question.index];
  if (!school) return null;
  switch (field) {
    case "school":
      return asText(question, school.school, otherIfAsked(question));
    case "degree":
      return school.degree ? { kind: "choice", values: degreeChoices(school.degree) } : null;
    case "field":
      return asText(question, school.field, otherIfAsked(question));
    case "startMonth":
      return monthText(question, school.start);
    case "startYear":
      return yearText(question, school.start);
    case "endMonth":
      return monthText(question, school.end);
    case "endYear":
      return yearText(question, school.end);
    case "start":
      return asText(question, dateText(school.start));
    case "end":
      return asText(question, dateText(school.end));
  }
}

// What a list of websites gets, one link per entry; LinkedIn and X have fields of their own.
export function websiteLinks(contact: FillContact): string[] {
  return [
    ...new Set([contact.portfolio, contact.website, contact.github].map((link) => link.trim())),
  ].filter(Boolean);
}

// The one question a resume without a place is asked, whatever each form calls its city field.
export const CITY_QUESTION = "Your city";

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code: string): string {
  try {
    return code ? (countryNames.of(code) ?? code) : "";
  } catch {
    return code;
  }
}

// The country a work-rights question asks about: named in it, else where the job is, else home.
export function placeKey(label: string, post: PostContext | null, home: string): string {
  const fromText = (text: string) => {
    for (const { place } of findPlaces(text)) {
      if (place.kind === "group") {
        if (place.group === "eu") return "EU";
        continue;
      }
      return place.code;
    }
    return null;
  };
  // "Sponsorship to remain in your current location" asks about where the person lives.
  const here = /\b(?:your|current) (?:current )?(?:location|country)\b|\bwhere you (?:live|are)\b/i;
  const homeKey = home.toUpperCase() || "US";
  return (
    fromText(label) ??
    (here.test(label) ? homeKey : null) ??
    (post ? fromText(post.location) : null) ??
    homeKey
  );
}

function rightsAnswer(
  answers: ApplyAnswers,
  key: string,
  need: "authorized" | "sponsorship",
): boolean | null {
  const own = answers.workRights[key]?.[need];
  if (own !== undefined && own !== null) return own;
  if (key.length === 2 && rightsRegionOf({ kind: "country", code: key }) === "eu") {
    return answers.workRights.EU?.[need] ?? null;
  }
  return null;
}

const COUNTRY_ALIASES = /^(?:america|the states|britain|great britain|holland)$/i;

function countryWord(text: string, code: string): boolean {
  const word = norm(text);
  return (
    text.replace(/\./g, "").length <= 3 ||
    COUNTRY_ALIASES.test(word) ||
    word === norm(countryName(code))
  );
}

// Whether the country the person lives in is the one (or among the ones) a question names; null when Otto can't tell.
export function locatedIn(label: string, home: string): boolean | null {
  const code = home.toUpperCase();
  if (!code) return null;
  const places = findPlaces(label);
  if (places.length === 0) return null;
  let known = true;
  for (const { place, text } of places) {
    if (place.kind === "country") {
      // "Austin" and "Texas" name a city and a state: only a country's own name says where in it they are.
      if (!countryWord(text, place.code)) known = false;
      else if (place.code === code) return true;
    } else if (place.group === "eu") {
      if (rightsRegionOf({ kind: "country", code }) === "eu") return true;
    } else known = false;
  }
  return known ? false : null;
}

function payWant(question: Question, pay: Pay | null): Want | null {
  if (!pay) return null;
  const text = `${question.label} ${question.hints}`;
  const lakhs = /\blpa\b|lakh|lac\b/i.test(text);
  const digits =
    question.inputType === "number" || /\b(?:numbers? only|numeric|digits)\b/i.test(text);
  return asText(question, payText(pay, { lakhs, digits }));
}

function answerWant(question: Question, answers: ApplyAnswers, field: AnswerField): Want | null {
  switch (field) {
    case "noticePeriod":
      return asText(question, answers.noticePeriod);
    case "startDate":
      return asText(question, answers.startDate);
    case "heardFrom":
      return asText(question, answers.heardFrom, [
        "company website",
        "careers page",
        "career site",
        "website",
        "other",
      ]);
    case "relocate":
      return yesNo(question, answers.relocate);
    case "currentPay":
      return payWant(question, answers.currentPay);
    case "expectedPay":
      return payWant(question, answers.expectedPay);
  }
}

function askInput(question: Question, store: Store): AskInput {
  if (store.kind === "rights" || (store.kind === "answer" && store.field === "relocate"))
    return "yesno";
  if (store.kind === "answer" && (store.field === "currentPay" || store.field === "expectedPay")) {
    return question.options.length > 0 ? "choice" : "pay";
  }
  if (question.kind === "checkbox") return "multi";
  if (question.kind === "yesno") return "yesno";
  if (question.options.length > 0) return "choice";
  // A list Otto can't read before it opens, asking a yes or no question.
  if (
    (question.kind === "combobox" || question.kind === "dropdown") &&
    isYesNoQuestion(question.label)
  ) {
    return "yesno";
  }
  return "text";
}

function customWant(question: Question, saved: string): Want {
  if (question.kind === "checkbox") return { kind: "choice", values: saved.split("\n") };
  if (question.kind === "yesno") return { kind: "yes", value: /^y/i.test(saved) };
  if (
    question.kind !== "text" &&
    question.kind !== "textarea" &&
    /^(?:yes|no)$/i.test(saved.trim())
  ) {
    return { kind: "yes", value: /^y/i.test(saved) };
  }
  return question.kind === "text" || question.kind === "textarea"
    ? { kind: "text", value: saved }
    : { kind: "choice", values: [saved] };
}

export function planField(
  question: Question,
  fill: FillProfile,
  post: PostContext | null,
): Planned {
  const target = classify(question);
  const fillWith = (want: Want | null): Planned | null =>
    want ? { status: "fill", question, target, want } : null;
  const missing: Planned = { status: "missing", question, target };
  const skip: Planned = { status: "skip", question, target };
  const ask = (store: Store): Planned => ({
    status: "ask",
    question,
    target,
    store,
    input: askInput(question, store),
  });
  switch (target.kind) {
    case "protected":
      return { status: "protected", question, target };
    case "skip":
      return skip;
    case "free":
      return { status: "draft", question, target };
    case "summary":
      return fillWith(asText(question, fill.summary?.trim() ?? "")) ?? missing;
    case "resume":
      return { status: "fill", question, target, want: { kind: "file" } };
    case "contact": {
      if (
        (target.field === "phone" || target.field === "country") &&
        question.kind !== "text" &&
        question.kind !== "textarea" &&
        DIAL_CODE_LABEL.test(question.label)
      ) {
        return fillWith(dialCodeWant(question, fill.contact)) ?? missing;
      }
      const value = fill.contact[target.field];
      const shown =
        target.field === "country"
          ? countryName(value)
          : target.field === "phone" && /\bphone-number\b/i.test(question.hints)
            ? // Workday asks for the country code in a list of its own: the number goes in without it.
              value.replace(/^\+\d{1,3}[\s.-]+/, "")
            : value;
      // A list of places that spells the state its own way ("Austin, Texas, United States") still has the city.
      const city = target.field === "location" && fill.contact.city ? [fill.contact.city] : [];
      const found = fillWith(asText(question, shown, city));
      if (found) return found;
      if (target.field !== "city" && target.field !== "location") return missing;
      // A resume with no place: the city is asked once, then every form's city or location gets it.
      const saved = customAnswer(fill.answers, CITY_QUESTION)?.trim() ?? "";
      if (saved) {
        const country = countryName(fill.contact.country);
        const place =
          target.field === "location" &&
          country &&
          !saved.toLowerCase().includes(country.toLowerCase())
            ? `${saved}, ${country}`
            : saved;
        return fillWith(asText(question, place, [saved])) ?? missing;
      }
      // Asked even where optional: one answer serves every form after it.
      return ask({ kind: "custom", question: CITY_QUESTION });
    }
    case "current":
      return fillWith(asText(question, fill.current?.[target.field] ?? "")) ?? missing;
    case "work": {
      // A current job has no end date to give.
      const ends = /^end/.test(target.field) && workEntry(question, fill)?.current;
      return fillWith(workWant(question, fill, target.field)) ?? (ends ? skip : missing);
    }
    case "school":
      return fillWith(schoolWant(question, fill, target.field)) ?? missing;
    case "link":
      return (
        fillWith(asText(question, websiteLinks(fill.contact)[question.index] ?? "")) ?? missing
      );
    case "answer":
      return (
        fillWith(answerWant(question, fill.answers, target.field)) ??
        ask({ kind: "answer", field: target.field })
      );
    case "rights": {
      const place = placeKey(question.label, post, fill.contact.country);
      return (
        fillWith(yesNo(question, rightsAnswer(fill.answers, place, target.need))) ??
        ask({ kind: "rights", place, need: target.need })
      );
    }
    case "located": {
      const saved = customAnswer(fill.answers, question.label);
      if (saved !== null)
        return { status: "fill", question, target, want: customWant(question, saved) };
      const here = yesNo(question, locatedIn(question.label, fill.contact.country));
      if (here) return { status: "fill", question, target, want: here };
      return question.required ? ask({ kind: "custom", question: question.label }) : skip;
    }
    case "custom": {
      const saved = customAnswer(fill.answers, question.label);
      if (saved !== null)
        return { status: "fill", question, target, want: customWant(question, saved) };
      // Only a required question is asked; an optional one stays for the person.
      return question.required ? ask({ kind: "custom", question: question.label }) : skip;
    }
  }
}

export function planForm(
  questions: readonly Question[],
  fill: FillProfile,
  post: PostContext | null,
): Planned[] {
  return questions.map((question) => planField(question, fill, post));
}

export function wantForAnswer(question: Question, store: Store, answer: string): Want | null {
  if (store.kind === "custom") return customWant(question, answer);
  if (store.kind === "rights" || (store.kind === "answer" && store.field === "relocate")) {
    return yesNo(question, /^y/i.test(answer));
  }
  return asText(question, answer);
}

const DATE_PARTS: Partial<Record<WorkField | SchoolField, string>> = {
  startMonth: "Start month",
  startYear: "Start year",
  endMonth: "End month",
  endYear: "End year",
  start: "Start date",
  end: "End date",
};
// Labels that only make sense beside their box: Workday's "Month" and "Year", a list's "URL".
const BARE_LABEL = /^(?:month|year|mm|yyyy|from|to|date|url|link)?$/i;

// A name for a field the person must fill, saying which job or school when the form lists several.
export function fieldName(question: Question, target: Target, fill: FillProfile): string {
  const bare = BARE_LABEL.test(question.label.trim());
  if (target.kind === "link") return bare ? `Website ${question.index + 1}` : question.label;
  if (target.kind !== "work" && target.kind !== "school") return question.label;
  const name = (bare ? DATE_PARTS[target.field] : null) ?? question.label;
  const job = target.kind === "work" ? workEntry(question, fill) : undefined;
  const school = target.kind === "school" ? fill.education[question.index] : undefined;
  const of = job ? job.company || job.title : school ? school.school || school.degree : "";
  return of ? `${name} (${of})` : name;
}

// Required fields the resume has nothing for and nobody has filled yet: the card lists them.
export function leftEmpty(
  planned: readonly Planned[],
  fill: FillProfile,
  isEmpty: (question: Question) => boolean,
): string[] {
  const names = planned
    .filter((item) => item.status === "missing" && item.question.required && isEmpty(item.question))
    .map((item) => fieldName(item.question, item.target, fill));
  return [...new Set(names)];
}
