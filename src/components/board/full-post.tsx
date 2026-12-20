"use client";

// The job's own description, in the open job's panel: all of it signed in, else its first two lines and the way to sign in.
import { useEffect, useState } from "react";
import { readShownPost, type ShownPost } from "@/lib/job-feed/read-post";
import s from "./board.module.css";
import { LockIcon } from "./job-row";
import { postBlocks } from "./post-blocks";
import { useViewer } from "./use-viewer";
import { useBoardWords } from "./words";

const kept = new Map<string, ShownPost>();
// Reading a post counts against an hourly limit, so a quick look through the list reads none.
const SETTLE_MS = 350;

export function FullPost({ id, signInHref }: { id: string; signInHref: string }) {
  const { user, loading } = useViewer();
  const { t: words } = useBoardWords();
  const t = words.panel;
  const key = loading ? null : `${user ? "in" : "out"}:${id}`;
  const [answer, setAnswer] = useState<ShownPost | "failed" | null>(null);
  const [round, setRound] = useState(0);
  const post = (key && kept.get(key)) || (answer === "failed" ? null : answer);

  useEffect(() => {
    if (!key || kept.has(key)) return;
    let live = true;
    const wait = window.setTimeout(() => {
      readShownPost(id, key.startsWith("in:"))
        .then((read) => {
          kept.set(key, read);
          if (live) setAnswer(read);
        })
        .catch(() => {
          if (live) setAnswer("failed");
        });
    }, SETTLE_MS);
    return () => {
      live = false;
      window.clearTimeout(wait);
    };
  }, [key, id, round]);

  return (
    <section className={s.post} aria-label={t.post}>
      <h3>{t.about}</h3>
      {post?.text && post.cut ? (
        <>
          <p className={s.postOpening}>{post.text}</p>
          <div className={s.postLock}>
            <div className={s.postHid} aria-hidden>
              <i />
              <i />
              <i />
              <i />
            </div>
            <a href={signInHref}>
              <LockIcon />
              {t.postLocked}
            </a>
          </div>
        </>
      ) : post?.text ? (
        postBlocks(post.text).map((block, i) =>
          block.kind === "head" ? (
            <h4 key={i}>{block.text}</h4>
          ) : block.kind === "list" ? (
            <ul key={i}>
              {block.items.map((item, n) => (
                <li key={n}>{item}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{block.text}</p>
          ),
        )
      ) : answer === "failed" ? (
        <p>
          {t.postFailed}{" "}
          <button
            type="button"
            className={s.textBtn}
            onClick={() => {
              setAnswer(null);
              setRound((n) => n + 1);
            }}
          >
            {words.tryAgain}
          </button>
        </p>
      ) : post ? (
        <p>{t.noPost}</p>
      ) : (
        <div className={s.postWait} aria-busy="true" aria-label={t.postLoading}>
          <i />
          <i />
          <i />
        </div>
      )}
    </section>
  );
}
