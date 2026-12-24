import { LockIcon } from "../ui/icons";
import { useSignInLink } from "../ui/links";
import { btn } from "../ui/ui";
import { useBoardWords } from "../ui/words";

export function LockLine({ line, shown }: { line: string; shown: boolean }) {
  const { t } = useBoardWords();
  const signIn = useSignInLink();
  return (
    <div
      className={`flex items-center gap-3.5 border-t border-rule px-6 py-4 max-[721px]:flex-wrap max-[721px]:px-4 ${shown ? "" : "invisible"}`}
    >
      <span className="grid size-9 flex-none place-items-center rounded-full bg-[#f7f8fc]">
        <LockIcon />
      </span>
      <p className="min-w-0 flex-1 text-[14px] leading-[1.5] text-neutral-600">{line}</p>
      <a className={btn("light", "md", "max-[721px]:h-11 max-[721px]:w-full")} {...signIn}>
        {t.jobs.lockFree.button}
      </a>
    </div>
  );
}
