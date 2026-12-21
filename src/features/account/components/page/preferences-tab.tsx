"use client";

import { Compass } from "lucide-react";
import { WorkProfileCard } from "@/features/eligibility/components/work-profile-card";
import { EmailUpdatesSwitch } from "@/features/notifications/components/email-updates";
import { SECTION_SCROLL } from "@/features/account/components/settings/sections";
import { SettingsGroup } from "@/features/account/components/settings/settings-group";
import { LookingForSettingsCard } from "@/features/onboarding/components/setup/looking-for-settings-card";
import { ACCOUNT_SECTIONS } from "@/features/onboarding/components/setup/links";
import { Card } from "@/components/ui/card";
import { useMessages } from "@/i18n/client";

export function PreferencesTab() {
  const words = useMessages("account").preferences;
  return (
    <div className="flex flex-col gap-10">
      <SettingsGroup
        id="job-search"
        title={words.jobSearch}
        description={words.jobSearchIntro}
        icon={Compass}
        tone="sky"
      >
        <WorkProfileCard />
        <LookingForSettingsCard />
        <Card id={ACCOUNT_SECTIONS.reminders} className={SECTION_SCROLL}>
          <EmailUpdatesSwitch />
        </Card>
      </SettingsGroup>
    </div>
  );
}
