"use client";

import React from "react";
import Link from "next/link";

interface UiLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  title?: string;
  "aria-label"?: string;
  "aria-current"?: React.AriaAttributes["aria-current"];
  target?: "_blank" | "_self";
  rel?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  isExternal?: boolean;
}

const UiLink: React.FC<UiLinkProps> = ({
  href,
  children,
  className = "",
  title,
  "aria-label": label,
  "aria-current": current,
  target,
  rel = "",
  onClick,
  isExternal = false
}) => {
  if (isExternal) {
    return (
      <a
        href={href}
        title={title}
        aria-label={label}
        aria-current={current}
        target={target ?? "_blank"}
        rel={
          rel || "noopener noreferrer"
        }
        className={className}
        onClick={onClick}
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      href={href}
      title={title}
      aria-label={label}
      aria-current={current}
      className={className}
      target={target}
      rel={rel || (target === "_blank" ? "noopener noreferrer" : undefined)}
      onClick={onClick}
    >
      {children}
    </Link>
  );
};

export default UiLink;
