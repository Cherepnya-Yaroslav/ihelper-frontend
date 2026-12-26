import { PropsWithChildren } from "react";

export function LayoutContent(
  props: PropsWithChildren
) {
  return (
    <main className="flex-1">
      {props.children}
    </main>
  );
}
