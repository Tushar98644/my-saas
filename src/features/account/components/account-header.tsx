import { cn } from "@/lib/utils";

// The account's initial on a mint disc: the sidebar's account row, the phone bar and the menus' header.
export function AccountAvatar({ email, className }: { email: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#d6ecdf] to-[#9fd3b6] font-semibold text-primary uppercase shadow-[var(--ring)]",
        className,
      )}
    >
      {email.trim().charAt(0)}
    </span>
  );
}

// The top of the account menus: who is signed in and on which plan. Spans only, so it can sit in a role="menu".
export function AccountHeader({
  email,
  plan,
  planNote,
  label,
}: {
  email: string;
  plan: string;
  // Follows the plan after a dot: the days left in a trial.
  planNote?: string | null;
  label: string;
}) {
  const name = email.split("@")[0] || email;
  return (
    <span title={email} className="flex items-center gap-2.5 px-2 py-1.5">
      <AccountAvatar email={email} className="size-8 text-[13px]" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13.5px]/5 font-semibold tracking-[-0.006em] text-ink">
          <span className="sr-only">
            {label} {email}
          </span>
          <span aria-hidden>{name}</span>
        </span>
        <span className="truncate text-xs/4 text-muted">
          {plan}
          {planNote ? (
            <>
              <span aria-hidden> · </span>
              {planNote}
            </>
          ) : null}
        </span>
      </span>
    </span>
  );
}
