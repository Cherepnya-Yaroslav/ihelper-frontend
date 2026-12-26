import { tp } from "@/shared/lib/utils";
import { SectionWelcomeCases } from "./section-cases";

export function SectionOnboarding() {
  return (
    <section className="mb-12">
      <div className="blog-container w-full">
        <div className="pt-0 pb-6 heading">
          <h4 className="mx-auto font-title max-w-120 ms:max-w-none">
            {tp.execute(
              "Стать успешным селлером просто"
            )}
          </h4>
          <p className="mx-auto font-subtitle max-w-60 ms:max-w-none">
            {tp.execute(
              "Изучите успешные кейсы наших клиентов. Ваш может стать следующим"
            )}
          </p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[1500px] px-2">
        <SectionWelcomeCases />
      </div>
    </section>
  );
}
