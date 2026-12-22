import { LOGO } from "@/lib/assets/logo";
import { PageLink } from "@/components/site/page-link";
import { BRAND } from "@/config/brand";

export type SiteLink = { href: string; label: string };

export function SiteBrand({ href }: { href: string }) {
  return (
    <PageLink
      href={href}
      prefetch={false}
      className="flex items-center gap-2.75 justify-self-start rounded-lg [font-family:var(--title)] text-[25px] leading-none tracking-[-0.005em] text-neutral-950 [font-size-adjust:0.425] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) max-sm:min-h-11 max-sm:gap-2.25 max-sm:text-[21px]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed-size SVG needs no optimizer */}
      <img className="size-9 max-sm:size-7.5" src={LOGO} width={36} height={36} alt="" />
      {BRAND.name}
    </PageLink>
  );
}
