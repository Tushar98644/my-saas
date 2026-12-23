"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Lazy, lazyComponent, useOpenedOnce } from "@/components/ui/lazy";
import { useSessionUserId } from "@/features/account/components/sign-in/session-user";
import { useFormat, useMessages } from "@/i18n/client";
import { useAppQueryClient } from "@/lib/queries/client";
import { writingsQuery } from "@/lib/queries/options";

const loader = lazyComponent(() => import("./letters-dialog").then((m) => m.LettersDialog));

// The door to every cover letter the account keeps, whichever job it was for; nothing until there is one. The page has
// read the newest already, so opening it asks for nothing.
export function AllLetters() {
  const { reader } = useMessages("letters");
  const format = useFormat();
  const userId = useSessionUserId() ?? "";
  const { data } = useQuery(
    { ...writingsQuery(userId), enabled: userId !== "" },
    useAppQueryClient(),
  );
  const [open, setOpen] = useState(false);
  const opened = useOpenedOnce(open);
  if (!data || (data.total === 0 && !opened)) return null;
  return (
    <>
      <Button variant="ghost" size="sm" className="self-start" onClick={() => setOpen(true)}>
        {reader.all} ({format.number(data.total)})
      </Button>
      {opened ? (
        <Lazy loader={loader} wanted props={{ open, onOpenChange: setOpen, userId, ...data }} />
      ) : null}
    </>
  );
}
