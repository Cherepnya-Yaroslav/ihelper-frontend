"use client";

import { useState } from "react";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  RadioGroup,
  RadioGroupItem
} from "@/shared/ui/radio-group";
import { Button } from "@/shared/ui/button";
import TelegramIcon from "@/shared/icons/telegram-custom.svg";
import { tp } from "@/shared/lib/utils";
import {
  Controller,
  FieldErrors,
  useForm
} from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import UiLink from "@/shared/ui/ui-link";
import {
  isValidRussianPhone,
  normalizeRussianPhone,
  PHONE_FORMAT_ERROR,
  sanitizeRussianPhoneInput
} from "@/shared/lib/phone";

const formSchema = z.object({
  name: z
    .string()
    .min(1, "Укажите имя"),
  phone: z
    .string()
    .min(1, "Укажите номер телефона")
    .transform((value) =>
      normalizeRussianPhone(
        sanitizeRussianPhoneInput(value)
      )
    )
    .refine(isValidRussianPhone, {
      message: PHONE_FORMAT_ERROR
    }),
  shopType: z.enum(["new", "existing"]),
  privacy: z
    .boolean()
    .refine((val) => val === true, {
      message:
        "Необходимо согласие с политикой"
    })
});

type FormValues = z.infer<
  typeof formSchema
>;

