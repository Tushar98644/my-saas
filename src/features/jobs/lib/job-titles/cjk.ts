import TABLES from "@/data/job-titles/cjk.json";

// Japanese, Chinese and Korean titles read as English ones the title rules know: "法人営業(東京)" is "sales representative". Words
// aren't spaced there, so the longest known word is read at each place and the rest is left out.

type Words = { english: Map<string, string>; longest: Map<string, number> };

function wordsOf(table: Readonly<Record<string, string>>): Words {
  const words: Words = { english: new Map(), longest: new Map() };
  for (const [english, list] of Object.entries(table))
    for (const word of list.split(",")) {
      words.english.set(word, english);
      words.longest.set(word[0]!, Math.max(words.longest.get(word[0]!) ?? 0, word.length));
    }
  return words;
}
const JA = wordsOf(TABLES.ja);
const ZH = wordsOf(TABLES.zh);
const KO = wordsOf(TABLES.ko);

const CJK = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/;
const KOREAN = /[\uac00-\ud7af]/;
// Kana, and characters only Japan writes this way.
const JAPANESE = /[\u3040-\u30ff営経売図価応関険検県労働込弁歯薬]|介護|看護[師職助補]/;
const KATAKANA = /[\u30a1-\u30fa\u30fc]/;
// Titles that name no job: an open application, a talk, a pool of names.
const NO_JOB =
  /面談|説明会|登録会|インタビュー|セミナー$|研究セミナー|キャリア登録|タレントプール|ポジションサーチ|履歴書|社員紹介|人才库|人才儲備|人才招募|인재 ?(?:DB|Pool|풀)/i;
// Where a shop's manager runs a restaurant.
const EATERY =
  /カフェ|珈琲|コーヒー|居酒屋|酒場|食堂|焼肉|ラーメン|寿司|ダイニング|レストラン|飲食|餐|飯(?!店)|鍋|豬排|牛排|咖啡|料理|[麺麵]|丼|カレー|焼鳥|串|ピザ|早餐|手搖|ホール(?!ディ)/;
// A title that opens with its job in brackets, the rest being what is said of it.
const JOB_FIRST =
  /^【([^】]*(?:社内情報システム担当[^】]*|エンジニア|デザイナー|マネージャー|マネジャー|コンサルタント|ディレクター|プログラマー|スタッフ|営業|営業職|管理職|技術職|事務職|事務|工程師|護理師|人員|採用担当|経理|総務|広報|法務))】/;
const COMPANY = /[^\s|/【】()「」:_]*(?:株式会社|有限会社|合同会社|有限公司)/g;
// Brackets are read last; a name in quotation marks doesn't end the part it stands in.
const ASIDE = /[【［[≪<《(]([^】］\]≫>》)]*)[】］\]≫>》)]|[「『“]([^」』”]*)[」』”]/g;
const SPLIT =
  /\s*[|/×✕★☆◆◇■□●○◎※~〜:,、。!?…♪_＿*＊→│]+\s*|\s+[-–—]+\s*|\s+(?=[^\x00-\x7f])|(?<=[^\x00-\x7f])\s+/;
// The department a job is in, not the job: "【愛知/営業本部】生産管理".
const DEPARTMENT = /営業(?:本部|部門?|課|室)(?!長)/g;
const RANKS_ONLY = /^(?:manager|leader|[\s|])*$/;
// Korean spaces its words, so a space doesn't end a part.
const SPLIT_KOREAN = /\s*[|/~,、。!?…_]+\s*|\s+[-–—]+\s*/;
const SERVED = /^(?:業界|向け)/;
const HELPER = "office assistant";
const LATIN = /[A-Za-z0-9.+#&']+/y;

function readPart(part: string, { english, longest }: Words): string {
  const out: string[] = [];
  let jobs = 0;
  // Where the last word read ends: a short katakana word counts only as a whole one, or beside another known one.
  let known = 0;
  const sizeAt = (at: number, least: number): number => {
    for (let size = Math.min(longest.get(part[at]!) ?? 0, part.length - at); size >= least; size--)
      if (english.has(part.slice(at, at + size))) return size;
    return 0;
  };
  for (let at = 0; at < part.length;) {
    LATIN.lastIndex = at;
    const latin = LATIN.exec(part)?.[0] ?? "";
    let size = sizeAt(at, latin.length || 1);
    const end = at + size;
    if (size > 0 && size < 4 && KATAKANA.test(part[at]!)) {
      const cut = at > known && KATAKANA.test(part[at - 1]!);
      const runsOn =
        end < part.length && KATAKANA.test(part[end]!) && KATAKANA.test(part[end - 1]!);
      if (cut || (runsOn && sizeAt(end, 1) === 0)) size = 0;
    }
    // "For the building trade", "in the care trade": whom the company serves.
    const served = size > 0 && SERVED.test(part.slice(end, end + 2));
    const word = served ? "" : size > 0 ? english.get(part.slice(at, at + size)) : latin;
    if (word) out.push(word);
    if (word && size > 0 && word !== HELPER) jobs++;
    at += size || latin.length || 1;
    if (size > 0) known = at;
  }
  // "Cook's assistant" is a cook; an assistant to no one works in an office.
  return out
    .map((word) => (word === HELPER && jobs ? "" : word))
    .join(" ")
    .trim();
}

export function cjkTitle(title: string): string | null {
  if (!CJK.test(title)) return null;
  const text = title.normalize("NFKC");
  if (NO_JOB.test(text)) return "";
  const asides: string[] = [];
  const main = text
    .replace(COMPANY, "|")
    .replace(JOB_FIRST, "$1|")
    .replace(ASIDE, (_, aside?: string, name?: string) => {
      asides.push(aside ?? name ?? "");
      return name === undefined ? "|" : "";
    });
  if (KOREAN.test(text)) {
    const korean = (from: string[]): string =>
      from
        .flatMap((one) => one.split(SPLIT_KOREAN))
        .map((part) => readPart(part, KO))
        .filter(Boolean)
        .join(" | ");
    const aside = korean(asides);
    return aside ? `${korean([main])} (${aside})`.trim() : korean([main]);
  }
  const parts = [...main.split(SPLIT), ...asides.flatMap((aside) => aside.split(SPLIT))];
  const jobs = [
    ...main.split(SPLIT),
    ...asides.flatMap((aside) => aside.replace(DEPARTMENT, " ").split(SPLIT)),
  ];
  const inEnglish = (words: Words, from = jobs): string =>
    from
      .map((part) => (CJK.test(part) ? readPart(part, words) : (words.english.get(part) ?? part)))
      .filter(Boolean)
      .join(" | ");
  let read = JAPANESE.test(text) ? inEnglish(JA) : inEnglish(ZH) || inEnglish(JA);
  if (RANKS_ONLY.test(read)) read = inEnglish(JA, parts);
  return EATERY.test(text) ? read.replaceAll("store manager", "restaurant manager") : read;
}
