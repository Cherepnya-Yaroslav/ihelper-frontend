"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const SNIPPET = process.env.NEXT_PUBLIC_WP_IA_SNIPPET ?? "";

export default function IA() {
    const pathname = usePathname();
    const search = useSearchParams();

    useEffect(() => {
        if (!SNIPPET) return;

        const id = "ia-inline-snippet";
        const prev = document.getElementById(id);
        if (prev) prev.remove();

        const script = document.createElement("script");
        script.id = id;
        script.defer = true;
        script.type = "text/javascript";
        script.innerHTML = SNIPPET;
        document.head.appendChild(script);

        return () => {
            const el = document.getElementById(id);
            if (el) el.remove();
        };
    }, []);

    useEffect(() => {
    }, [pathname, search]);

    return null;
}