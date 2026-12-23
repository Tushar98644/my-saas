import { Skeleton } from "@/components/ui/skeleton";

export function SignInFormSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-11 w-full rounded-full" />
      <div className="h-4" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-12" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
      <Skeleton className="h-11 w-full rounded-full" />
      <Skeleton className="h-9.75 w-full" />
    </div>
  );
}
