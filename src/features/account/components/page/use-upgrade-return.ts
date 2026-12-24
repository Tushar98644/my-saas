"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "@/components/ui/toast";

export function useUpgradeReturn(next: string | null, message: string | null): void {
  const router = useRouter();
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current || !next || !message) return;
    sent.current = true;
    toast({ title: message, variant: "success" });
    router.replace(next);
  }, [next, message, router]);
}
