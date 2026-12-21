"use client";

import { getQueryClient } from "@/lib/queries/client";
import { WRITINGS } from "@/lib/queries/keys";

export function forgetWritings(): void {
  const client = getQueryClient();
  void client.invalidateQueries({ queryKey: WRITINGS });
}