export function SectionGetContact() {
  const [status, setStatus] = useState<{
    type: "idle" | "success" | "error";
    message?: string;
  }>({ type: "idle" });
  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      phone: "",
      shopType: "new",
      privacy: false
    }
  });

  const onSubmit = async (
    values: FormValues
  ) => {
    setStatus({ type: "idle" });
    setIsSubmitting(true);
    try {
      const response = await fetch(
        "/api/contact/lead",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json"
          },
          body: JSON.stringify({
            name: values.name,
            phone: values.phone,
            shopType: values.shopType,
            consent: values.privacy
              ? "accepted"
              : "rejected"
          })
        }
      );

      let result: {
        ok?: boolean;
        error?: string;
        telegram?: { reason?: string };
      } | null = null;

      try {
        result = await response.json();
      } catch {
        result = null;
      }

      if (!response.ok || !result?.ok) {
        const message =
          result?.error ||
          result?.telegram?.reason ||
          "Не удалось отправить заявку. Попробуйте позже.";
        setStatus({
          type: "error",
          message
        });
        return;
      }

      setStatus({
        type: "success",
        message:
          "Спасибо! Заявка отправлена. Мы свяжемся в течение рабочего дня."
      });
      reset({
        name: "",
        phone: "",
        shopType: "new",
        privacy: false
      });
    } catch {
      setStatus({
        type: "error",
        message:
          "Произошла ошибка при отправке. Проверьте соединение и попробуйте еще раз."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onInvalid = (
    errors: FieldErrors<FormValues>
  ) => {
    const message =
      errors.phone?.message ||
      errors.name?.message ||
      errors.privacy?.message ||
      "Проверьте корректность данных";

    setStatus({
      type: "error",
      message: String(message)
    });
  };

  return (
    <section
      id="contact-form"
      className="my-12 pb-4 xl:bg-[url('/img/footer-fox.png')] bg-no-repeat bg-size-[180px] xl:bg-size-[320px] bg-position-[calc(100%-10px)_calc(100%-4px)] sm:bg-position-[calc(50%+300px)_calc(50%+150px)] xl:bg-position-[calc(50%+560px)_calc(50%+30px)]"
    >
      <div className="blog-container">
        <div className="py-5 heading">
          <h3 className="font-title">
            {tp.execute(
              "Еще сомневаетесь?"
            )}
          </h3>
          <h3 className="font-subtitle">
            {tp.execute(
              "Оставьте заявку или напишите сами — сделайте шаг в правильную сторону"
            )}
          </h3>
        </div>
        <div className="relative mt-1 flex flex-col xl:flex-row items-start gap-8 2xl:gap-16">
          <form
            onSubmit={handleSubmit(
              onSubmit,
              onInvalid
            )}
            className="mx-auto xl:mx-0 max-w-171 w-full p-4 sm:p-5 bg-[var(--light)] rounded-[20px]"
          >
            <div className="flex flex-col sm:flex-row items-center gap-3.5">
              <Input
                type="text"
                placeholder="*Имя"
                className="sm:max-w-53 w-full"
                {...register("name")}
              />
              <Input
                type="tel"
                placeholder="*Номер телефона"
                className="w-full"
                {...register("phone", {
                  onChange: (event) => {
                    event.target.value =
                      sanitizeRussianPhoneInput(
                        event.target.value
                      );
                  },
                  setValueAs: (value) =>
                    normalizeRussianPhone(
                      sanitizeRussianPhoneInput(
                        String(value ?? "")
                      )
                    ),
                  onBlur: (event) => {
                    const normalizedPhone =
                      normalizeRussianPhone(
                        sanitizeRussianPhoneInput(
                          event.target.value
                        )
                      );
                    setValue(
                      "phone",
                      normalizedPhone,
                      {
                        shouldDirty: true,
                        shouldValidate: true
                      }
                    );
                  }
                })}
              />
            </div>
            <div className="mt-5 sm:mt-3 grid gap-3 sm:gap-0">
              <Controller
                control={control}
                name="shopType"
                render={({ field }) => (
                  <RadioGroup
                    className="flex items-center gap-6"
                    value={field.value}
                    onValueChange={
                      field.onChange
                    }
                  >
                    <RadioGroupItem
                      id="r1"
                      value="new"
                      label="Новый магазин"
                    />
                    <RadioGroupItem
                      id="r2"
                      value="existing"
                      label="Действующий магазин"
                    />
                  </RadioGroup>
                )}
              />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-0">
                <Controller
                  control={control}
                  name="privacy"
                  render={({
                    field
                  }) => (
                    <Checkbox
                      id="toggle-2"
                      checked={
                        field.value
                      }
                      onCheckedChange={(
                        v
                      ) =>
                        field.onChange(
                          !!v
                        )
                      }
                      label={
                        <span>
                          Я даю СОГЛАСИЕ на
                          обработку моих
                          персональных данных
                          в соответствии с{" "}
                          <UiLink
                            href="https://ihelper-seller.com/documents/privacy"
                            isExternal
                            className="text-[var(--primary-blue)] underline"
                          >
                            ПОЛИТИКОЙ
                            КОНФИДЕНЦИАЛЬНОСТИ
                          </UiLink>
                          .
                        </span>
                      }
                    />
                  )}
                />
                <div className="flex flex-col gap-2 w-full sm:w-auto">
                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full sm:w-auto"
                    disabled={isSubmitting}
                    aria-disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? "Отправляем..."
                      : "Бесплатный аудит"}
                  </Button>
                  {status.type !== "idle" && (
                    <p
                      className={`text-sm ${status.type ===
                          "success"
                          ? "text-[var(--primary-blue)]"
                          : "text-red-500"
                        }`}
                      role="status"
                      aria-live="polite"
                    >
                      {status.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </form>
          <div className="mx-auto xl:mx-0 max-w-171 w-full xl:w-auto xl:max-w-none inline-grid gap-2">
            <Button
              className="xl:w-fit flex items-center gap-2 text-white font-light bg-[var(--primary-blue)] hover:bg-[#3648F3] rounded-[10px]"
              onClick={() => {
                if (
                  typeof window !==
                  "undefined"
                ) {
                  window.open(
                    "https://t.me/iHelper_Market_Bot",
                    "_blank"
                  );
                }
              }}
              aria-label="Открыть в Telegram"
            >
              <TelegramIcon className="h-6" />
              <span>
                Написать нам
              </span>
            </Button>
            {/*<Button
              className="xl:w-fit flex items-center gap-2 text-[var(--text-green)] font-light bg-[var(--primary-green)] hover:bg-[var(--primary-green)]/70 rounded-[10px]"
              onClick={() => {
                if (
                  typeof window !==
                  "undefined"
                ) {
                  window.open(
                    "https://wa.me/79200014157",
                    "_blank"
                  );
                }
              }}
              aria-label="Открыть в Whatsapp"
            >
              <WhatsappIcon className="h-6" />
              <span className="">
                Написать в What’s App
              </span>
            </Button>*/}
          </div>
        </div>
      </div>
    </section>
  );
}
