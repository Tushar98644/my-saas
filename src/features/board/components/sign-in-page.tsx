import type { ReactNode } from "react";
import { FREE_JOB_MATCHES, PLANS } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { Check } from "./ui/check";
import { Drawing } from "./ui/drawing";
import { SiteNav } from "./ui/site-nav";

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
    <div className="board">
      <SiteNav active="signIn" />
      <main
        id="main"
        className="mx-auto grid max-w-340 grid-cols-[460px_minmax(0,1fr)] items-center gap-x-20 gap-y-10 px-10 pt-9 pb-16 max-[981px]:grid-cols-[minmax(0,480px)] max-[981px]:justify-center max-sm:gap-9 max-sm:px-4 max-sm:pt-4.5 max-sm:pb-16 [&_h1]:m-0 [&_h1]:font-title [&_h1]:text-[46px] [&_h1]:leading-[1.08] [&_h1]:font-normal [&_h1]:tracking-[-0.02em] [&_h1]:text-balance [&_h1]:text-neutral-950 max-sm:[&_h1]:text-[34px]"
      >
        <section>
          <h1>{title}</h1>
          {/* "6-digit" stays on one line. */}
          <p className="mt-2.5 text-[16px] leading-[1.55] text-pretty text-neutral-600">
            {note.replace("6-digit", "6\u2011digit")}
          </p>
          <div
            className={
              'mt-6 rounded-[20px] bg-white p-8 text-left shadow-line [--color-border-strong:#8a8f9c] [--color-border:var(--color-neutral-200)] [--color-fail-ink:#a5281a] [--color-fail-soft:var(--color-alert-soft)] [--color-fail:var(--color-alert)] [--color-ink:var(--color-neutral-950)] [--color-muted:var(--color-neutral-600)] [--color-primary-edge:#000] [--color-primary-hover-top:#000] [--color-primary-hover:#000] [--color-primary-top:#111] [--color-primary:#111] [--color-subtle:#616161] [--color-surface-muted:var(--color-pen-50)] [--color-surface-strong:#eef0f4] [--line-2:#b9bdc9] max-sm:mt-4.5 max-sm:px-4.5 max-sm:py-5.5 [&_button]:rounded-full [&_button.w-full]:h-12 [&_input]:h-12 [&_input]:rounded-[14px] [&_input:focus-visible]:border-(--color-border-strong) [&_input:focus-visible]:shadow-none [&_input[aria-invalid="true"]:focus-visible]:border-(--color-fail)'
            }
          >
            {form}
          </div>
          <p className="mt-5 text-[14.5px] leading-normal text-balance text-neutral-600 [&_a]:font-medium [&_a]:text-neutral-950 [&_a]:underline [&_a]:decoration-[#a3a3a3] [&_a]:underline-offset-3 [&_a:hover]:decoration-current">
            {footer}
          </p>
        </section>
        <section
          className="grid justify-items-center gap-7 max-[981px]:justify-items-start [&_h2]:m-0 [&_h2]:font-title [&_h2]:text-[26px] [&_h2]:leading-[1.2] [&_h2]:font-normal [&_h2]:tracking-[-0.015em] [&_h2]:text-neutral-950 [&_li]:grid [&_li]:grid-cols-[15px_minmax(0,1fr)] [&_li]:gap-3 [&_li_svg]:mt-1 [&_li_svg]:text-pen-600 [&_ul]:mx-0 [&_ul]:mt-3.5 [&_ul]:mb-0 [&_ul]:grid [&_ul]:list-none [&_ul]:gap-2.25 [&_ul]:p-0 [&_ul]:text-[15.5px] [&_ul]:leading-[1.45] [&_ul]:text-neutral-950"
          aria-labelledby="free-account"
        >
          <Drawing
            name="front-door"
            width={774}
            height={881}
            className="block h-[clamp(220px,calc(100dvh_-_385px),440px)] w-auto max-w-full max-[981px]:order-1 max-[981px]:justify-self-center max-sm:h-65"
          />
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
