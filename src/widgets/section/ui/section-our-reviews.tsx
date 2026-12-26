"use client";

import Image from "next/image";
import { originalReviews as reviews } from "@/widgets/reviews/config/original-reviews";
import { useEffect, useRef, useState } from "react";
import { tp } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

export function SectionOurReview({
  image,
  name,
  position,
  company,
  text
}: {
  image: string;
  name: string;
  position: string;
  company: string;
  text: string;
}) {
  return (
    <div className="grid h-full min-w-0 gap-3 rounded-[20px] bg-[var(--light)] p-5 text-[var(--primary-grey)]">
      <Image
        src={image}
        width={0}
        height={0}
        className="h-[26px] w-auto flex-shrink-0 select-none"
        alt="Photo"
        unoptimized
      />
      <div className="flex min-w-0 items-start gap-3">
        <div className="grid min-w-0">
          <strong className="break-words text-lg font-semibold">
            {name}
          </strong>
          <div className="flex flex-wrap font-light leading-4">
            <p className="mr-1 break-words">
              {position}
            </p>
            /
            <p className="ml-1 break-words text-[var(--primary-blue)]">
              {company}
            </p>
          </div>
        </div>
      </div>
      <p className="whitespace-pre-line break-words text-sm font-light">
        {text}
      </p>
    </div>
  );
}

export function SectionOurReviews() {
  const viewportRef =
    useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({
    visibleCount: 1,
    cardWidth: 0
  });
  const [currentIndex, setCurrentIndex] =
    useState(0);
  const [
    isTransitioning,
    setIsTransitioning
  ] = useState(false);
  const [isPaused, setIsPaused] =
    useState(false);

  const gap = 16;
  const autoplayDelayMs = 4200;
  const transitionDurationMs = 2600;
  const cloneCount = Math.min(
    layout.visibleCount,
    reviews.length
  );
  const isCarouselEnabled =
    reviews.length > layout.visibleCount;
  const reviewItems = isCarouselEnabled
    ? [
        ...reviews.slice(-cloneCount),
        ...reviews,
        ...reviews.slice(0, cloneCount)
      ]
    : reviews;
  const stepWidth =
    layout.cardWidth + gap;

  useEffect(() => {
    if (!viewportRef.current) return;

    const syncLayout = () => {
      if (!viewportRef.current) return;

      const width =
        viewportRef.current.clientWidth;
      let visibleCount = 1;

      if (width >= 1160) {
        visibleCount = 5;
      } else if (width >= 992) {
        visibleCount = 3;
      } else if (width >= 768) {
        visibleCount = 2;
      }

      const cardWidth =
        (width -
          gap *
            (visibleCount - 1)) /
        visibleCount;

      setLayout({
        visibleCount,
        cardWidth
      });
    };

    syncLayout();

    const observer =
      new ResizeObserver(syncLayout);
    observer.observe(
      viewportRef.current
    );

    return () =>
      observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isCarouselEnabled) {
      setCurrentIndex(0);
      setIsTransitioning(false);
      return;
    }

    setCurrentIndex(cloneCount);
    setIsTransitioning(false);
  }, [cloneCount, isCarouselEnabled]);

  useEffect(() => {
    if (
      !isCarouselEnabled ||
      isTransitioning ||
      isPaused
    ) {
      return;
    }

    const timerId = window.setTimeout(
      () => {
        setIsTransitioning(true);
        setCurrentIndex(
          (prevIndex) =>
            prevIndex + 1
        );
      },
      autoplayDelayMs
    );

    return () =>
      window.clearTimeout(timerId);
  }, [
    currentIndex,
    isCarouselEnabled,
    isPaused,
    isTransitioning
  ]);

  const shiftTrack = (
    direction: "prev" | "next"
  ) => {
    if (
      !isCarouselEnabled ||
      isTransitioning
    ) {
      return;
    }

    setIsTransitioning(true);
    setCurrentIndex((prevIndex) =>
      prevIndex +
      (direction === "next"
        ? 1
        : -1)
    );
  };

  const handleTransitionEnd = () => {
    if (!isCarouselEnabled) {
      return;
    }

    setIsTransitioning(false);
    setCurrentIndex((prevIndex) => {
      if (
        prevIndex >=
        reviews.length + cloneCount
      ) {
        return (
          prevIndex - reviews.length
        );
      }

      if (prevIndex < cloneCount) {
        return (
          prevIndex + reviews.length
        );
      }

      return prevIndex;
    });
  };

  return (
    <section className="my-12">
      <div className="mx-auto w-full max-w-[1500px] px-2">
        <div className="py-6 heading">
          <h3 className="font-title">
            {tp.execute("Отзывы")}
          </h3>
          <h3 className="font-subtitle">
            {tp.execute(
              "Что клиенты думают о нас?"
            )}
          </h3>
        </div>
        <div className="relative w-full min-w-0">
          <div
            ref={viewportRef}
            className="w-full min-w-0 overflow-hidden"
            onMouseEnter={() =>
              setIsPaused(true)
            }
            onMouseLeave={() =>
              setIsPaused(false)
            }
          >
            <div
              className="flex flex-nowrap gap-4 will-change-transform"
              onTransitionEnd={
                handleTransitionEnd
              }
              style={{
                transform: `translate3d(-${
                  stepWidth * currentIndex
                }px, 0, 0)`,
                transition:
                  isTransitioning
                    ? `transform ${transitionDurationMs}ms linear`
                    : "none"
              }}
            >
              {reviewItems.map(
                (
                  review,
                  index
                ) => (
                  <div
                    key={`${review.name}-${index}`}
                    className="h-full shrink-0"
                    aria-hidden={
                      isCarouselEnabled &&
                      (index < cloneCount ||
                        index >=
                          reviews.length +
                            cloneCount)
                    }
                    style={{
                      width:
                        layout.cardWidth > 0
                          ? `${layout.cardWidth}px`
                          : undefined
                    }}
                  >
                    <SectionOurReview
                      image={review.image}
                      name={review.name}
                      position={
                        review.position
                      }
                      company={review.company}
                      text={review.text}
                    />
                  </div>
                )
              )}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent"></div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent"></div>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Button
              variant="outline-grey"
              className="min-h-10 px-4"
              onClick={() =>
                shiftTrack("prev")
              }
            >
              ←
            </Button>
            <Button
              variant="outline-grey"
              className="min-h-10 px-4"
              onClick={() =>
                shiftTrack("next")
              }
            >
              →
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
