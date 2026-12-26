import { ClassName } from "@/shared/lib/types";
import { cn } from "@/shared/lib/utils";
import { NavLink } from "@/shared/ui/nav-link";

export interface MenuItemProps {
  href: string;
  name: string;
  disabled?: boolean;
}

export type MenuProps = {
  items: MenuItemProps[];
  isCompact?: boolean;
} & ClassName;

export function Menu({
  items,
  isCompact,
  className
}: MenuProps) {
  return (
    <nav
      className={cn(
        "h-full flex items-center",
        className
      )}
    >
      <ul className="h-full flex">
        {items.map((item) => (
          <li
            key={item.name}
            className="flex items-center"
          >
            <NavLink
              href={item.href}
              className={cn(
                "h-full flex items-center text-nowrap aria-[current=page]:text-[var(--primary-blue)] transition ease-in-out",
                {
                  "text-[#AFAFAF] pointer-events-none":
                    item.disabled,
                  "hover:text-[var(--primary-blue)]":
                    !item.disabled,
                  "px-4 font-light":
                    isCompact,
                  "px-7.5 font-semibold":
                    !isCompact
                }
              )}
            >
              {item.name}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
