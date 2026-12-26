"use client";

import * as React from "react";
import { ReactNode } from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { SquareIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

function Checkbox({
  className,
  label,
  ...props
}: React.ComponentProps<
  typeof CheckboxPrimitive.Root
> & {
  label?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <CheckboxPrimitive.Root
        data-slot="checkbox"
        className={cn(
          "border border-[var(--primary-blue)] bg-white size-4 shrink-0 rounded-[4px] outline-none cursor-pointer",
          className
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator
          data-slot="checkbox-indicator"
          className="relative flex items-center justify-center text-current transition-none "
        >
          <SquareIcon className="text-transparent fill-[var(--primary-blue)] absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <label
        htmlFor={props.id}
        className="text-[var(--primary-grey)] font-light text-sm select-none cursor-pointer"
      >
        {label}
      </label>
    </div>
  );
}

export { Checkbox };
