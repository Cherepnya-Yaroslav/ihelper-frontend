"use client";

import { memo, useEffect, useRef } from "react";

/** WordPress can also supply inline images, independently of the cover. */
export const ArticleContent = memo(function ArticleContent({ html }: { html: string }) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const images = Array.from(body.current?.querySelectorAll("img") ?? []);
    function settle(this: HTMLImageElement) {
      if (this.naturalWidth) delete this.dataset.loadingImage;
      else this.dataset.loadingImage = "failed";
    }
    for (const image of images) {
      if (image.complete) {
        settle.call(image);
        continue;
      }
      image.dataset.loadingImage = "pending";
      image.addEventListener("load", settle);
      image.addEventListener("error", settle);
    }
    return () => {
      for (const image of images) {
        image.removeEventListener("load", settle);
        image.removeEventListener("error", settle);
      }
    };
  }, [html]);

  return <div ref={body} className="prose article-content" dangerouslySetInnerHTML={{ __html: html }} />;
});
