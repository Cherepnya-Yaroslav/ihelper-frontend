import { PropsWithClassName } from "@/shared/types/utils";
import { PropsWithChildren } from "react";
import { cn } from "@/shared/lib/utils";

export function Badge({
  className,
  children
}: PropsWithClassName<PropsWithChildren>) {
  return (
    <div
      className={cn(
        "inline-flex px-2.5 py-0.5 text-[var(--text-green)] bg-[var(--primary-green)] text-xs rounded-full text-nowrap",
        className
      )}
    >
      {children}
    </div>
  );
}
