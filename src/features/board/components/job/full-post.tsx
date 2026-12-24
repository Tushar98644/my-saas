"use client";

import { useEffect } from "react";
import { refusedWith } from "../data/ask";
import { useQuery } from "@tanstack/react-query";
import { useMessages } from "@/i18n/client";
import { isApiError } from "@/lib/api/account";
import { track } from "@/lib/analytics/client";
import { useLimitReached } from "@/lib/analytics/free-limit";
import { useAppQueryClient } from "@/lib/queries/client";
import { LockIcon } from "../ui/icons";
import { postBlocks } from "./post-blocks";
import { postQuery } from "../data/queries";
import { asksPost, type BoardJob } from "../data/types";
import { openProSheet } from "../pro/pro-sheet";
import { btn } from "../ui/ui";
import { useViewer } from "../search/use-viewer";
import { useBoardWords } from "../ui/words";

const TEXT =
  "max-w-[68ch] text-[14.5px] leading-[1.6] text-pretty wrap-anywhere whitespace-pre-line text-[#333]";

function Lines() {
  const t = useBoardWords().t.panel;
  return (
    <div className="grid gap-2.5" aria-busy="true" aria-label={t.postLoading}>
      {[1, 2, 3].map((line) => (
        <i key={line} className="block h-3 rounded-md bg-[#eceff5] last:w-[60%]" />
      ))}
    </div>
  );
}

export function FullPost({
  job,
  mayRead,
  signInHref,
}: {
  job: BoardJob;
  mayRead: boolean;
  signInHref: string;
}) {
  const { user, loading, pro } = useViewer();
  const { t: words } = useBoardWords();
  const t = words.panel;
  const { getPro } = useMessages("boardFrame").nav;
  const { data, isError, error, refetch } = useQuery(
    {
      ...postQuery(job.id, user ? { id: user.id, pro } : null),
      enabled: mayRead && !loading && asksPost(job, !!user),
    },
    useAppQueryClient(),
  );
  const kept = job.first && { text: job.first[0], cut: job.first[1] };
  const post = data?.text ? data : (kept ?? data);
  // Free's descriptions of the day are read: asking again would not bring more.
  const usedUp = isApiError(error, "rate_limited") && error.reason === "free_posts";
  useEffect(() => {
    if (usedUp) track("description_limit_reached");
  }, [job.id, usedUp]);
  useLimitReached(!!post?.text && !!post.cut && !user && !loading && "description_signed_out");
  const failed = usedUp ? (
    <div className="grid justify-items-start gap-3">
      <p className={TEXT}>{error.message}</p>
      <button
        type="button"
        className={btn("light", "sm")}
        data-pro
        onClick={() => openProSheet("descriptions", t.postsPro)}
      >
        {getPro}
      </button>
    </div>
  ) : (
    <p className={TEXT}>
      {refusedWith(error) ?? t.postFailed}{" "}
      <button
        type="button"
        className="cursor-pointer text-pen-600 underline underline-offset-2 max-sm:min-h-11"
        onClick={() => void refetch()}
      >
        {words.tryAgain}
      </button>
    </p>
  );

  return (
    <section className="grid gap-2.5" aria-label={t.post}>
      <h3 className="mt-1 text-[15.5px] font-semibold">{t.about}</h3>
      {post?.text && post.cut ? (
        <>
          <p className="line-clamp-2 max-w-[68ch] text-[14.5px] leading-[1.6] text-pretty wrap-anywhere whitespace-normal text-[#333]">
            {post.text}
          </p>
          {user || loading ? (
            isError ? (
              failed
            ) : data ? (
              <p className={TEXT}>{t.noRest}</p>
            ) : (
              <Lines />
            )
          ) : (
            <div className="grid place-items-center [&_svg]:flex-none [&_svg]:text-paint-iris-ink">
              <div
                className="grid w-full gap-3 [mask-image:linear-gradient(#000,rgb(0_0_0/0.2))] pt-0.5 pb-2.5 [grid-area:1/1]"
                aria-hidden
              >
                {[1, 2, 3, 4].map((line) => (
                  <i
                    key={line}
                    className="block h-2.75 rounded-md bg-[#e9ebf3] last:w-[68%] nth-[2]:w-[94%] nth-[3]:w-[97%]"
                  />
                ))}
              </div>
              <a
                className="relative z-1 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white py-2.5 pr-5 pl-4.25 text-[14.5px] leading-[1.3] font-medium text-neutral-950 shadow-[0_0_0_1px_rgb(20_30_90/0.09),0_1px_2px_rgb(20_30_90/0.06),0_6px_18px_rgb(20_30_90/0.1)] transition-[box-shadow] duration-150 [grid-area:1/1] hover:shadow-[0_0_0_1px_rgb(114_100_216/0.45),0_1px_2px_rgb(20_30_90/0.06),0_8px_22px_rgb(20_30_90/0.13)]"
                href={signInHref}
              >
                <LockIcon />
                {t.postLocked}
              </a>
            </div>
          )}
        </>
      ) : post?.text ? (
        postBlocks(post.text).map((block, i) =>
          block.kind === "head" ? (
            <h4 className="mt-2.5 -mb-1 text-[14.5px] leading-[1.4] font-semibold" key={i}>
              {block.text}
            </h4>
          ) : block.kind === "list" ? (
            <ul
              className="grid max-w-[68ch] list-disc gap-1.5 pl-4.5 text-[14.5px] leading-[1.55] text-pretty text-[#333]"
              key={i}
            >
              {block.items.map((item, n) => (
                <li className="marker:text-[#9a9a9a]" key={n}>
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className={TEXT} key={i}>
              {block.text}
            </p>
          ),
        )
      ) : post ? (
        <p className={TEXT}>{t.noPost}</p>
      ) : isError ? (
        failed
      ) : (
        <Lines />
      )}
    </section>
  );
}
