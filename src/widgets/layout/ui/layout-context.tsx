import { PropsWithChildren } from "react";

export function LayoutContext(props: PropsWithChildren<{ showcase?: "news" | "info" }>) {
  return (
    <div
      data-showcase={props.showcase}
      className={
        props.showcase ? "min-h-svh flex flex-col" : "site-shell min-h-svh flex flex-col"
      }
    >
      {props.children}
    </div>
  );
}
