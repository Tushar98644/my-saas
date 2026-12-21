// The board's one icon set: lucide, one line weight. Beside a text label, so screen readers skip them.
import type { LucideIcon } from "lucide-react";
import {
  Banknote,
  BriefcaseBusiness,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Globe,
  History,
  House,
  Map,
  MapPin,
  Menu,
  Search,
  SlidersHorizontal,
  SquareKanban,
  Tag,
  Wrench,
} from "lucide-react";

const ICONS = {
  jobs: BriefcaseBusiness,
  myJobs: SquareKanban,
  resumes: FileText,
  companies: Building2,
  salaries: Banknote,
  map: Map,
  tools: Wrench,
  pricing: Tag,
  filters: SlidersHorizontal,
  role: BriefcaseBusiness,
  remote: House,
  place: MapPin,
  region: Globe,
  search: Search,
  recent: History,
  menu: Menu,
  back: ChevronLeft,
  next: ChevronRight,
} satisfies Record<string, LucideIcon>;
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const Shape = ICONS[name];
  return <Shape width={size} height={size} strokeWidth={1.75} aria-hidden focusable={false} />;
}

export function BookmarkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <path
        d="M3.5 1.75h7v10.5L7 9.8l-3.5 2.45z"
        fill="currentColor"
        fillOpacity="var(--fill, 0)"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" strokeLinejoin="round" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" strokeLinecap="round" />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg width="11" height="12" viewBox="0 0 11 12" aria-hidden>
      <rect
        x="1"
        y="5"
        width="9"
        height="6.5"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path d="M3 5V3.6a2.5 2.5 0 0 1 5 0V5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}
