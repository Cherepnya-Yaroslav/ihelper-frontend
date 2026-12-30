"use client";

import { LoaderCircle, UserRound } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, type PropsWithChildren } from "react";

type Destination = "/login" | "/cabinet" | null;
const AccountDestination = createContext<Destination>(null);

export function AccountEntryProvider({ href, children }: PropsWithChildren<{ href: Destination }>) {
  return <AccountDestination.Provider value={href}>{children}</AccountDestination.Provider>;
}

function EntryLabel({ compact }: { compact: boolean }) {
  const { pending } = useLinkStatus();
  return (
    <>
      {pending ? (
        <LoaderCircle className="motion-safe:animate-spin" aria-hidden size={21} />
      ) : compact && <UserRound aria-hidden size={21} />}
      <span role="status" className={compact ? "sr-only" : undefined}>
        {pending ? "Загрузка…" : "Верификация клиента"}
      </span>
    </>
  );
}

type EntryProps = { className: string; onClick?: () => void; compact?: boolean };

export function AccountEntry(props: EntryProps) {
  const href = useContext(AccountDestination);
  return href && <AccountLink {...props} href={href} />;
}

function AccountLink({ href, className, onClick, compact = false }: EntryProps & { href: NonNullable<Destination> }) {
  const router = useRouter();
  const prefetch = () => router.prefetch(href);
  return (
    <Link
      href={href}
      prefetch={false}
      onMouseEnter={prefetch}
      onFocus={prefetch}
      onTouchStart={prefetch}
      onClick={onClick}
      aria-label="Верификация клиента"
      title="Верификация клиента"
      className={className}
    >
      <EntryLabel compact={compact} />
    </Link>
  );
}
