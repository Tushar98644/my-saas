// The server-only modules a light page may name while it is printed.
import { now } from "../context";

export const lang = async () => now().params.lang;
export const firstJobs = async () => (await now().host.firstJobs?.()) ?? null;
export const boardCounts = async () => (await now().host.boardCounts?.()) ?? null;
export const firstCompanies = async () => (await now().host.firstCompanies?.()) ?? null;
export const firstSalaries = async () => (await now().host.firstSalaries?.()) ?? null;
export const firstPlaces = async () => (await now().host.firstPlaces?.()) ?? null;
export const loadStartupFacets = async () => (await now().host.loadStartupFacets?.()) ?? null;
