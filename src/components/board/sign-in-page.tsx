import type { ReactNode } from "react";
import { FREE_JOB_MATCHES, PLANS } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { Check } from "./check";
import { Drawing } from "./drawing";
import s from "./board.module.css";
import g from "./pages.module.css";
import { SiteNav } from "./site-nav";

// What a free account does today (src/config/plans.ts). The Monday email goes out only where emails are set up.
const freeGets = ({ get }: Messages["boardSignIn"], emailsOn: boolean): string[] => [
  get.save,
  fmt(get.fit, { count: FREE_JOB_MATCHES }),
  fmt(get.tailor, { count: PLANS.free.limits.tailor }),
  get.track,
  ...(emailsOn ? [get.email] : []),
];

// The sign-in page in the board's look: the real sign-in form first, and beside it Otto holding the door open over
// what a free account gives.
export function SignInPage({
  words: t,
  title,
  note,
  form,
  footer,
  emailsOn = false,
}: {
  words: Messages["boardSignIn"];
  // Why it asks: signing in, upgrading, or starting a job alert.
  title: string;
  note: string;
  form: ReactNode;
  footer: ReactNode;
  emailsOn?: boolean;
}) {
  return (
    <div className={s.root}>
      <SiteNav active="signIn" />
      <main id="main" className={cn(s.wrap, g.sign)}>
        <section>
          <h1>{title}</h1>
          {/* "6-digit" stays on one line. */}
          <p>{note.replace("6-digit", "6\u2011digit")}</p>
          {/* board.module.css turns the form's own buttons black; pages.module.css shapes them. */}
          <div className={cn(s.signCard, g.signCard)}>{form}</div>
          <p className={g.foot}>{footer}</p>
        </section>
        <section className={g.signWhy} aria-labelledby="free-account">
          <Drawing name="front-door" width={900} height={1024} className={g.door} />
          <div>
            <h2 id="free-account">{t.heading}</h2>
            <ul>
              {freeGets(t, emailsOn).map((line) => (
                <li key={line}>
                  <Check />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
