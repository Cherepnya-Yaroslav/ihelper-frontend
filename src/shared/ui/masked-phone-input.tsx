"use client";
import {
  useRef,
  type InputHTMLAttributes
} from "react";

export function phoneDigits(
  value: string
) {
  let digits = value.replace(/\D/g, "");
  if (!digits) return "";
  if (digits[0] === "8")
    digits = "7" + digits.slice(1);
  else if (digits[0] !== "7")
    digits = "7" + digits;
  return digits.slice(0, 11);
}
export function formatPhone(
  value: string
) {
  const digits = phoneDigits(value);
  if (!digits) return "";
  const local = digits.slice(1);
  return (
    "+7" +
    (local
      ? " (" + local.slice(0, 3)
      : "") +
    (local.length > 3
      ? ") " + local.slice(3, 6)
      : "") +
    (local.length > 6
      ? "-" + local.slice(6, 8)
      : "") +
    (local.length > 8
      ? "-" + local.slice(8, 10)
      : "")
  );
}
/** The form receives a formatted value, the lead API receives the canonical +7 number. */
export function MaskedPhoneInput({
  value,
  onValueChange,
  ...props
}: Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "type"
> & {
  value: string;
  onValueChange: (
    value: string
  ) => void;
}) {
  const input =
    useRef<HTMLInputElement>(null);
  const display = formatPhone(value);
  function update(
    raw: string,
    digitsBefore: number
  ) {
    const digits = phoneDigits(raw);
    onValueChange(
      digits ? "+" + digits : ""
    );
    const formatted =
      formatPhone(digits);
    let position = 0,
      count = 0;
    while (
      position < formatted.length &&
      count < digitsBefore
    ) {
      if (
        /\d/.test(formatted[position])
      )
        count++;
      position++;
    }
    requestAnimationFrame(() =>
      input.current?.setSelectionRange(
        position,
        position
      )
    );
  }
  return (
    <input
      {...props}
      ref={input}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      placeholder="+7 (900) 900-90-90"
      value={display}
      onChange={(event) => {
        const {
          value: raw,
          selectionStart
        } = event.target;
        const before = raw
          .slice(
            0,
            selectionStart ?? raw.length
          )
          .replace(/\D/g, "").length;
        update(
          raw,
          before +
            (/^[^78]/.test(
              raw.replace(/\D/g, "")
            )
              ? 1
              : 0)
        );
      }}
      onKeyDown={(event) => {
        const el = event.currentTarget,
          start =
            el.selectionStart ?? 0,
          end =
            el.selectionEnd ?? start;
        if (
          start !== end ||
          ![
            "Backspace",
            "Delete"
          ].includes(event.key)
        )
          return;
        const index =
          event.key === "Backspace"
            ? start - 1
            : start;
        if (
          index < 0 ||
          index >= display.length ||
          /\d/.test(display[index])
        )
          return;
        event.preventDefault();
        const before = display
          .slice(0, start)
          .replace(/\D/g, "").length;
        const digits =
          phoneDigits(value).split("");
        const remove =
          event.key === "Backspace"
            ? before - 1
            : before;
        digits.splice(remove, 1);
        update(
          digits.join(""),
          event.key === "Backspace"
            ? Math.max(0, before - 1)
            : before
        );
      }}
    />
  );
}
