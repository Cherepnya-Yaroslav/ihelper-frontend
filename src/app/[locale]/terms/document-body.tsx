import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import { DocumentContents } from "./document-contents";

type Props = {
  children: ReactNode;
  className: string;
  articleLabel?: string;
  appendix?: string;
};

/** Derive the mobile index from the same headings as the legal text. */
export function DocumentBody({ children, className, articleLabel, appendix }: Props) {
  const sections: { id: string; title: string }[] = [];
  const body = Children.map(children, child => {
    if (!isValidElement<{ id?: string; children: ReactNode }>(child) || child.type !== "h2") return child;
    const title = Children.toArray(child.props.children).join("").trim();
    if (articleLabel && !/^\d+\./.test(title)) return child;
    const id = child.props.id || "section-" + (sections.length + 1);
    sections.push({ id, title });
    return cloneElement(child, { id });
  });
  if (appendix) sections.push({ id: "work-terms", title: appendix });
  const Body = articleLabel ? "article" : "div";

  return (
    <>
      <DocumentContents sections={sections} />
      <Body className={className} aria-label={articleLabel}>{body}</Body>
    </>
  );
}
