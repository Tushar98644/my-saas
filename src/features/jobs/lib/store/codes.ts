import { createHash } from "node:crypto";
import type { StatedType } from "../facts/job-type";
import { CONTENT_LANGS, type ContentLang } from "@/i18n/languages";
import {
  EMPLOYMENT_TYPES,
  OCCUPATION_CODE,
  ROLE_FAMILIES,
  SENIORITIES,
  type EmploymentType,
  type RoleFamily,
  type Seniority,
} from "../types";

// A migration computes these same hashes in SQL (sha256), so both must stay as they are.

const top64 = (text: string) =>
  createHash("sha256").update(text, "utf8").digest().readBigUInt64BE(0);

// 53 bits, so the value is a safe JS number.
export function hash53(text: string): number {
  return Number(top64(text) >> 11n);
}

export function hash32(text: string): number {
  return createHash("sha256").update(text, "utf8").digest().readInt32BE(0);
}

const BOARD_SHIFT = 2 ** 38;
// Boards above 32,767 mirror below 0, -1 - ((board - 32,768) << 38 | hash), to stay safe integers.
export const NEGATIVE_BOARDS = 32_768;
export const MAX_BOARD_ID = 65_534;

export function listingId(board: number, ext: string): number {
  const low = Number(top64(`${board}:${ext}`) >> 26n);
  return board < NEGATIVE_BOARDS
    ? board * BOARD_SHIFT + low
    : -1 - ((board - NEGATIVE_BOARDS) * BOARD_SHIFT + low);
}

export function boardRange(board: number): [number, number] {
  if (board < NEGATIVE_BOARDS) return [board * BOARD_SHIFT, (board + 1) * BOARD_SHIFT - 1];
  const k = board - NEGATIVE_BOARDS;
  return [-(k + 1) * BOARD_SHIFT, -k * BOARD_SHIFT - 1];
}

export const boardOfId = (id: number): number =>
  id >= 0 ? Math.floor(id / BOARD_SHIFT) : NEGATIVE_BOARDS + Math.floor((-1 - id) / BOARD_SHIFT);

export const BOARD_OF_ID_SQL = (id: string) =>
  `(case when ${id} >= 0 then ${id} >> 38 else ${NEGATIVE_BOARDS} + ((-1 - ${id}) >> 38) end)::integer`;

export const jobUrlOf = (template: string, ext: string, url: string) =>
  url || template.replaceAll("{id}", ext);

// The public id keeps the UUID shape every route, uuid column and resume already carries.
const PUBLIC_ID = /^00000000-0000-4([0-9a-f]{3})-8([0-9a-f]{3})-([0-9a-f]{12})$/i;

// 72 bits of hex: a negative id is written as its two's complement, so it starts with f.
const PUBLIC_BITS = 72n;

export function publicJobId(id: number): string {
  const value = id >= 0 ? BigInt(id) : (1n << PUBLIC_BITS) + BigInt(id);
  const hex = value.toString(16).padStart(18, "0");
  return `00000000-0000-4${hex.slice(0, 3)}-8${hex.slice(3, 6)}-${hex.slice(6)}`;
}

export function listingIdOf(publicId: string): number | null {
  const match = PUBLIC_ID.exec(publicId);
  if (!match) return null;
  const value = BigInt(`0x${match[1]}${match[2]}${match[3]}`);
  const signed = value >= 1n << (PUBLIC_BITS - 1n) ? value - (1n << PUBLIC_BITS) : value;
  const id = Number(signed);
  return Number.isSafeInteger(id) && BigInt(id) === signed ? id : null;
}

// "15-1252.00" is 150,125,200 (an X after the dash is 10): minor group / 1e5, major / 1e7.
export function packOccupation(code: string | null | undefined): number {
  if (!code || !OCCUPATION_CODE.test(code)) return 0;
  const first = code[3] === "X" ? 10 : Number(code[3]);
  return (
    Number(code.slice(0, 2)) * 10_000_000 +
    first * 100_000 +
    Number(code.slice(4, 7)) * 100 +
    Number(code.slice(8, 10))
  );
}

