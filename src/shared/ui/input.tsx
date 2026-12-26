import * as React from "react";

import { cn } from "@/shared/lib/utils";

export function Input({
  className,
  type,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "inline-flex py-3.5 px-5 text-sm bg-white outline-0 rounded-[10px] font-light focus:placeholder:opacity-0",
        className
      )}
      {...props}
    />
  );
}
