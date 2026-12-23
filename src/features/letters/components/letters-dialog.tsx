"use client";

import { Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/components/ui/copy-text";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { undoToast } from "@/components/ui/undo-toast";
import { errorMessage } from "@/features/account/components/errors";
import { failToast } from "@/features/account/components/fail-toast";
import { formatDay } from "@/features/dashboard/components/i18n";
import type { Writing } from "@/features/letters/lib/schema";
import { useNow } from "@/features/studio/components/use-now";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { api } from "@/lib/api/client";
import { useAppQueryClient } from "@/lib/queries/client";
import { queryKeys } from "@/lib/queries/keys";
import { writingsQuery } from "@/lib/queries/options";

type LettersDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  items: Writing[];
  total: number;
};

const without = (list: readonly Writing[], id: string) => list.filter((item) => item.id !== id);

// Every letter the account keeps, newest first: the ones the page has, then the older ones, a part at a time.
export function LettersDialog({ open, onOpenChange, userId, items, total }: LettersDialogProps) {
  const { reader } = useMessages("letters");
  const t = useMessages("applications");
  const format = useFormat();
  const now = useNow();
  const client = useAppQueryClient();
  // `rest`: how many are older still than the last one read, as the server counted.
  const [older, setOlder] = useState<{ items: Writing[]; rest: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const read = [...new Map([...items, ...(older?.items ?? [])].map((it) => [it.id, it])).values()];
  const rest = older ? older.rest : total - items.length;

  async function more() {
    const last = read.at(-1);
    if (!last || loading) return;
    setLoading(true);
    try {
      const next = await api.writings(last);
      setOlder((was) => ({
        items: [...(was?.items ?? []), ...next.writings],
        rest: next.total - next.writings.length,
      }));
    } catch (error) {
      toast({ title: errorMessage(error), variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  // Gone from the list at once, from the account when the Undo toast closes.
  function remove(letter: Writing) {
    const show = () => setGone((ids) => new Set([...ids].filter((id) => id !== letter.id)));
    setGone((ids) => new Set(ids).add(letter.id));
    undoToast({
      title: reader.deleted,
      description: letter.company,
      onUndo: show,
      onCommit: (options) => {
        api.deleteWriting(letter.id, options).then(
          () => {
            setOlder((was) => was && { ...was, items: without(was.items, letter.id) });
            client.setQueryData(
              writingsQuery(userId).queryKey,
              (was) => was && { items: without(was.items, letter.id), total: was.total - 1 },
            );
            if (letter.applicationId)
              void client.invalidateQueries({
                queryKey: queryKeys.applicationThread(userId, letter.applicationId),
              });
          },
          (error: unknown) => {
            show();
            failToast(t.page.cantDelete, error);
          },
        );
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={reader.all} size="lg">
      <ul className="divide-y divide-border">
        {read
          .filter(({ id }) => !gone.has(id))
          .map((letter) => (
            <li
              key={letter.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:gap-4"
            >
              <details className="group min-w-0 flex-1">
                <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <span className="block text-sm/5 text-muted">
                    {[
                      letter.company,
                      letter.role,
                      formatDay(format, letter.createdAt, now || letter.createdAt),
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                  <span className="mt-1 line-clamp-2 text-[15px]/6 text-ink group-open:hidden">
                    {letter.text}
                  </span>
                </summary>
                <p className="mt-1 text-[15px]/6 whitespace-pre-line text-ink">{letter.text}</p>
              </details>
              <div className="flex flex-none gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void copyText(letter.text, "cover letter")}
                >
                  <Copy aria-hidden />
                  {reader.copy}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => remove(letter)}>
                  <Trash2 aria-hidden />
                  {t.row.delete}
                </Button>
              </div>
            </li>
          ))}
      </ul>
      {rest > 0 ? (
        <Button variant="secondary" size="sm" disabled={loading} onClick={() => void more()}>
          {fmt(t.board.loadMore, { count: format.number(rest) })}
        </Button>
      ) : null}
    </Dialog>
  );
}
