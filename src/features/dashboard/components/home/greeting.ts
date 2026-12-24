import type { DashboardMessages } from "../i18n";

export function homeGreeting(
  own: number,
  { home }: DashboardMessages,
): { title: string; message: string } {
  return own > 0
    ? { title: home.welcomeBack, message: home.returning }
    : { title: home.welcome, message: home.first };
}
