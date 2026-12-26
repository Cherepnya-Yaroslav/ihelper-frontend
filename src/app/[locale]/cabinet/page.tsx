import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Clock3,
  Link2,
  Wallet
} from "lucide-react";
import { AccountShell } from "@/shared/ui/account-shell/account-shell";
import { withSiteTypography } from "@/shared/lib/typography";
import { getCurrentAccount } from "@/server/ihelper-id/session";
import {
  getReferralOverview,
  listReferralAccruals
} from "@/server/referrals/service";

export const runtime = "nodejs";

type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

function pick(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function formatMoney(amount: number, currency = "RUB") {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(amount);
}

function getSourceTitle(source: string) {
  if (source === "learn") {
    return "Обучение";
  }
  if (source === "mp") {
    return "MP";
  }

  return "Айхелпер";
}

function getStatusTitle(status: string) {
  if (status === "confirmed") {
    return "Подтверждено";
  }
  if (status === "cancelled") {
    return "Отменено";
  }

  return "Ожидает";
}

export default async function CabinetPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  const account = await getCurrentAccount();
  if (!account) {
    redirect("/login");
  }

  const params = await searchParams;
  const isWelcome = pick(params.welcome) === "1";
  const [referralOverview, accruals] = await Promise.all([
    getReferralOverview(account.id),
    listReferralAccruals(account.id, { limit: 5 })
  ]);

  const referralUrl = referralOverview.referralLink;
  const mpUrl =
    "https://mp.ihelper-seller.com/api/v1/auth/providers/ihelper-id/authorize";

  return withSiteTypography(
    <AccountShell>
      <section className="mx-auto grid w-full max-w-[1240px] gap-6 px-5 py-8">
        {isWelcome && (
          <div className="rounded-[8px] border border-[#00ff8c]/30 bg-[#00ff8c]/10 px-4 py-3 text-sm text-[#b8ffd9]">
            Аккаунт Айхелпер ID создан. Теперь можно переходить в сервисы.
          </div>
        )}

        <div className="grid gap-5 rounded-[8px] border border-white/10 bg-white/[0.06] p-5 md:grid-cols-[1fr_auto] md:p-6">
          <div className="grid gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#9ec0ff]">
              Личный кабинет
            </p>
            <div>
              <h1 className="text-3xl font-bold md:text-4xl">
                {account.name || account.email}
              </h1>
              <p className="mt-2 text-sm text-white/58">{account.email}</p>
            </div>
          </div>
          <form action="/cabinet/logout" method="post" className="self-start">
            <button className="h-10 rounded-[8px] border border-white/12 px-4 text-sm font-semibold text-white/72 transition hover:bg-white/10 hover:text-white">
              Выйти
            </button>
          </form>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="grid content-start self-start gap-4 rounded-[8px] border border-white/10 bg-white/[0.04] p-5 md:p-6">
            <div>
              <h2 className="text-xl font-bold">Сервисы</h2>
            </div>
            <div className="grid gap-3">
              <a
                href={mpUrl}
                className="grid min-h-40 content-between rounded-[8px] border border-white/10 bg-[#182030] p-4 text-white transition hover:-translate-y-0.5 hover:border-[#2563eb]"
              >
                <div>
                  <Link2 className="h-7 w-7 text-[#9ec0ff]" />
                  <h3 className="mt-3 text-lg font-bold">Айхелпер ХАБ</h3>
                  <p className="mt-2 text-sm text-[#98a2b3]">
                    Интеграции маркетплейсов, отзывы, вопросы и ИИ.
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#9ec0ff]">
                  Перейти
                </span>
              </a>
            </div>
          </section>

          <aside className="grid gap-4 rounded-[8px] border border-white/10 bg-white/[0.04] p-5 md:p-6">
            <div>
              <h2 className="text-xl font-bold">Реферальная программа</h2>
              <p className="mt-2 text-sm leading-6 text-white/58">
                Приглашайте продавцов в Айхелпер. За покупки приглашенных
                начисляется 15% на внутренний баланс.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-2 rounded-[8px] border border-white/10 bg-black/20 p-4">
                <Wallet className="h-5 w-5 text-[#9ec0ff]" />
                <span className="text-xs uppercase tracking-[0.16em] text-white/40">
                  Доступно
                </span>
                <strong className="text-xl">
                  {formatMoney(
                    referralOverview.availableBalance,
                    referralOverview.currency
                  )}
                </strong>
              </div>
              <div className="grid gap-2 rounded-[8px] border border-white/10 bg-black/20 p-4">
                <Clock3 className="h-5 w-5 text-[#ffd166]" />
                <span className="text-xs uppercase tracking-[0.16em] text-white/40">
                  В холде
                </span>
                <strong className="text-xl">
                  {formatMoney(
                    referralOverview.pendingBalance,
                    referralOverview.currency
                  )}
                </strong>
              </div>
              <div className="grid gap-2 rounded-[8px] border border-white/10 bg-black/20 p-4">
                <Link2 className="h-5 w-5 text-[#8fb3ff]" />
                <span className="text-xs uppercase tracking-[0.16em] text-white/40">
                  Приглашено
                </span>
                <strong className="text-xl">
                  {referralOverview.totals.referralsCount}
                </strong>
              </div>
            </div>
            <div className="grid gap-2 rounded-[8px] border border-white/10 bg-black/20 p-4">
              <span className="text-xs uppercase tracking-[0.16em] text-white/40">
                Ваш код
              </span>
              <strong className="text-2xl tracking-[0.12em]">
                {account.referralCode}
              </strong>
            </div>
            <div className="grid gap-2 rounded-[8px] border border-white/10 bg-black/20 p-4">
              <span className="text-xs uppercase tracking-[0.16em] text-white/40">
                Ссылка
              </span>
              <p className="break-all text-sm text-white/72">{referralUrl}</p>
            </div>
          </aside>
        </div>

        <section className="grid gap-4 rounded-[8px] border border-white/10 bg-white/[0.04] p-5 md:p-6">
          <div>
            <div>
              <h2 className="text-xl font-bold">Начисления</h2>
              <p className="mt-2 text-sm leading-6 text-white/58">
                Подтвержденный баланс можно использовать в Айхелпер ХАБ.
              </p>
            </div>
          </div>
          {accruals.length ? (
            <div className="overflow-hidden rounded-[8px] border border-white/10">
              <div className="grid grid-cols-[1fr_auto_auto] gap-3 border-b border-white/10 bg-black/20 px-4 py-3 text-xs uppercase tracking-[0.12em] text-white/40">
                <span>Источник</span>
                <span>Статус</span>
                <span className="text-right">Сумма</span>
              </div>
              {accruals.map((accrual) => (
                <div
                  key={accrual.id}
                  className="grid grid-cols-[1fr_auto_auto] gap-3 border-b border-white/8 px-4 py-3 text-sm last:border-b-0"
                >
                  <div className="grid gap-1">
                    <strong>{getSourceTitle(accrual.sourceService)}</strong>
                    <span className="text-xs text-white/42">
                      {new Date(accrual.createdAt).toLocaleDateString("ru-RU")}
                    </span>
                  </div>
                  <span className="self-center rounded-[6px] border border-white/10 px-2 py-1 text-xs text-white/68">
                    {getStatusTitle(accrual.status)}
                  </span>
                  <strong className="self-center text-right">
                    {formatMoney(accrual.amount, accrual.currency)}
                  </strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-[8px] border border-dashed border-white/14 bg-black/10 px-4 py-6 text-sm text-white/52">
              Начислений пока нет. Они появятся после покупок приглашенных
              пользователей.
            </div>
          )}
        </section>

        <Link
          href="/"
          className="w-fit text-sm font-semibold text-[#9ec0ff] hover:text-white"
        >
          Вернуться на сайт
        </Link>
      </section>
    </AccountShell>
  );
}
