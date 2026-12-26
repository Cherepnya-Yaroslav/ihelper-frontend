import { AccountShell } from "@/shared/ui/account-shell/account-shell";
import { ShimmerSkeleton } from "@/shared/ui/shimmer-skeleton";

export default function CabinetLoading() {
  return (
    <AccountShell>
      <span role="status" className="sr-only">Загружаем личный кабинет…</span>
      <section className="mx-auto grid w-full max-w-[1240px] gap-6 px-5 py-8 [--skeleton-color:#243043]" aria-busy="true">
        <ShimmerSkeleton style={{ width: "min(65%, 18rem)", height: 28 }} />
        <ShimmerSkeleton style={{ height: 154 }} />
        <div className="grid gap-5 md:grid-cols-3">
          {[1, 2, 3].map((key) => <ShimmerSkeleton key={key} style={{ height: 138 }} />)}
        </div>
      </section>
    </AccountShell>
  );
}
