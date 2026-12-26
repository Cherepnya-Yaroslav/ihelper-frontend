"use client";

import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import { Button } from "@/shared/ui/button";
import UiLink from "@/shared/ui/ui-link";
import { useSubscribeNewsletterMutation } from "@/lib/api";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Controller,
  useForm
} from "react-hook-form";
import logger from "@/lib/logger";

const formSchema = z.object({
  email: z
    .string()
    .email("Введите корректный email")
    .min(1, "Поле email обязательно"),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  privacy: z
    .boolean()
    .refine((val) => val === true, {
      message:
        "Необходимо согласие с политикой конфиденциальности"
    })
});

type FormValues = z.infer<
  typeof formSchema
>;

export function SectionGetSubscribe() {
  const [
    subscribeNewsletter,
    { isLoading, isSuccess, error }
  ] = useSubscribeNewsletterMutation();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors }
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      privacy: false
    }
  });

  const onSubmit = async (
    values: FormValues
  ) => {
    try {
      const response =
        await subscribeNewsletter({
          email: values.email,
          first: values.firstName,
          last: values.lastName
        }).unwrap();

      if (response.success) {
        logger.info(
          "Вы успешно подписались!"
        );
      } else {
        logger.error(
          response.message,
          "Ошибка:"
        );
      }
    } catch (err) {
      logger.error(
        err,
        "Ошибка при подписке:"
      );
      logger.info(
        "Произошла ошибка при подписке. Попробуйте позже."
      );
    }
  };
  return (
    <section className="my-12 flex flex-col xl:flex-row items-center gap-4 xl:gap-3 justify-between">
      <div className="grid gap-3 text-center xl:text-left">
        <h3 className="max-w-109 text-[var(--primary-black)] text-[28px] leading-[38px] font-ruberoid font-extrabold">
          Получайте экспертные статьи на
          почту каждые две недели
        </h3>
        <p className="max-w-104 text-[var(--primary-grey)] text-lg font-light">
          Подпишитесь на рассылку, чтобы
          быть в курсе всех новостей
          онлайн-торговли и онлайн-бизнеса
        </p>
      </div>
      <div className="max-w-160 w-full p-4 sm:p-5 grid gap-3 bg-[var(--light)] rounded-[20px]">
        <Input
          type="email"
          placeholder="*Электронная почта"
          className="w-full"
          {...register("email")}
        />
        {errors.email && (
          <p className="text-red-500 text-sm">
            {errors.email.message}
          </p>
        )}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-0">
          <Controller
            name="privacy"
            control={control}
            render={({ field }) => (
              <Checkbox
                id="get-subscribe"
                label={
                  <span>
                    Я даю СОГЛАСИЕ на обработку моих
                    персональных данных в соответствии
                    с{" "}
                    <UiLink
                      href="https://ihelper-seller.com/documents/privacy"
                      isExternal
                      className="text-[var(--primary-blue)] underline"
                    >
                      ПОЛИТИКОЙ КОНФИДЕНЦИАЛЬНОСТИ
                    </UiLink>
                    .
                  </span>
                }
                checked={field.value}
                onCheckedChange={
                  field.onChange
                }
              />
            )}
          />
          {errors.privacy && (
            <p className="text-red-500 text-sm">
              {errors.privacy.message}
            </p>
          )}
          <Button
            variant="primary"
            className="w-full sm:w-auto"
            onClick={handleSubmit(
              onSubmit
            )}
            disabled={isLoading}
          >
            Подписаться
          </Button>
        </div>
        {error && (
          <p className="text-red-500 text-sm">
            Произошла ошибка. Попробуйте
            позже.
          </p>
        )}
        {isSuccess && (
          <p className="text-green-500 text-sm">
            Вы успешно подписались!
          </p>
        )}
      </div>
    </section>
  );
}
