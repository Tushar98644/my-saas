import type { ReactNode } from "react";
import { k } from "@/components/site/kit";
import { cn } from "@/lib/utils";

export function SignInCard({ children }: { children: ReactNode }) {
  return (
    <div className={cn(k.card, "shadow-(--sh-2)")}>
      <div className="flex flex-1 flex-col p-5 sm:p-7">{children}</div>
    </div>
  );
}
