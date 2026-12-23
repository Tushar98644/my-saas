import { describe, expect, it } from "vitest";
import { kindOf } from "@/features/board/lib/kind-of";
import { WORK_KINDS } from "@/features/board/lib/kinds";
import { familyCode, packOccupation } from "@/features/jobs/lib/store/codes";
import { readJob, readTitle } from "./index";

const kind = (title: string, skills: readonly string[] = []) => {
  const { occupation, family } = readJob(title, skills);
  const code = kindOf(packOccupation(occupation), familyCode(family));
  return code ? WORK_KINDS[code - 1] : "none";
};

describe("the kind of work a title names", () => {
  it.each([
    // Software and IT, and what only sounds like it.
    ["Senior Java Developer", "engineering"],
    ["Vice President, Cybersecurity", "engineering"],
    ["SAP FICO Consultant", "engineering"],
    ["IT Support Specialist", "engineering"],
    ["Cybersecurity Account Executive", "sales"],
    ["Mechanical Engineer", "hardware"],
    ["ASIC Frontend Design Engineer", "hardware"],
    ["PLC Programmer", "hardware"],
    ["Senior Engineer", "hardware"],
    ["Business Developer", "sales"],
    ["Staff Engineer, Mobile", "engineering"],
    ["Finance Systems Engineer", "engineering"],
    ["SoC Design Engineer", "hardware"],
    ["SOC Manager", "engineering"],
    ["Oracle ERP Fusion E-Business Architect", "engineering"],
    ["Cyber Security - Account Executive", "sales"],
    ["Cyber Security - Recruiter", "people"],
    ["Data Quality Analyst - Operations", "data"],
    ["Sr Software Engg - Full Stack (Finance)", "engineering"],
    // One word is not the job: a place, a department, another trade.
    ["Lecturer, School of Business", "education"],
    ["Retail Sales Associate - West Java", "retail"],
    ["Customer Service Associate", "support"],
    ["Personal Banker", "finance"],
    ["Pest Controller", "cleaning"],
    ["Financial Controller", "finance"],
    ["TD Securities, Securities Operations Analyst", "finance"],
    ["Security Officer", "security"],
    ["Stage - Community Manager (H/F)", "marketing"],
    ["Digital News Production Intern", "design"],
    ["Production Intern", "factory"],
    // Titles in other languages.
    ["法人営業（東京）", "sales"],
    ["【バックエンドエンジニア】データ基盤を支えるプロダクト開発", "engineering"],
    ["介護業界向けソリューション営業", "sales"],
    ["廚師助理", "food"],
    ["門市人員", "retail"],
    ["説明会のご案内（エンジニア職）", "none"],
    ["Affärsutvecklare", "sales"],
    ["Chef d'équipe électricité H/F", "trades"],
    ["Chef(fe) de projet H/F", "operations"],
    ["Chef de partie H/F", "food"],
    ["Chef unité territoriale H/F", "none"],
    ["Ausbildung zum Werkstoffprüfer (m/w/d)", "factory"],
    ["Auxiliar de Ayuda Domicilio para Mollina", "care"],
    ["Ingénieur(e) de la Donnée", "data"],
    ["소프트웨어 엔지니어", "engineering"],
    ["助理教授", "education"],
    ["強化学習エンジニア", "data"],
    ["Schoonmaak medewerker", "cleaning"],
    // Kinds that hold more than one trade.
    ["Hair Stylist", "personal"],
    ["Personal Trainer", "personal"],
    ["Travel Agent", "food"],
    ["Journalist", "design"],
    ["Facilities Manager", "operations"],
    // Everyday words, where no job name fits.
    ["Overnight Inbound (Stocking) (T1044)", "driving"],
    ["RN PRN Nights", "healthcare"],
  ])("%s: %s", (title, expected) => expect(kind(title)).toBe(expected));

  it.each([
    ["HSE Manager", "11-3013.01"],
    ["HSE Specialist", "19-5011.00"],
    ["Fachkraft für Arbeitssicherheit (m/w/d)", "19-5011.00"],
    ["Assistant Community Manager - Broadstone Toscano", "11-9141.00"],
    ["Import Export Clerk", "43-5011.00"],
  ])("%s: %s", (title, expected) => expect(readTitle(title).occupation).toBe(expected));

  it("lets the post's skills say what an engineer works on, only where the title doesn't", () => {
    const skills = ["TypeScript", "React", "PostgreSQL", "Kubernetes"];
    expect(kind("Engineer II", skills)).toBe("engineering");
    expect(kind("Engineering Manager", skills)).toBe("engineering");
    expect(kind("Mechanical Engineer", skills)).toBe("hardware");
    // One skill is not enough.
    expect(kind("Engineer II", ["Python"])).toBe("hardware");
  });
});
