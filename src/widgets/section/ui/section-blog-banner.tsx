"use client";

import { Button } from "@/shared/ui/button";
import { useLeadRequest } from "@/shared/ui/lead-request-provider";

export function SectionBlogBanner() {
  const { openLead } = useLeadRequest();
  return (
    <section className="relative overflow-hidden rounded-[24px] border border-white/10 bg-[radial-gradient(circle_at_100%_0%,rgba(43,111,255,0.42),transparent_42%),linear-gradient(145deg,#151a2c,#0c111f)] px-5 py-6 shadow-[0_24px_70px_rgba(0,0,0,0.28)]">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#2b6fff]/35 blur-3xl" />
      <div className="relative">
        <p className="font-ruberoid text-2xl font-extrabold leading-tight text-white">
          Айхелпер
        </p>
        <p className="mt-2 font-light leading-6 text-white/62">
          Ваш проводник в онлайн-торговле
        </p>
        <p className="mb-6 mt-8 text-sm font-[350] leading-6 text-white/68">
          Поможем развивать бизнес, увеличивать обороты онлайн-торговли
          и снижать расходы внутри маркетплейсов.
        </p>
        <Button
          onClick={() => openLead()}
          variant="primary"
          className="w-full rounded-full bg-[#2b6fff] hover:bg-[#4f8aff]"
        >
          Подробнее
        </Button>
      </div>
    </section>
  );
}
