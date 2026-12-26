import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode
} from "react";

// Unicode boundaries are intentional: JavaScript's \b does not recognise Cyrillic.
const shortWord =
  /(^|[^\p{L}\p{N}_])([а-яё]{1,2}|без|для|над|под|при|про|a|i)[ \t]+(?=\S|$)/giu;
const initials =
  /(^|[^\p{L}\p{N}_])([А-ЯЁA-Z]\.)[ \t]+(?=[А-ЯЁA-Z])/gu;
const protectedTags = new Set([
  "pre",
  "code",
  "kbd",
  "samp",
  "script",
  "style",
  "textarea",
  "option",
  "svg"
]);

/** Display-only spacing. Source content, punctuation, URLs and form values stay intact. */
export function keepWordsTogether(
  text: string
): string {
  return text
    .replace(shortWord, "$1$2\u00a0")
    .replace(shortWord, "$1$2\u00a0")
    .replace(initials, "$1$2\u00a0")
    .replace(initials, "$1$2\u00a0");
}

/** Opt-in rules for site pages; news keeps its existing formatting. */
export function keepSiteWordsTogether(text: string): string {
  return keepWordsTogether(text)
    .replace(
      /\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)/gu,
      (value) => value.replace(/[ \u202f]/g, "\u00a0")
    )
    // A whole amount includes its thousands groups and, when present, a unit.
    .replace(
      /\d+(?:[.,]\d+)?(?:[ \u00a0\u202f]\d{3})*(?:[ \u00a0\u202f]+(?:тыс\.|млн|млрд))?[ \u00a0\u202f]*(?:₽|%|руб(?:\.|лей|ля|ль)(?!\p{L})|SKU\b|МП(?!\p{L})|шт\.|кг(?!\p{L})|км(?!\p{L})|см(?!\p{L})|мм(?!\p{L})|час(?:а|ов)?(?!\p{L}))/gu,
      (value) => value.replace(/[ \u202f]/g, "\u00a0")
    )
    // Addresses and references: «д. 8», «ст. 6», «№ 152-ФЗ».
    .replace(
      /(^|[^\p{L}\p{N}_])((?:г|ул|д|стр|помещ|наб|п|ч|ст)\.|№)[ \t]+(?=\S|$)/giu,
      "$1$2\u00a0"
    )
    .replace(/(\([а-яё]\))[ \t]+/gu, "$1\u00a0")
    .replace(/(\d)[ \t]+(?=г\.(?:\s|$))/gu, "$1\u00a0");
}

/** Format rendered children on both server and client, without mutating the DOM. */
export function withTypography<
  T extends ReactNode
>(node: T, formatText = keepWordsTogether): T {
  function children(
    value: ReactNode
  ): ReactNode {
    if (Array.isArray(value)) {
      const result: ReactNode[] = [];
      let text = "";
      const flush = () => {
        if (text)
          result.push(
            formatText(text)
          );
        text = "";
      };
      for (const child of Children.toArray(
        value
      )) {
        if (
          typeof child === "string" ||
          typeof child === "number"
        ) {
          text += String(child);
        } else {
          flush();
          result.push(children(child));
        }
      }
      flush();
      return result;
    }
    if (typeof value === "string")
      return formatText(value);
    if (!isValidElement(value))
      return value;
    const element =
      value as ReactElement<{
        children?: ReactNode;
        contentEditable?:
          | boolean
          | "true"
          | "false"
          | "inherit"
          | "plaintext-only";
        lang?: string;
      }>;
    if (
      (typeof element.type ===
        "string" &&
        protectedTags.has(
          element.type
        )) ||
      (element.props.contentEditable &&
        element.props
          .contentEditable !==
          "false") ||
      (element.props.lang &&
        !element.props.lang.startsWith(
          "ru"
        )) ||
      element.props.children ===
        undefined
    )
      return value;
    return cloneElement(
      element,
      undefined,
      children(element.props.children)
    );
  }
  return children(node) as T;
}

export function withSiteTypography<T extends ReactNode>(node: T): T {
  return withTypography(node, keepSiteWordsTogether);
}
