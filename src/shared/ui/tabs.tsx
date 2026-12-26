"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/shared/lib/utils";

function Tabs({
  className,
  ...props
}: React.ComponentProps<
  typeof TabsPrimitive.Root
>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn(
        "flex flex-col",
        className
      )}
      {...props}
    />
  );
}

function TabsList({
  className,
  ...props
}: React.ComponentProps<
  typeof TabsPrimitive.List
>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "mx-auto inline-flex gap-2 rounded-full border border-white/10 bg-white/[0.06] p-1 shadow-[0_18px_50px_rgba(0,0,0,0.18)]",
        className
      )}
      {...props}
    />
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<
  typeof TabsPrimitive.Trigger
>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "cursor-pointer select-none rounded-full px-10 py-2 text-nowrap font-semibold text-white/58 transition ease-in-out hover:bg-white/8 hover:text-white data-[state=active]:bg-[#2b6fff] data-[state=active]:text-white",
        className
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<
  typeof TabsPrimitive.Content
>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        "flex-1 outline-none",
        className
      )}
      {...props}
    />
  );
}

export {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent
};
