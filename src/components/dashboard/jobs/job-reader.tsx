"use client";

import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { postBlocks } from "@/components/board/post-blocks";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useMessages } from "@/i18n/client";
import { api } from "@/lib/api/client";
import type { MatchedJob } from "@/lib/job-feed/types";
import { useAppQueryClient } from "@/lib/queries/client";
import s from "./match-deck.module.css";
import { placeOnly } from "./view";

// The job post itself, read here: free for everyone, so a card can be decided on without leaving My jobs.
export function JobReader({
  job,
  details,
  end,
  footer,
  onClose,
}: {
  job: MatchedJob | null;
  // What we know about the job, above its post, and what can be done with it, below.
  details?: ReactNode;
  end?: ReactNode;
  footer: ReactNode;
  onClose: () => void;
}) {
  const { cards, page } = useMessages("jobs");
  const id = job?.id ?? "";
  const { data, isError, refetch } = useQuery(
    {
      queryKey: ["job-post", id],
      queryFn: async () => (await api.jobPost(id)).text.trim(),
      enabled: id !== "",
      staleTime: Infinity,
    },
    useAppQueryClient(),
  );
  return (
    <Dialog
      open={job !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="lg"
      title={job?.title ?? ""}
      description={job ? [job.company, placeOnly(job)].filter(Boolean).join(", ") : undefined}
      footer={footer}
    >
      {details}
      {data ? (
        <div className={s.post}>
          {postBlocks(data).map((block, i) =>
            block.kind === "head" ? (
              <h3 key={i}>{block.text}</h3>
            ) : block.kind === "list" ? (
              <ul key={i}>
                {block.items.map((item, n) => (
                  <li key={n}>{item}</li>
                ))}
              </ul>
            ) : (
              <p key={i}>{block.text}</p>
            ),
          )}
        </div>
      ) : isError ? (
        <div className={s.postNote}>
          <p>{cards.readFailed}</p>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            {page.tryAgain}
          </Button>
        </div>
      ) : data === "" ? (
        <p className={s.postNote}>{cards.readEmpty}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <span role="status" className="sr-only">
            {cards.reading}
          </span>
          {["w-40", "w-full", "w-11/12", "w-4/5", "w-full", "w-2/3"].map((width, i) => (
            <Skeleton key={i} className={`h-4 max-w-full ${width}`} />
          ))}
        </div>
      )}
      {end}
    </Dialog>
  );
}
