import { AccountShell } from "@/shared/ui/account-shell/account-shell";
import styles from "@/shared/ui/account-shell/auth-form.module.css";
import { ShimmerSkeleton } from "@/shared/ui/shimmer-skeleton";

export default function LoginLoading() {
  return (
    <AccountShell centered>
      <span role="status" className="sr-only">Загружаем форму входа…</span>
      <section className={styles.panel} aria-busy="true">
        <div className="grid gap-5">
          <ShimmerSkeleton style={{ width: "55%", height: 30, margin: "0 auto 12px" }} />
          <ShimmerSkeleton style={{ height: 48 }} />
          <ShimmerSkeleton style={{ height: 48 }} />
          <ShimmerSkeleton style={{ height: 48 }} />
          <ShimmerSkeleton style={{ width: "45%", marginInline: "auto" }} />
        </div>
      </section>
    </AccountShell>
  );
}
