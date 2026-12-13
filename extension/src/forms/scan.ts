import {
  all,
  deepAll,
  hostOf,
  oneLine,
  parentOf,
  scopeOf,
  textOf,
  type PageNode,
  type PageScope,
} from "../page/dom";
import { PLATFORMS, type FormPlatform } from "./platforms";

export type ControlKind =
  | "text"
  | "textarea"
  | "select"
  | "radio"
  | "checkbox"
  | "file"
  // Type to filter, then pick (Greenhouse's react-select, Workday's prompts).
  | "combobox"
  // Ashby's Yes and No buttons.
  | "yesno"
  // A button that opens a list (Workday).
  | "dropdown";

export type Question = {
  key: string;
  kind: ControlKind;
  label: string;
  // The control's name, id and automation id, for hints the label doesn't give.
  hints: string;
  inputType: string;
  autocomplete: string;
  required: boolean;
  options: string[];
  // Ancestor ids and classes, to tell a self-identification section from the rest.
  section: string;
  // The nth entry of a repeated block (work history, education), from ids like "school--1".
  index: number;
  nodes: PageNode[];
};

const SKIP_TYPES = new Set(["hidden", "submit", "button", "reset", "image", "search", "password"]);
const MAX_QUESTIONS = 150;

function attr(node: PageNode, name: string): string {
  return node.getAttribute(name) ?? "";
}

function byId(root: PageNode | PageScope, id: string): PageNode | null {
  return id ? root.querySelector(`[id="${id.replace(/"/g, '\\"')}"]`) : null;
}

// Where a control's ids are looked up: the shadow root it sits in (a web component's), else the page.
function idScope(root: PageNode, node: PageNode): PageNode | PageScope {
  return scopeOf(node) ?? root;
}

function forLabel(root: PageNode, node: PageNode): PageNode | null {
  const id = attr(node, "id");
  return id ? idScope(root, node).querySelector(`label[for="${id.replace(/"/g, '\\"')}"]`) : null;
}

// Label text without the "*" or "✱" of a required field.
export function cleanLabel(text: string): string {
  return oneLine(text)
    .replace(/\s*[*✱]+\s*$/u, "")
    .replace(/\s*\((?:required|optional)\)\s*$/i, "")
    .trim();
}

// Up through the page, stepping out of a web component's shadow root to the component.
function ancestors(node: PageNode, depth = 12): PageNode[] {
  const out: PageNode[] = [];
  for (let up = parentOf(node); up && out.length < depth; up = parentOf(up)) out.push(up);
  return out;
}

function container(platform: FormPlatform, node: PageNode): PageNode | null {
  return ancestors(node).find((up) => PLATFORMS[platform].isContainer(up)) ?? null;
}

// The question's own label element in its container; for a group of options, its legend comes first.
function labelNode(platform: FormPlatform, box: PageNode | null, grouped = false): PageNode | null {
  if (!box) return null;
  const selectors = grouped ? ["legend", ...PLATFORMS[platform].label] : PLATFORMS[platform].label;
  for (const selector of selectors) {
    for (const found of all(box, selector)) {
      // A label tied to one option ("Yes"), or wrapped around it, names the option, not the question.
      const target = found.getAttribute("for");
      const ofOption =
        (target && box.querySelector(`[id="${target}"]`)) || found.querySelector("input");
      if (grouped && found.tagName === "LABEL" && ofOption) continue;
      if (cleanLabel(textOf(found))) return found;
    }
  }
  return null;
}

// A group of options named by its fieldset or radiogroup ("aria-labelledby"), as Workable's are.
function groupName(root: PageNode, node: PageNode): string {
  const group = ancestors(node, 5).find(
    (up) => up.tagName === "FIELDSET" || attr(up, "role") === "radiogroup",
  );
  const ids = group ? attr(group, "aria-labelledby").split(/\s+/).filter(Boolean) : [];
  return ids
    .map((id) => cleanLabel(textOf(byId(group ? idScope(root, group) : root, id))))
    .join(" ")
    .trim();
}

