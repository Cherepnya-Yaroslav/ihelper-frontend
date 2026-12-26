import type { CSSProperties } from "react";
import styles from "./shimmer-skeleton.module.css";

// Adapted from the local dashboard's Unlumen Shimmer Skeleton.
export function ShimmerSkeleton({
  fill,
  className = "",
  style
}: {
  fill?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={`${styles.shimmer} ${className}`}
      data-skeleton={fill ? "cover" : "line"}
      style={style}
    />
  );
}
