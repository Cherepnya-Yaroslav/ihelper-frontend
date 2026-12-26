"use client";

import { withTypography } from "@/shared/lib/typography";
import { useEffect, useState } from "react";
import { getConsent, setConsent } from "../../../shared/lib/utils";
import UiLink from "@/shared/ui/ui-link";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(getConsent() == null);
  }, []);

  const accept = () => {
    setConsent("accepted");
    setVisible(false);
  };

  if (!visible) {
    return null;
  }

  return withTypography(
    <div className="cookie-notice">
      <div>
        <span>
          Мы используем cookie для улучшения сайта.{" "}
          <UiLink href="/documents/cookies">Подробнее</UiLink>
        </span>
        <button onClick={accept} type="button">
          Принять
        </button>
      </div>
    </div>
  );
}