function containerLabel(platform: FormPlatform, box: PageNode | null, grouped = false): string {
  return cleanLabel(textOf(labelNode(platform, box, grouped)));
}

function ownLabel(root: PageNode, node: PageNode, depth = 0): string {
  const scope = idScope(root, node);
  const labelledBy = attr(node, "aria-labelledby")
    .split(/\s+/)
    .map((id) => cleanLabel(textOf(byId(scope, id))))
    .filter(Boolean)
    .join(" ");
  if (labelledBy) return labelledBy;
  const text = cleanLabel(textOf(forLabel(root, node)));
  if (text) return text;
  return cleanLabel(attr(node, "aria-label")) || componentLabel(root, node, depth);
}

// A control inside a web component: the component's one label (a slot often carries the words), else what the
// page names the component by: its label, aria-label or "label" attribute.
function componentLabel(root: PageNode, node: PageNode, depth: number): string {
  const scope = scopeOf(node);
  const host = hostOf(node);
  if (!scope || !host || depth > 4) return "";
  const labels = all(scope, "label");
  if (labels.length === 1 && all(scope, "input, textarea, select").length === 1) {
    const text = cleanLabel(textOf(labels[0]));
    if (text) return text;
  }
  return ownLabel(root, host, depth + 1) || cleanLabel(attr(host, "label"));
}

function optionLabel(root: PageNode, node: PageNode): string {
  const own = ownLabel(root, node);
  if (own) return own;
  const wrap = ancestors(node, 3).find((up) => up.tagName === "LABEL");
  return cleanLabel(textOf(wrap)) || attr(node, "value");
}

function sectionOf(node: PageNode): string {
  return ancestors(node, 20)
    .map((up) => `${attr(up, "id")} ${attr(up, "class")} ${attr(up, "data-automation-id")}`)
    .join(" ")
    .toLowerCase();
}

function isRequired(node: PageNode, label: PageNode | null): boolean {
  const raw = oneLine(textOf(label));
  const host = hostOf(node);
  return (
    node.getAttribute("required") !== null ||
    attr(node, "aria-required") === "true" ||
    (host !== null &&
      (host.getAttribute("required") !== null || attr(host, "aria-required") === "true")) ||
    /[*✱]\s*$/u.test(raw) ||
    /\(required\)/i.test(raw) ||
    /(?:^|[\s_])_?required/i.test(label?.getAttribute("class") ?? "")
  );
}

// Greenhouse counts repeated blocks from 0 ("school--0"), Workday from 1 ("workExperience-1", "webAddress-1").
function indexOf(hints: string, section: string): number {
  const workday = /(?:workexperience|education|webaddress)-(\d+)/i.exec(`${hints} ${section}`);
  if (workday) return Math.max(0, Number(workday[1]) - 1);
  const match = /--(\d+)\b|\[(\d+)\]/.exec(hints);
  return match ? Number(match[1] ?? match[2]) : 0;
}

function kindOf(node: PageNode): ControlKind | null {
  const tag = node.tagName;
  if (tag === "TEXTAREA") return "textarea";
  if (tag === "SELECT") return "select";
  if (tag === "BUTTON") {
    if (attr(node, "data-option")) return "yesno";
    return attr(node, "aria-haspopup") === "listbox" ? "dropdown" : null;
  }
  if (tag !== "INPUT") return null;
  const type = attr(node, "type").toLowerCase() || "text";
  if (SKIP_TYPES.has(type)) return null;
  if (type === "radio") return "radio";
  if (type === "checkbox") return "checkbox";
  if (type === "file") return "file";
  // Lever's location box only keeps a place picked from its own suggestions.
  if (
    attr(node, "role") === "combobox" ||
    attr(node, "data-automation-id") === "searchBox" ||
    /(?:^|\s)location-input(?:\s|$)/.test(attr(node, "class"))
  ) {
    return "combobox";
  }
  return "text";
}

