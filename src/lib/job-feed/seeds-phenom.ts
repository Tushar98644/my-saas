import type { BoardSeed } from "./types";

// Phenom career sites on the employers' own hosts (docs/job-sources.md, "Phenom career sites", 2026-12-21): career
// hosts of Wikidata's large employers whose DNS points at Phenom, each kept after one read of its robots.txt, home page
// and search page showed open jobs. Sites whose jobs all apply on a Workday site we already read are left out. None is
// a startup.
export const PHENOM_FOUND: readonly BoardSeed[] = [
  { ats: "phenom", token: "career.lanxess.com/us/en", company: "Lanxess" },
  { ats: "phenom", token: "careers.akzonobel.com/gb/en", company: "AkzoNobel" },
  { ats: "phenom", token: "careers.allianz.com/global/en", company: "Allianz" },
  { ats: "phenom", token: "careers.bcg.com/global/en", company: "Boston Consulting Group" },
  { ats: "phenom", token: "careers.blizzard.com/global/en", company: "Blizzard Entertainment" },
  { ats: "phenom", token: "careers.corning.com/us/en", company: "Corning" },
  { ats: "phenom", token: "careers.cssd.ab.ca/us/en", company: "Calgary Catholic School District" },
  { ats: "phenom", token: "careers.dhl.com/global/en", company: "DHL" },
  { ats: "phenom", token: "careers.dutchbros.com/us/en", company: "Dutch Bros" },
  { ats: "phenom", token: "careers.enbw.com/de/de", company: "EnBW" },
  { ats: "phenom", token: "careers.freddiemac.com/us/en", company: "Freddie Mac" },
  { ats: "phenom", token: "careers.idexx.com/us/en", company: "IDEXX Laboratories, Inc." },
  {
    ats: "phenom",
    token: "careers.majidalfuttaim.com/global/en",
    company: "Majid Al Futtaim Group",
  },
  { ats: "phenom", token: "careers.merckgroup.com/global/en", company: "Merck KGaA" },
  { ats: "phenom", token: "careers.molsoncoors.com/us/en", company: "Molson Coors" },
  { ats: "phenom", token: "careers.nttdata.com/global/en", company: "NTT DATA" },
  { ats: "phenom", token: "careers.qbe.com/gb/en", company: "QBE Insurance" },
  { ats: "phenom", token: "careers.ucb.com/global/en", company: "UCB" },
  { ats: "phenom", token: "careers.verisure.com/global/en", company: "Verisure" },
  { ats: "phenom", token: "careers.wasteconnections.com/us/en", company: "Waste Connections" },
  { ats: "phenom", token: "careers.yale.edu/us/en", company: "Yale University" },
  { ats: "phenom", token: "jobs.arla.com/gb/en", company: "Arla Foods" },
  { ats: "phenom", token: "jobs.baesystems.com/global/en", company: "BAE Systems" },
  { ats: "phenom", token: "jobs.bechtel.com/us/en", company: "Bechtel" },
  { ats: "phenom", token: "jobs.bell.ca/ca/en", company: "Bell Canada" },
  { ats: "phenom", token: "jobs.bnsf.com/us/en", company: "BNSF Railway" },
  { ats: "phenom", token: "jobs.bswhealth.com/us/en", company: "Baylor Scott & White Health" },
  { ats: "phenom", token: "jobs.bureauveritas.com/in/en", company: "Bureau Veritas" },
  { ats: "phenom", token: "jobs.proximus.com/be/en", company: "Proximus Group" },
  { ats: "phenom", token: "jobs.pwc.de/de/en", company: "PwC Germany" },
  { ats: "phenom", token: "jobs.swagelok.com/us/en", company: "Swagelok" },
  { ats: "phenom", token: "jobs.virginia.edu/us/en", company: "University of Virginia" },
];
