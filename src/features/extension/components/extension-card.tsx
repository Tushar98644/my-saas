"use client";

import { Puzzle, Unplug } from "lucide-react";
import { useState } from "react";
import { CardMark } from "@/features/account/components/upgrade/card-mark";
import { errorMessage } from "@/features/account/components/errors";
import { Button, buttonClasses } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { api } from "@/lib/api/client";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import type { ExtensionConnection } from "@/features/extension/lib/types";
import { extensionDisconnected, useExtensionConnection } from "./use-extension-connection";

type ExtensionWords = Messages["account"]["extension"];

const DAY = { month: "short", day: "numeric", year: "numeric" } as const;

function connectionLine(
  words: ExtensionWords,
  format: Format,
  { connectedAt, browsers }: ExtensionConnection,
): string {
  const date = format.date(connectedAt, DAY);
  return browsers > 1
    ? fmt(words.connectedIn, { count: browsers, date })
    : fmt(words.connected, { date });
}

export function ExtensionCard() {
  const words = useMessages("account").extension;
  const format = useFormat();
  const { data: connection, isPending } = useExtensionConnection();
  const [pending, setPending] = useState(false);

  async function disconnect() {
    setPending(true);
    try {
      await api.disconnectExtension();
      extensionDisconnected();
      toast({ title: words.disconnected, description: words.everyBrowser });
    } catch (error) {
      toast({
        title: words.disconnectFailed,
        description: errorMessage(error),
        variant: "error",
      });
    } finally {
      setPending(false);
    }
  }

  if (isPending) return null;
  if (!connection) return <ExtensionOffer />;
  return (
    <Card id="chrome-extension" role="region" aria-labelledby="chrome-extension-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <CardHeader>
          <CardTitle as="h2" id="chrome-extension-title" className="flex items-center gap-3">
            <CardMark icon={Puzzle} tone="forest" />
            {words.title}
          </CardTitle>
          <CardDescription className="max-w-prose">
            {connectionLine(words, format, connection)}
          </CardDescription>
        </CardHeader>
        <Button
          variant="secondary"
          onClick={() => void disconnect()}
          loading={pending}
          className="w-full shrink-0 sm:w-auto"
        >
          <Unplug />
          {words.disconnect}
        </Button>
      </div>
    </Card>
  );
}

function ExtensionOffer() {
  const words = useMessages("account").extension;
  return (
    <Card id="chrome-extension" role="region" aria-labelledby="chrome-extension-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <CardHeader>
          <CardTitle as="h2" id="chrome-extension-title" className="flex items-center gap-3">
            <CardMark icon={Puzzle} tone="forest" />
            {words.title}
            {CHROME_STORE_URL ? null : <Badge>{words.soon}</Badge>}
          </CardTitle>
          <CardDescription className="max-w-prose">
            {words.pitch}
            {CHROME_STORE_URL ? null : ` ${words.soonStore}`}
          </CardDescription>
        </CardHeader>
        {CHROME_STORE_URL ? (
          <a
            href={CHROME_STORE_URL}
            target="_blank"
            rel="noreferrer"
            className={buttonClasses({
              variant: "secondary",
              className: "w-full shrink-0 sm:w-auto",
            })}
          >
            {words.add}
          </a>
        ) : null}
      </div>
    </Card>
  );
}
