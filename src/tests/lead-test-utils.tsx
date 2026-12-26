import {
  render as renderUI,
  type RenderOptions
} from "@testing-library/react";
import type { ReactNode } from "react";
import { LeadRequestProvider } from "@/shared/ui/lead-request-provider";
export function render(
  ui: ReactNode,
  options?: RenderOptions
) {
  return renderUI(ui, {
    wrapper: LeadRequestProvider,
    ...options
  });
}
