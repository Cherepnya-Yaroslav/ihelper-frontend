import { useTranslations } from "next-intl";
import { faq } from "@/widgets/section/config/faq";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/shared/ui/accordion";
import { tp } from "@/shared/lib/utils";

export function SectionFaq() {
  const t = useTranslations(
    "section.faq"
  );

  return (
    <section className="my-12 page-container grid gap-6">
      <div className="heading">
        <h4 className="font-title">
          {tp.execute(t("title"))}
        </h4>
        <p className="font-subtitle">
          {tp.execute(t("subtitle"))}
        </p>
      </div>
      <Accordion
        type="single"
        collapsible
        className="max-w-212 w-full mx-auto"
      >
        {faq.map((item) => (
          <AccordionItem
            key={item.question}
            value={item.question}
          >
            <AccordionTrigger>
              {t(item.question)}
            </AccordionTrigger>
            <AccordionContent>
              {t(item.answer)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
