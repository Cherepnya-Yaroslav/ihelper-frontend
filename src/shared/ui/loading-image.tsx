"use client";

import Image, { type ImageProps } from "next/image";
import { type ComponentPropsWithoutRef, useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { ShimmerSkeleton } from "./shimmer-skeleton";
import styles from "./shimmer-skeleton.module.css";

/** Keep the original image box, including Next's lazy loading and priority. */
export function LoadingImage({ src, alt, onLoad, ...props }: ImageProps) {
  const [settled, setSettled] = useState<{ src: ImageProps["src"]; failed: boolean }>();
  const state = settled?.src === src ? settled : undefined;

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      data-loading-image={state ? (state.failed ? "failed" : undefined) : "pending"}
      onLoad={(event) => {
        // Next also checks complete images during hydration, including failed downloads.
        const failed = !event.currentTarget.naturalWidth;
        setSettled({ src, failed });
        if (!failed) onLoad?.(event);
      }}
      onErrorCapture={() => setSettled({ src, failed: true })}
    />
  );
}

// A single shared load per local sprite, even when the feed has many identical tiles.
const sheets = new Map<string, Promise<boolean>>();

function loadSheet(src: string) {
  const cached = sheets.get(src);
  if (cached) return cached;
  const request = new Promise<boolean>((resolve) => {
    const image = new window.Image();
    image.onload = () => resolve(true);
    image.onerror = () => {
      sheets.delete(src);
      resolve(false);
    };
    image.src = src;
  });
  sheets.set(src, request);
  return request;
}

type Sheet = "commerce.webp" | "objects.png" | "review-products.webp" | "covers.png";

export function SpriteArt({
  sheet, style, ...props
}: ComponentPropsWithoutRef<"div"> & { sheet: Sheet }) {
  const src = `/img/showcase/${sheet}`;
  const [loaded, setLoaded] = useState<{ src: string; ok: boolean }>();
  useEffect(() => {
    let active = true;
    void loadSheet(src).then((ok) => {
      if (active) setLoaded({ src, ok });
    });
    return () => { active = false; };
  }, [src]);
  const ready = loaded?.src === src ? loaded.ok : undefined;
  return (
    <div
      {...props}
      aria-hidden="true"
      style={{ ...style, position: "relative", backgroundImage: ready ? `url("${src}")` : undefined }}
    >
      {ready === undefined && (
        <ShimmerSkeleton fill className={sheet === "covers.png" ? undefined : styles.tile} />
      )}
      {ready === false && <ImageOff className={styles.missing} />}
    </div>
  );
}
