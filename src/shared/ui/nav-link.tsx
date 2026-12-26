"use client";

import { ComponentProps } from "react";
import {
  Link,
  usePathname
} from "@/shared/i18n/navigation";

export function NavLink({
  href,
  ...rest
}: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      aria-current={
        isActive ? "page" : undefined
      }
      className="aria-[current=page]:opacity-50"
      {...rest}
    />
  );
}
