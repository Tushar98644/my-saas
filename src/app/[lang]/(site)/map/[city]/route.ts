import { lightPage } from "@/lean/app/route";

// Printed on a city's first visit and kept: it holds only the city's name and photo, never its jobs.
export const dynamic = "force-static";
export const revalidate = false;
export const generateStaticParams = () => [];
export const GET = lightPage("(site)/map/[city]");
