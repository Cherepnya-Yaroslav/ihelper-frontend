"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import styles from "./documents-page.module.css";

export function RegistrationNumber({ label, value }: { label: string; value: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timeout = window.setTimeout(() => setStatus("idle"), 2400);
    return () => window.clearTimeout(timeout);
  }, [status]);

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className={styles.number}>
      <span>{label} </span>
      <strong>{value}</strong>
      <button type="button" aria-label={`Скопировать ${label}`} onClick={copyNumber}>
        {status === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </button>
      <span role="status">
        {status === "copied" && "Скопировано"}
        {status === "error" && "Выделите номер и скопируйте вручную"}
      </span>
    </div>
  );
}
