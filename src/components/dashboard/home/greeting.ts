import type { DashboardMessages } from "../i18n";

// "Welcome back" only once the account holds a resume of its own, so a first visit never hears it.
export function homeGreeting(
  own: number,
  { home }: DashboardMessages,
): { title: string; message: string } {
  return own > 0
    ? { title: home.welcomeBack, message: home.returning }
    : { title: home.welcome, message: home.first };
}
