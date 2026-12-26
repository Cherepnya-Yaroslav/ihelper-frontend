"use client";

import * as React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { cn } from "@/shared/lib/utils";
import AccordionTriggerIcon from "@/shared/icons/accordion-trigger.svg";
import AccordionTriggerOpenIcon from "@/shared/icons/accordion-trigger-open.svg";

function Accordion({
  className,
  ...props
}: React.ComponentProps<
  typeof AccordionPrimitive.Root
>) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cn(
        "grid gap-3 md:gap-5",
        className
      )}
      {...props}
    />
  );
}

function AccordionItem({
  className,
  ...props
}: React.ComponentProps<
  typeof AccordionPrimitive.Item
>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn(
        "group bg-[var(--light)] rounded-[10px] data-[state=open]:bg-[var(--primary-blue)] data-[state=open]:text-[var(--white)]",
        className
      )}
      {...props}
    />
  );
}

function AccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<
  typeof AccordionPrimitive.Trigger
>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "w-full px-5 py-4 flex items-center gap-5 cursor-pointer",
          className
        )}
        {...props}
      >
        <AccordionTriggerOpenIcon className={cn("w-8 md:w-8.5 text-[var(--primary-blue)] flex-shrink-0 text-[var(--white)]", "hidden group-data-[state=open]:block")} />
        <AccordionTriggerIcon className={cn("w-7 md:w-7.5 text-[var(--primary-blue)] flex-shrink-0", "group-data-[state=open]:hidden")} />
        <span className="text-[var(--primary-black)] text-left font-ruberoid font-medium group-data-[state=open]:text-[var(--white)]">
          {children}
        </span>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({
  className,
  children,
  ...props
}: React.ComponentProps<
  typeof AccordionPrimitive.Content
>) {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      {...props}
    >
      <div
        className={cn(
          "p-4 pl-17.5",
          className
        )}
      >
        {children}
      </div>
    </AccordionPrimitive.Content>
  );
}

export {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent
};
