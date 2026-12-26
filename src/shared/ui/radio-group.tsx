"use client";

import * as React from "react";
import { ReactNode } from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { CircleIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

function RadioGroup({
  className,
  ...props
}: React.ComponentProps<
  typeof RadioGroupPrimitive.Root
>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn(
        "grid gap-3",
        className
      )}
      {...props}
    />
  );
}

function RadioGroupItem({
  className,
  label,
  ...props
}: React.ComponentProps<
  typeof RadioGroupPrimitive.Item
> & {
  label?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <RadioGroupPrimitive.Item
        data-slot="radio-group-item"
        className={cn(
          "aspect-square size-4 shrink-0 rounded-full border border-[var(--primary-blue)] bg-white outline-none cursor-pointer",
          className
        )}
        {...props}
      >
        <RadioGroupPrimitive.Indicator
          data-slot="radio-group-indicator"
          className="relative flex items-center justify-center"
        >
          <CircleIcon className="text-transparent fill-[var(--primary-blue)] absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2" />
        </RadioGroupPrimitive.Indicator>
      </RadioGroupPrimitive.Item>
      <label
        htmlFor={props.id}
        className="text-[var(--primary-grey)] text-sm font-light select-none cursor-pointer"
      >
        {label}
      </label>
    </div>
  );
}

export { RadioGroup, RadioGroupItem };