// Controls a person never answers: react-select's hidden "required" twins, captchas, phone-country search boxes.
function ignored(node: PageNode): boolean {
  const hints = `${attr(node, "id")} ${attr(node, "name")} ${attr(node, "class")}`.toLowerCase();
  if (/recaptcha|captcha|honeypot|iti__search/.test(hints)) return true;
  if (attr(node, "aria-hidden") === "true" && attr(node, "tabindex") === "-1") {
    // Styled radios and checkboxes hide the real input behind their own look (Workable's Yes and No).
    const kind = kindOf(node);
    return kind !== "file" && kind !== "checkbox" && kind !== "radio";
  }
  return false;
}

// Controls inside web components' open shadow roots count too (SmartRecruiters' apply form).
export function scanQuestions(platform: FormPlatform, root: PageNode, form: PageNode): Question[] {
  const controls = deepAll(
    form,
    "input, textarea, select, button[data-option], button[aria-haspopup='listbox']",
  );
  const questions: Question[] = [];
  const groups = new Map<string, Question>();
  for (const node of controls) {
    if (questions.length >= MAX_QUESTIONS) break;
    const kind = kindOf(node);
    if (!kind || ignored(node)) continue;
    const box = container(platform, node);
    // Ashby keeps a hidden checkbox behind its Yes and No buttons.
    if (kind === "checkbox" && box?.querySelector("button[data-option]")) continue;
    const name = attr(node, "name");
    const automation = attr(node, "data-automation-id");
    // Ashby names a system field on its wrapper ("_systemfield_location") and not on the input.
    // A web component's inner control goes by the component's id and name ("first-name-input").
    const host = hostOf(node);
    const hints = [
      name,
      attr(node, "id"),
      automation,
      attr(node, "data-testid"),
      box ? attr(box, "data-automation-id") : "",
      box ? attr(box, "data-field-path") : "",
      host ? attr(host, "id") : "",
      host ? attr(host, "name") : "",
    ]
      .filter(Boolean)
      .join(" ");
    const grouped = kind === "radio" || kind === "checkbox" || kind === "yesno";
    if (grouped) {
      const groupKey = `${kind}:${name || containerLabel(platform, box, true) || attr(node, "id")}`;
      const existing = groups.get(groupKey);
      const option =
        kind === "yesno" ? cleanLabel(node.textContent ?? "") : optionLabel(root, node);
      if (existing) {
        existing.nodes.push(node);
        existing.options.push(option);
        if (node.getAttribute("required") !== null) existing.required = true;
        continue;
      }
      const questionLabel = labelNode(platform, box, true);
      const named = groupName(root, node);
      const question: Question = {
        key: groupKey,
        kind,
        label: named || cleanLabel(textOf(questionLabel)) || option,
        hints,
        inputType: kind,
        autocomplete: "",
        required: isRequired(node, questionLabel),
        options: [option],
        section: sectionOf(node),
        index: indexOf(hints, sectionOf(node)),
        nodes: [node],
      };
      groups.set(groupKey, question);
      questions.push(question);
      continue;
    }
    const named = ownLabel(root, node);
    const hint = cleanLabel(attr(node, "placeholder"));
    // City, State and Postal under one "Address" label (JazzHR): each box is named by its own placeholder.
    const shared =
      !named &&
      hint.length > 0 &&
      hint.length <= 40 &&
      box !== null &&
      all(box, "input, textarea, select").length > 1;
    const raw = named || (shared ? hint : containerLabel(platform, box)) || hint || name;
    const own = forLabel(root, node);
    const options =
      kind === "select"
        ? all(node, "option")
            .map((option) => oneLine(option.textContent))
            .filter(
              (text) => text && !/^(?:select|choose|please select)\b/i.test(text) && text !== "--",
            )
        : [];
    questions.push({
      key: `${kind}:${hints || raw}`,
      kind,
      label: raw,
      hints,
      inputType: attr(node, "type").toLowerCase(),
      autocomplete: attr(node, "autocomplete").toLowerCase(),
      required: isRequired(node, own ?? labelNode(platform, box)),
      options,
      section: sectionOf(node),
      index: indexOf(hints, sectionOf(node)),
      nodes: [node],
    });
  }
  return questions;
}
