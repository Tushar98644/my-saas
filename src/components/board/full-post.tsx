"use client";

// The job's own description, in the open job's panel, for everyone. A visitor may get only the opening of some
// posts (api/board/[id]/post); a free sign-in shows the rest.
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import s from "./board.module.css";
import { postBlocks } from "./post-blocks";
import { useViewer } from "./use-viewer";
import { useBoardWords } from "./words";

type Post = { text: string; cut: boolean };

const kept = new Map<string, Post>();
// Reading a post counts against an hourly limit, so a quick look through the list reads none.
const SETTLE_MS = 350;

async function readPost(id: string, signedIn: boolean): Promise<Post> {
  if (signedIn) return { text: (await api.jobPost(id)).text.trim(), cut: false };
  const res = await fetch(`/api/board/${encodeURIComponent(id)}/post`);
  if (!res.ok) throw new Error(`post ${res.status}`);
  return (await res.json()) as Post;
}

export function FullPost({ id, signInHref }: { id: string; signInHref: string }) {
  const { user, loading } = useViewer();
  const { t: words } = useBoardWords();
  const t = words.panel;
  const key = loading ? null : `${user?.id ?? "guest"}:${id}`;
  const [answer, setAnswer] = useState<Post | "failed" | null>(null);
  const [round, setRound] = useState(0);
  const post = (key && kept.get(key)) || (answer === "failed" ? null : answer);

  useEffect(() => {
    if (!key || kept.has(key)) return;
    let live = true;
    const wait = window.setTimeout(() => {
      readPost(id, !key.startsWith("guest:"))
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
      {post?.text ? (
        <>
          {postBlocks(post.text).map((block, i) =>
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
          )}
          {post.cut ? (
            <a className={s.readAll} href={signInHref}>
              {t.readAll}
            </a>
          ) : null}
        </>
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
