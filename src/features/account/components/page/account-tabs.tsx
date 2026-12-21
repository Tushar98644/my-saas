"use client";

import { SlidersHorizontal, UserRound, Wallet, type LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { CardMark, type MarkTone } from "@/features/account/components/upgrade/card-mark";
import type { Me } from "@/features/account/components/use-me";
import { Skeleton } from "@/components/ui/skeleton";
import { Tab, TabList, TabPanel, Tabs } from "@/components/ui/tabs";
import { useMessages } from "@/i18n/client";
import type { SessionUser } from "@/features/auth/lib/types";
import { ACCOUNT_TABS, isAccountTab, type AccountTab } from "./account-tab-state";
import { PlanTab } from "./plan-tab";
import { ProfileTab } from "./profile-tab";
import { useAccountTab } from "./use-account-tab";

// Loaded when it opens: its job choices bring the job title tables, by far the page's biggest part.
const loadPreferences = () => import("./preferences-tab").then((module) => module.PreferencesTab);
const PreferencesTab = dynamic(loadPreferences, {
  loading: () => (
    <div aria-hidden className="flex flex-col gap-4">
      <Skeleton className="h-52 w-full rounded-2xl" />
      <Skeleton className="h-44 w-full rounded-2xl" />
    </div>
  ),
});

const MARKS: Record<AccountTab, { icon: LucideIcon; tone: MarkTone }> = {
  plan: { icon: Wallet, tone: "green" },
  preferences: { icon: SlidersHorizontal, tone: "sky" },
  profile: { icon: UserRound, tone: "forest" },
};

export function AccountTabs({
  me,
  user,
  notice,
  heading,
}: {
  me: Me;
  user: SessionUser;
  notice?: ReactNode;
  heading?: ReactNode;
}) {
  const words = useMessages("account").tabs;
  const [tab, select] = useAccountTab();
  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        if (isAccountTab(next)) select(next);
      }}
      className="max-w-4xl gap-6 lg:grid lg:max-w-none lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-x-6"
    >
      {heading ? <div className="lg:col-start-2 lg:row-start-1">{heading}</div> : null}
      {/* Tabs on top on phones; from lg a settings menu down the left, each tab with its icon and what's in it. */}
      <TabList
        aria-label={words.label}
        className="w-full self-stretch bg-surface-strong sm:w-auto sm:self-start lg:sticky lg:top-16 lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:flex lg:w-full lg:flex-col lg:items-stretch lg:gap-1.5 lg:overflow-visible lg:bg-transparent lg:p-0"
      >
        {ACCOUNT_TABS.map((item) => {
          const { icon, tone } = MARKS[item.id];
          return (
            <Tab
              key={item.id}
              value={item.id}
              onPointerEnter={
                item.id === "preferences" ? () => void loadPreferences().catch(() => {}) : undefined
              }
              className="flex-1 px-3 sm:flex-none sm:px-4 lg:h-auto lg:w-full lg:min-w-0 lg:shrink lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:py-3 lg:text-left lg:whitespace-normal lg:hover:bg-surface lg:aria-selected:ring-border lg:[&_svg]:size-[1.125rem]"
            >
              <span className="hidden lg:flex">
                <CardMark icon={icon} tone={tone} />
              </span>
              <span className="flex min-w-0 flex-col lg:flex-1">
                <span>{words[item.id]}</span>
                <span aria-hidden className="hidden text-xs/5 font-normal text-muted lg:block">
                  {words.about[item.id]}
                </span>
              </span>
            </Tab>
          );
        })}
      </TabList>
      {notice ? <div className="lg:col-start-2">{notice}</div> : null}
      <TabPanel value="plan" className="lg:col-start-2">
        <PlanTab me={me} user={user} />
      </TabPanel>
      <TabPanel value="preferences" className="lg:col-start-2">
        <PreferencesTab />
      </TabPanel>
      <TabPanel value="profile" className="lg:col-start-2">
        <ProfileTab me={me} user={user} />
      </TabPanel>
    </Tabs>
  );
}
