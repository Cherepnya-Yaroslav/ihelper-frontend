import UiLink from "@/shared/ui/ui-link";

export function PhoneNumber() {
  return (
    <UiLink
      href="tel:+79200014157"
      isExternal
      className="text-[#242424] text-lg text-nowrap hover:text-[var(--primary-blue)] transition ease-in-out"
    >
      +7 920 001-41-57
    </UiLink>
  );
}
