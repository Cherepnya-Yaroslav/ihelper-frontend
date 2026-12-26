import { DocumentBody } from "../document-body";
import { DocumentHeading } from "../document-heading";
import typography from "@/shared/styles/page-typography.module.css";
import { withSiteTypography } from "@/shared/lib/typography";
import {
  LayoutContent,
  LayoutContext,
  LayoutFooter,
  LayoutHeader
} from "@/widgets/layout";
import UiLink from "@/shared/ui/ui-link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title:
    "Согласие на обработку персональных данных",
  description:
    "Согласие пользователя на обработку персональных данных сервисом IHelper."
};

export const dynamic = "force-static";

export default function TermsAgreementPage() {
  return withSiteTypography(
    <LayoutContext showcase="info">
      <LayoutHeader />
      <LayoutContent>
        <section className={typography.document}>
          <div className={typography.sheet}>
            <DocumentHeading>
              Согласие Пользователя
              сайта на обработку
              персональных данных
            </DocumentHeading>

            <DocumentBody className="prose max-w-none text-[var(--primary-grey)] leading-relaxed space-y-6">
              <p>
                Настоящим я, являясь
                дееспособным лицом,
                свободно, своей волей и
                в своем интересе, на
                основании Федерального
                закона Российской
                Федерации от 27 июля
                2006 г. № 152-ФЗ «О
                персональных данных» даю
                свое согласие Обществу с
                ограниченной
                ответственностью
                «АЙХЕЛПЕР», в лице
                директора Кондратенко
                Михаила Игоревича, ОГРН
                1257700000910, ИНН
                9703201483/КПП 770301001
                (далее — «Оператор»),
                которому принадлежит
                веб-сайт
                ihelper-seller.com
                (далее — «Сайт») (ресурс
                Оператора, посредством
                которого производится
                обработка персональных
                данных) на обработку
                моих персональных
                данных.
              </p>

              <h2 className="text-2xl font-semibold text-[var(--primary-black)] mt-8 mb-4">
                Перечень персональных
                данных
              </h2>
              <p>
                Обработка
                распространяется на
                персональные данные, не
                относящиеся к
                специальной категории
                или биометрическим
                персональным данным, а
                именно:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>ФИО;</li>
                <li>
                  адрес электронной
                  почты;
                </li>
                <li>номер телефона;</li>
                <li>
                  адрес регистрации.
                </li>
              </ul>

              <h2 className="text-2xl font-semibold text-[var(--primary-black)] mt-8 mb-4">
                Цели обработки
                персональных данных
              </h2>
              <p>
                Персональные данные
                обрабатываются в целях
                информирования об
                услугах Оператора
                (получение заявки на
                услуги Оператора,
                заключение договора с
                Оператором).
              </p>

              <h2 className="text-2xl font-semibold text-[var(--primary-black)] mt-8 mb-4">
                Способы обработки
              </h2>
              <p>
                Обработка осуществляется
                посредством сбора,
                записи, систематизации,
                накопления, хранения,
                уточнения, извлечения,
                использования,
                блокирования,
                уничтожения с
                использованием средств
                автоматизации.
              </p>

              <h2 className="text-2xl font-semibold text-[var(--primary-black)] mt-8 mb-4">
                Передача третьему лицу
              </h2>
              <p>
                Я уведомлен и даю своё
                согласие Оператору на
                передачу персональных
                данных (номер телефона)
                третьему лицу: ООО
                «1С-Битрикс», 109544, г.
                Москва, б-р Энтузиастов,
                д. 2, 13 этаж — с целью
                использования программы
                СРМ Bitrix24.
              </p>

              <h2 className="text-2xl font-semibold text-[var(--primary-black)] mt-8 mb-4">
                Сроки обработки и
                хранения
              </h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  Срок обработки
                  персональных данных —
                  3 года.
                </li>
                <li>
                  Срок хранения — не
                  хранятся.
                </li>
              </ul>

              <h2 className="text-2xl font-semibold text-[var(--primary-black)] mt-8 mb-4">
                Отзыв согласия и
                уничтожение данных
              </h2>
              <p>
                Настоящее Согласие
                действует три года, если
                согласие не будет
                отозвано ранее. Я
                уведомлен, что данное
                согласие может быть
                отозвано мной полностью
                или в части путем
                направления письма по
                адресу электронной
                почты:{" "}
                <UiLink
                  href="mailto:info@ihelper-team.com"
                  isExternal
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  info@ihelper-team.com
                </UiLink>
                .
              </p>
              <p>
                В случае отзыва согласия
                либо истечения срока
                обработки Оператор
                уничтожает персональные
                данные в срок, не
                превышающий 30
                (тридцати) дней с даты
                поступления
                отзыва/окончания срока
                обработки. Уничтожение
                персональных данных
                производится путем
                стирания данных методом
                перезаписи с
                составлением акта об
                уничтожении персональных
                данных.
              </p>

              <h2 className="text-2xl font-semibold text-[var(--primary-black)] mt-8 mb-4">
                Дополнительная
                информация
              </h2>
              <p>
                Вся информация об
                условиях обработки
                персональных данных
                указана в Политике
                конфиденциальности,
                расположенной по адресу{" "}
                <UiLink
                  href="https://ihelper-seller.com/documents/privacy"
                  isExternal
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  https://ihelper-seller.com/documents/privacy
                </UiLink>
                .
              </p>

              <div className="mt-12 pt-6 border-t border-[var(--border)]">
                <p className="text-sm text-[var(--text-secondary)]">
                  Дата последнего
                  обновления: 02 октября
                  2025 г.
                </p>
              </div>
            </DocumentBody>
          </div>
        </section>
      </LayoutContent>
      <LayoutFooter />
    </LayoutContext>
  );
}