export function unpackOccupation(value: number): string | null {
  if (!value) return null;
  const major = Math.floor(value / 10_000_000);
  const first = Math.floor(value / 100_000) % 100;
  const rest = Math.floor(value / 100) % 1_000;
  const tail = value % 100;
  const digit = first === 10 ? "X" : String(first);
  return `${String(major).padStart(2, "0")}-${digit}${String(rest).padStart(3, "0")}.${String(tail).padStart(2, "0")}`;
}

// "15-1" is 1501 and "15" is 15: the units of packOccupation / 1e5 and / 1e7.
export function packMinor(minor: string): number {
  const first = minor[3] === "X" ? 10 : Number(minor[3]);
  return Number(minor.slice(0, 2)) * 100 + first;
}

export const packMajor = (major: string) => Number(major);

export const familyCode = (family: RoleFamily | null) =>
  family ? ROLE_FAMILIES.indexOf(family) + 1 : 0;
export const familyOf = (code: number): RoleFamily | null => ROLE_FAMILIES[code - 1] ?? null;

export const LEVEL_UNSTATED = 6;
export const levelCode = (seniority: Seniority | null) =>
  seniority ? SENIORITIES.indexOf(seniority) : LEVEL_UNSTATED;
export const matchLevel = (code: number) =>
  code === LEVEL_UNSTATED ? SENIORITIES.indexOf("mid") : code;
export const seniorityOf = (code: number): Seniority | null => SENIORITIES[code] ?? null;

// Job type in bits 6-8, language in 9-11; bit 12 (dirty) marks jobs for the next index build.
export const FLAG = {
  remote: 1,
  evergreen: 2,
  lead: 4,
  openingRemote: 8,
  copy: 16,
  hasCopies: 32,
  dirty: 4096,
} as const;
export const REBUILD_FLAGS = FLAG.lead | FLAG.openingRemote | FLAG.copy | FLAG.hasCopies;
const TYPE_SHIFT = 6;
export const TYPE_BITS = 7 << TYPE_SHIFT;
export const LANG_SHIFT = 9;
export const FULL_OR_PART = 6;

export function readFlags(input: {
  remote: boolean;
  evergreen: boolean;
  employmentType: StatedType | null;
  lang?: PostLang | null;
}): number {
  const type =
    input.employmentType === "full_or_part"
      ? FULL_OR_PART
      : input.employmentType
        ? EMPLOYMENT_TYPES.indexOf(input.employmentType) + 1
        : 0;
  return (
    (input.remote ? FLAG.remote : 0) |
    (input.evergreen ? FLAG.evergreen : 0) |
    (type << TYPE_SHIFT) |
    (langCode(input.lang ?? null) << LANG_SHIFT)
  );
}

export const typeCodeOf = (flags: number): number => (flags >> TYPE_SHIFT) & 7;
export const employmentTypeOf = (flags: number): EmploymentType | null =>
  EMPLOYMENT_TYPES[typeCodeOf(flags) - 1] ?? null;
export const statedTypeOf = (flags: number): StatedType | null =>
  typeCodeOf(flags) === FULL_OR_PART ? "full_or_part" : employmentTypeOf(flags);

export type PostLang = ContentLang | "other";
export const langCode = (lang: PostLang | null) =>
  lang === "other" ? CONTENT_LANGS.length + 1 : lang ? CONTENT_LANGS.indexOf(lang) + 1 : 0;

export function langCodes(langs: readonly ContentLang[]): number[] {
  const codes = langs.map((lang) => langCode(lang));
  return langs.includes("en") ? [0, ...codes] : codes;
}

// Times are whole minutes since 1970.
export const toMinutes = (ms: number) => Math.floor(ms / 60_000);
export const fromMinutes = (minutes: number) => minutes * 60_000;
