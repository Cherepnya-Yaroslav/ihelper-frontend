import Typograf from "typograf";
import { keepWordsTogether } from "./typography";

// Typograf protects HTML tags, attributes and code blocks before applying the rule.
const rule =
  "common/nbsp/ihelperShortWords";
if (!Typograf.getRule(rule)) {
  Typograf.addRule({
    name: rule,
    handler: keepWordsTogether
  });
}
const formatter = new Typograf({
  locale: ["ru"],
  disableRule: ["*"],
  enableRule: [rule]
});

export function htmlTypography(
  html: string
): string {
  return formatter.execute(html);
}
