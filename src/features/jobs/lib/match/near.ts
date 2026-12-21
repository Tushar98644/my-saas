import { areaText, type AreaText } from "@/features/jobs/lib/geo/areas";
import { cityById, cityIdsIn, cityIdsNear } from "@/features/jobs/lib/geo/cities";
import type { JobFilters } from "../types";

function idsNear(near: NonNullable<JobFilters["near"]>): number[] {
  const city = near.city !== null ? cityById(near.city) : null;
  // A city with no distance asked keeps that city's own jobs.
  if (city && near.km === null) return [city.id];
  const point =
    city ?? (near.lat !== null && near.lng !== null ? { lat: near.lat, lng: near.lng } : null);
  return point && near.km !== null ? cityIdsNear(point, near.km) : [];
}

// The cities a place or distance filter keeps, as GeoNames ids; null when none is asked, empty when its place is unknown.
export function nearCityIds(filters: Pick<JobFilters, "near" | "area">): number[] | null {
  const near = filters.near ? idsNear(filters.near) : null;
  const area = filters.area ? cityIdsIn(filters.area.country, filters.area.admin) : null;
  if (near === null || area === null) return near ?? area;
  const inArea = new Set(area);
  return near.filter((id) => inArea.has(id));
}

// A state asked on its own also keeps the jobs that name it but no city ("Remote - California", "Texas, US").
export function nearArea(filters: Pick<JobFilters, "near" | "area">): AreaText | null {
  return filters.area && !filters.near ? areaText(filters.area.country, filters.area.admin) : null;
}

// A point from the browser is never kept, so a list near one isn't cached either.
export const nearsPoint = (filters: JobFilters) =>
  filters.near !== null && filters.near.city === null;
