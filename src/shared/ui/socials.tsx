import { ReactNode } from "react";
import UiLink from "@/shared/ui/ui-link";

export interface SocialItemProps {
  name: string;
  href: string;
  icon: ReactNode;
}

export interface SocialsProps {
  items: SocialItemProps[];
}

export function Socials({
  items
}: SocialsProps) {
  return (
    <div className="flex gap-2.5">
      {items.map(
        ({ name, href, icon }) => (
          <UiLink
            key={name}
            href={href}
            className="inline-flex hover:opacity-80 transition ease-in-out"
            isExternal
          >
            {icon}
          </UiLink>
        )
      )}
    </div>
  );
}
