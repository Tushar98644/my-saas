// The job's title against the titles a resume shows, word for word with seniority set aside.

// Words that name a kind of job, in the five site languages; a post's first line needs one to count as its title.
const ROLE_NOUN =
  /(?<![\p{L}\p{N}])(?:engineer|developer|programmer|designer|manager|analyst|scientist|specialist|coordinator|assistant|associate|representative|consultant|director|lead|nurse|teacher|tutor|accountant|administrator|architect|officer|technician|writer|editor|marketer|recruiter|intern|executive|agent|advisor|adviser|strategist|producer|owner|head|president|operator|clerk|driver|cashier|researcher|therapist|pharmacist|physician|attorney|lawyer|paralegal|counsel|auditor|controller|bookkeeper|buyer|planner|supervisor|electrician|mechanic|chef|cook|bartender|barista|receptionist|secretary|translator|instructor|professor|lecturer|trainer|coach|artist|animator|illustrator|photographer|copywriter|journalist|tester|devops|sre|cto|ceo|cfo|coo|vp|partner|expert|entwickler\p{L}*|ingenieur\p{L}*|berater\p{L}*|leiter\p{L}*|referent\p{L}*|sachbearbeiter\p{L}*|desarrollador\p{L}*|ingenier[oa]s?|gerente|analista|dise(?:ñ|n)ador\p{L}*|desenvolvedor\p{L}*|engenheir[oa]s?|d[ée]veloppeu\p{L}*|ing[ée]nieur\p{L}*|responsable|consultor\p{L}*|vendedor\p{L}*|enfermeir[oa]|enfermer[oa]|infirmi\p{L}*|pflege\p{L}*|lehrer\p{L}*|profesor\p{L}*|professeur\p{L}*|chef de)s?(?![\p{L}\p{N}])/iu;

// Set aside before comparing: "Senior Product Designer" and "Lead Product Designer" are the same job.
const SENIORITY = new Set(
  "senior sr snr junior jr lead staff principal mid midlevel level entry intern internship trainee graduate grad associate i ii iii iv v 1 2 3 4".split(
    " ",
  ),
);
const STOP = new Set(
  "of and the for a an to in on at with de del la le du des der die das und y e et".split(" "),
);
const SHORT: Readonly<Record<string, string>> = {
  mgr: "manager",
  engr: "engineer",
  eng: "engineer",
  dev: "developer",
  sw: "software",
  admin: "administrator",
};
const MAX_TITLE_WORDS = 10;
const LABEL = /^(?:job title|title|position|role|job|vacancy)\s*:\s*/i;
// A first line that talks ("We're hiring a designer", "Join our team") is a sentence, not the title.
const TALKS = /\b(?:we|we['’]re|our|you|your|hiring|join|looking|is|are|seeks?|seeking)\b/i;
// After these, a title goes on about the place, team or terms: "Nurse - Surgical Unit", "Designer | Berlin".
const TAIL = /\s+(?:[-–—|@·•]|at)\s+.*$|\s*[([{].*?[)\]}]/gu;

function fold(text: string): string {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
}

function stem(word: string): string {
  const short = SHORT[word] ?? word;
  return short.length > 3 && short.endsWith("s") && !short.endsWith("ss")
    ? short.slice(0, -1)
    : short;
}

export function titleWords(title: string): string[] {
  return fold(title)
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter((word) => word && !STOP.has(word))
    .map(stem);
}

function coreWords(title: string): string[] {
  return [...new Set(titleWords(title).filter((word) => !SENIORITY.has(word)))];
}

// The job's own title, cut before the place or team: "Registered Nurse - Medical/Surgical Unit" is "Registered Nurse".
export function cleanTitle(title: string): string {
  let text = title
    .replace(/^[\s#*_>•·-]+|[\s*_]+$/gu, "")
    .replace(TAIL, "")
    .trim();
  const comma = text.indexOf(",");
  // "Software Engineer, Payments" keeps its role; "Manager, Product Marketing" keeps all of it.
  if (comma > 0 && text.slice(0, comma).trim().split(/\s+/).length > 1) text = text.slice(0, comma);
  return text.replace(/\s+/g, " ").trim();
}

// A pasted post's first line is its title only when it's short, not a sentence, and names a kind of job.
export function postTitle(jobText: string, given = ""): string | null {
  const from = given.trim() || (jobText.split(/\r?\n/).find((line) => line.trim()) ?? "");
  const line = from
    .replace(/^[\s#*_>•·-]+|[\s*_]+$/gu, "")
    .replace(LABEL, "")
    .trim();
  if (!line || /[.!?:;]$/u.test(line) || TALKS.test(line)) return null;
  if (line.split(/\s+/).length > MAX_TITLE_WORDS || !ROLE_NOUN.test(line)) return null;
  const title = cleanTitle(line);
  return coreWords(title).length > 0 ? title : null;
}

export type TitleFit = "full" | "partial" | "none";
export type TitleMatch = { fit: TitleFit; mine: string | null };

function fitOf(post: readonly string[], mine: readonly string[]): TitleFit {
  const have = new Set(mine);
  const shared = post.filter((word) => have.has(word));
  if (shared.length === post.length) return "full";
  const sharesRole = shared.some((word) => ROLE_NOUN.test(word));
  return sharesRole || (shared.length >= 2 && shared.length * 2 >= post.length)
    ? "partial"
    : "none";
}

const RANK: Record<TitleFit, number> = { full: 2, partial: 1, none: 0 };

// The closest of the resume's titles and headline, all of the post title's words or only some.
export function titleMatch(post: string, resumeTitles: readonly string[]): TitleMatch {
  const wanted = coreWords(post);
  let best: TitleMatch = { fit: "none", mine: null };
  for (const title of resumeTitles) {
    const text = title.trim();
    if (!text || wanted.length === 0) continue;
    const fit = fitOf(wanted, titleWords(text));
    if (RANK[fit] > RANK[best.fit]) best = { fit, mine: text };
    if (fit === "full") break;
  }
  return best;
}
