import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CityFromAddress } from "@/components/board/from-address";
import { fmt } from "@/i18n/format";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getMessages, MessagesFor } from "@/i18n/server";
import { cityLabel } from "@/lib/board/display";
import { cityOfSlug } from "@/lib/board/places";
import { citiesNamed, cityKey } from "@/lib/geo/cities";
import { cityPhoto } from "@/lib/geo/city-photos";
import { BOARD_PATHS } from "@/lib/seo-pages/paths";

// Printed on a city's first visit and kept: it holds only the city's name and photo, never its jobs.
export const dynamic = "force-static";
export const revalidate = false;

type Params = { params: Promise<{ city: string }> };

async function cityOf(params: Params["params"]) {
  const { city: slug } = await params;
  const city = cityOfSlug(decodeURIComponent(slug));
  if (!city) notFound();
  const where = cityLabel(city.id) ?? city.name;
  // "London" is the one in England; the smaller ones say where they are.
  const name = citiesNamed(cityKey(city.name))[0]?.id === city.id ? city.name : where;
  return { city, slug, where, name };
}

export function generateStaticParams(): { city: string }[] {
  return [];
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, name } = await cityOf(params);
  const { city } = await getMessages("boardMeta");
  return localizedMetadata({
    title: fmt(city.title, { city: name }),
    description: fmt(city.description, { city: name }),
    path: `${BOARD_PATHS.map}/${slug}`,
  });
}

export default async function City({ params }: Params) {
  await requirePublished(BOARD_PATHS.map);
  const { city, where, name } = await cityOf(params);
  return (
    <MessagesFor namespaces={["boardCity", "boardCompany"]}>
      <CityFromAddress
        name={name}
        where={where}
        at={{ id: city.id, lat: city.lat, lon: city.lng }}
        photo={cityPhoto(city.id)}
      />
    </MessagesFor>
  );
}
