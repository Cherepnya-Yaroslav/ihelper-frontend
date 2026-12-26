import * as React from "react";
import {Slot} from "@radix-ui/react-slot";
import {
  cva,
  type VariantProps
} from "class-variance-authority";

import {cn} from "@/shared/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center border border-transparent cursor-pointer text-nowrap transition ease-in-out",
  {
    variants: {
      variant: {
        default: "",
        primary:
          "text-white font-semibold bg-[var(--primary-blue)] rounded-[6px] ms:rounded-[10px] hover:bg-[#3648F3]",
        outline:
          "border-white text-white font-semibold rounded-lg hover:bg-[var(--white)] hover:text-[var(--black)]",
        "outline-grey":
          "border-[var(--primary-grey)] text-[var(--primary-grey)] font-semibold rounded-[6px] ms:rounded-lg hover:opacity-70"
      },
      size: {
        default:
          "min-h-8.5 ms:min-h-11 py-1 ms:py-2 px-4 text-sm ms:text-base"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);

export function Button({
                         className,
                         variant,
                         size,
                         asChild = false,
                         ...props
                       }: React.ComponentProps<"button"> &
  VariantProps<
    typeof buttonVariants
  > & {
  asChild?: boolean;
}) {
  const Comp = asChild
    ? Slot
    : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(
        buttonVariants({
          variant,
          size,
          className
        })
      )}
      {...props}
    />
  );
}
