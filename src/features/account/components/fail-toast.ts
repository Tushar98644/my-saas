"use client";

import { toast } from "@/components/ui/toast";
import { errorMessage } from "./errors";

export function failToast(title: string, error: unknown): void {
  toast({ title, description: errorMessage(error), variant: "error" });
}
