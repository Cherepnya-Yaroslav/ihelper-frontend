import { MousePointer2 } from "lucide-react";
import styles from "./cursor-hint.module.css";

export function CursorHint({ target }: { target: string }) {
  return (
    <span className={styles.hint} data-cursor-hint={target} aria-hidden="true">
      <MousePointer2 strokeWidth={1.6} />
    </span>
  );
}
