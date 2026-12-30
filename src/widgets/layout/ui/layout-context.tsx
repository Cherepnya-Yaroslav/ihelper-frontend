import type { PropsWithChildren } from "react";
import { LayoutFooter } from "./layout-footer";

export function LayoutViewport({ children, className = "" }: PropsWithChildren<{ className?: string }>) {
  return (
    <>
      <div className={`site-viewport ${className}`}>{children}</div>
      <LayoutFooter />
    </>
  );
}

export function LayoutContext({ children, showcase }: PropsWithChildren<{ showcase?: "news" | "info" }>) {
  return (
    <div data-showcase={showcase} className={showcase ? undefined : "site-shell"}>
      <LayoutViewport>{children}</LayoutViewport>
    </div>
  );
}
