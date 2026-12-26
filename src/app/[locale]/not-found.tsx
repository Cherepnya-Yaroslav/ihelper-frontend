import {
  LayoutContent,
  LayoutContext,
  LayoutFooter,
  LayoutHeader
} from "../../widgets/layout";
import { SectionNotFound } from "../../widgets/section";

// TODO как сделать именно на next-intl
export default function NotFound() {
  return (
    <LayoutContext>
      <LayoutHeader />
      <LayoutContent>
        <SectionNotFound />
      </LayoutContent>
      <LayoutFooter />
    </LayoutContext>
  );
}