"use client";

// The job's own description, in the open job's panel: all of it signed in, else its first two lines and the way to sign in.
import { useQuery } from "@tanstack/react-query";
import { useAppQueryClient } from "@/lib/queries/client";
import { LockIcon } from "../icons";
import { postBlocks } from "./post-blocks";
import { postQuery } from "../queries";
import { useSettledValue } from "../use-settled";
import { useViewer } from "../use-viewer";
import { useBoardWords } from "../words";

// Reading a post counts against an hourly limit, so a quick look through the list reads none.
const SETTLE_MS = 350;

export function FullPost({ id, signInHref }: { id: string; signInHref: string }) {
  const { user, loading, pro } = useViewer();
  const { t: words } = useBoardWords();
  const t = words.panel;
  const settled = useSettledValue(id, SETTLE_MS, null);
  const {
    data: post,
    isError,
    refetch,
  } = useQuery(
    {
      ...postQuery(id, user ? { id: user.id, pro } : null),
      enabled: !loading && settled === id,
    },
    useAppQueryClient(),
  );

  return (
    <section className="grid gap-2.5" aria-label={t.post}>
      <h3 className="mt-1 text-[15.5px] font-semibold">{t.about}</h3>
      {post?.text && post.cut ? (
        <>
          <p className="line-clamp-2 max-w-[68ch] text-[14.5px] leading-[1.6] text-pretty wrap-anywhere whitespace-normal text-[#333]">
            {post.text}
          </p>
          <div className="grid place-items-center [&_svg]:flex-none [&_svg]:text-paint-iris-ink">
            <div
              className="grid w-full gap-3 [mask-image:linear-gradient(#000,rgb(0_0_0/0.2))] pt-0.5 pb-2.5 [grid-area:1/1]"
              aria-hidden
            >
              <i className="block h-2.75 rounded-md bg-[#e9ebf3] last:w-[68%] nth-[2]:w-[94%] nth-[3]:w-[97%]" />
              <i className="block h-2.75 rounded-md bg-[#e9ebf3] last:w-[68%] nth-[2]:w-[94%] nth-[3]:w-[97%]" />
              <i className="block h-2.75 rounded-md bg-[#e9ebf3] last:w-[68%] nth-[2]:w-[94%] nth-[3]:w-[97%]" />
              <i className="block h-2.75 rounded-md bg-[#e9ebf3] last:w-[68%] nth-[2]:w-[94%] nth-[3]:w-[97%]" />
            </div>
            <a
              className="relative z-1 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white py-2.5 pr-5 pl-4.25 text-[14.5px] leading-[1.3] font-medium text-neutral-950 shadow-[0_0_0_1px_rgb(20_30_90/0.09),0_1px_2px_rgb(20_30_90/0.06),0_6px_18px_rgb(20_30_90/0.1)] transition-[box-shadow] duration-150 [grid-area:1/1] hover:shadow-[0_0_0_1px_rgb(114_100_216/0.45),0_1px_2px_rgb(20_30_90/0.06),0_8px_22px_rgb(20_30_90/0.13)]"
              href={signInHref}
            >
              <LockIcon />
              {t.postLocked}
            </a>
          </div>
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
            <p
              className="max-w-[68ch] text-[14.5px] leading-[1.6] text-pretty wrap-anywhere whitespace-pre-line text-[#333]"
              key={i}
            >
              {block.text}
            </p>
          ),
        )
      ) : post ? (
        <p className="max-w-[68ch] text-[14.5px] leading-[1.6] text-pretty wrap-anywhere whitespace-pre-line text-[#333]">
          {t.noPost}
        </p>
      ) : isError ? (
        <p className="max-w-[68ch] text-[14.5px] leading-[1.6] text-pretty wrap-anywhere whitespace-pre-line text-[#333]">
          {t.postFailed}{" "}
          <button
            type="button"
            className="cursor-pointer text-pen-600 underline underline-offset-2 max-sm:min-h-11"
            onClick={() => void refetch()}
          >
            {words.tryAgain}
          </button>
        </p>
      ) : (
        <div className="grid gap-2.5" aria-busy="true" aria-label={t.postLoading}>
          <i className="block h-3 rounded-md bg-[#eceff5] last:w-[60%]" />
          <i className="block h-3 rounded-md bg-[#eceff5] last:w-[60%]" />
          <i className="block h-3 rounded-md bg-[#eceff5] last:w-[60%]" />
        </div>
      )}
    </section>
  );
}
