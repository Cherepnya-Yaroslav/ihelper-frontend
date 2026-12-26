import type { MouseEventHandler } from "react";
import Image from "next/image";
import Link from "next/link";
import { PropsWithClassName } from "@/shared/types/utils";
import { cn } from "@/shared/lib/utils";
import styles from "./logo.module.css";

export function Logo({
  className,
  label,
  onClick
}: PropsWithClassName & {
  label?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <Link href="/" aria-label={label} onClick={onClick} className={cn(styles.logo, className)}>
      <Image
        src="/img/brand/ihelper-logo.svg"
        alt="Айхелпер"
        width={373}
        height={77}
        priority
        unoptimized
      />
    </Link>
  );
}
