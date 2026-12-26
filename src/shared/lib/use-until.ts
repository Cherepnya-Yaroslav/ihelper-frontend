"use client";

import { useEffect, useState } from "react";

export function useUntil(expiresAt: number, initiallyVisible: boolean) {
  const [visible, setVisible] = useState(initiallyVisible);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(timer);
      const remaining = expiresAt - Date.now();
      setVisible(remaining > 0);
      if (remaining > 0) timer = setTimeout(update, Math.min(remaining, 86_400_000));
    }
    update();
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [expiresAt]);
  return visible;
}
