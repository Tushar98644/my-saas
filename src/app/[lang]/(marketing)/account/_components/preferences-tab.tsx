"use client";

import { Compass } from "lucide-react";
import { WorkProfileCard } from "@/components/eligibility/work-profile-card";
import { EmailUpdatesSwitch } from "@/components/notifications/email-updates";
import { SECTION_SCROLL } from "@/components/settings/sections";
import { SettingsGroup } from "@/components/settings/settings-group";
import { LookingForSettingsCard } from "@/components/setup/looking-for-settings-card";
import { ACCOUNT_SECTIONS } from "@/components/setup/links";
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
