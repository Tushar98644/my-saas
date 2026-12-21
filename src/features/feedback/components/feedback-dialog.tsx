"use client";

import { useId, useState, type FormEvent } from "react";
import { Bug, Lightbulb, MessageCircle, type LucideIcon } from "lucide-react";
import { errorMessage } from "@/features/account/components/errors";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { BRAND } from "@/config/brand";
import { rich } from "@/i18n/rich";
import { api } from "@/lib/api/client";
import { FEEDBACK_KINDS, FEEDBACK_LIMITS, type FeedbackKind } from "@/features/feedback/lib/types";
import { useMessages } from "@/i18n/client";
import { cn } from "@/lib/utils";

// Plain line icons: grey until picked, then the brand colour with the tile.
const KIND_ICON: Record<FeedbackKind, LucideIcon> = {
  bug: Bug,
  idea: Lightbulb,
  other: MessageCircle,
};

export type FeedbackDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function FeedbackDialog({ open, onOpenChange }: FeedbackDialogProps) {
  const t = useMessages("ui").feedback;
  const app = useMessages("app");
  const kindName = useId();
  const [kind, setKind] = useState<FeedbackKind>("bug");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if (text.length < FEEDBACK_LIMITS.minChars) {
      setError(t.tooShort);
      return;
    }
    setSending(true);
    setError(null);
    try {
      // The path only: a query string can hold ids that say more than the page does.
      await api.feedback({ kind, message: text, pagePath: window.location.pathname });
      setMessage("");
      onOpenChange(false);
      toast({ title: t.sent, variant: "success" });
    } catch (failure) {
      setError(errorMessage(failure, app.errors));
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={t.title}
      description={t.description}
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium text-ink">{t.about}</legend>
          <div className="grid grid-cols-3 gap-2">
            {FEEDBACK_KINDS.map((value) => {
              const Icon = KIND_ICON[value];
              const picked = kind === value;
              return (
                <label key={value} className="relative min-w-0">
                  <input
                    type="radio"
                    name={kindName}
                    value={value}
                    checked={kind === value}
                    onChange={() => setKind(value)}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "group/kind flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border bg-surface px-2 py-3 text-center text-sm font-medium transition-colors",
                      "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--accent)",
                      picked
                        ? "border-primary/40 bg-primary/[0.03] text-ink"
                        : "border-border text-muted hover:border-border-control hover:text-ink",
                    )}
                  >
                    <Icon
                      aria-hidden
                      strokeWidth={1.75}
                      className={cn(
                        "size-5 transition-colors",
                        picked ? "text-primary" : "text-subtle group-hover/kind:text-muted",
                      )}
                    />
                    {t.kinds[value]}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <Field label={t.note} error={error}>
          <Textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={t.placeholders[kind]}
            maxLength={FEEDBACK_LIMITS.maxChars}
            rows={5}
            data-autofocus
            className="resize-none"
          />
        </Field>
        <div className="-mt-3 text-right text-xs text-muted tabular-nums" aria-hidden="true">
          {message.length}/{FEEDBACK_LIMITS.maxChars}
        </div>
        <Button type="submit" loading={sending} className="w-full">
          {t.send}
        </Button>
        <p className="-mt-2 text-center text-[13px]/5 text-muted">
          {rich(
            t.needHelp,
            {
              link: (chunk) => (
                <a
                  href={`mailto:${BRAND.supportEmail}`}
                  className="font-medium text-ink underline decoration-ink/25 underline-offset-2 hover:decoration-ink"
                >
                  {chunk}
                </a>
              ),
            },
            { email: BRAND.supportEmail },
          )}
        </p>
      </form>
    </Dialog>
  );
}
