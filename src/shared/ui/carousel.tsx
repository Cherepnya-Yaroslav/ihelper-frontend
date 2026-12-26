"use client";

import * as React from "react";
import useEmblaCarousel, {
  type UseEmblaCarouselType
} from "embla-carousel-react";
import { useGesture } from "@use-gesture/react";

import { cn } from "@/shared/lib/utils";

type CarouselApi =
  UseEmblaCarouselType[1];
type UseCarouselParameters = Parameters<
  typeof useEmblaCarousel
>;
type CarouselOptions =
  UseCarouselParameters[0];
type CarouselPlugin =
  UseCarouselParameters[1];

type CarouselProps = {
  opts?: CarouselOptions;
  plugins?: CarouselPlugin;
  orientation?:
    | "horizontal"
    | "vertical";
  setApi?: (api: CarouselApi) => void;
};

type CarouselContextProps = {
  carouselRef: ReturnType<
    typeof useEmblaCarousel
  >[0];
  api: ReturnType<
    typeof useEmblaCarousel
  >[1];
  scrollPrev: () => void;
  scrollNext: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
} & CarouselProps;

const CarouselContext =
  React.createContext<CarouselContextProps | null>(
    null
  );

function useCarousel() {
  const context = React.useContext(
    CarouselContext
  );

  if (!context) {
    throw new Error(
      "useCarousel must be used within a <Carousel />"
    );
  }

  return context;
}

function Carousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> &
  CarouselProps) {
  const [carouselRef, api] =
    useEmblaCarousel(
      {
        ...opts,
        axis:
          orientation === "horizontal"
            ? "x"
            : "y"
      },
      plugins
    );
  const [
    canScrollPrev,
    setCanScrollPrev
  ] = React.useState(false);
  const [
    canScrollNext,
    setCanScrollNext
  ] = React.useState(false);

  const onSelect = React.useCallback(
    (api: CarouselApi) => {
      if (!api) return;
      setCanScrollPrev(
        api.canScrollPrev()
      );
      setCanScrollNext(
        api.canScrollNext()
      );
    },
    []
  );

  const scrollPrev =
    React.useCallback(() => {
      api?.scrollPrev();
    }, [api]);

  const scrollNext =
    React.useCallback(() => {
      api?.scrollNext();
    }, [api]);

  const bind = useGesture({
    onDrag: ({
      swipe: [swipeX, swipeY]
    }) => {
      if (!api) return;

      if (
        orientation === "horizontal" &&
        swipeX
      ) {
        api.scrollTo(
          api.selectedScrollSnap() +
            (swipeX > 0 ? -1 : 1)
        );
      } else if (
        orientation === "vertical" &&
        swipeY
      ) {
        api.scrollTo(
          api.selectedScrollSnap() +
            (swipeY > 0 ? -1 : 1)
        );
      }
    }
    /*onWheel: ({
      movement: [mx, my],
      event
    }) => {
      if (!api) return;

      event.preventDefault();

      setTimeout(() => {
        if (
          orientation === "horizontal"
        ) {
          if (Math.abs(mx) > 50) {
            api.scrollTo(
              api.selectedScrollSnap() +
                (mx > 0 ? -1 : 1)
            );
          }
        } else if (
          orientation === "vertical"
        ) {
          if (Math.abs(my) > 50) {
            api.scrollTo(
              api.selectedScrollSnap() +
                (my > 0 ? -1 : 1)
            );
          }
        }
      }, 200);
    }*/
  });

  const handleKeyDown =
    React.useCallback(
      (
        event: React.KeyboardEvent<HTMLDivElement>
      ) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          scrollPrev();
        } else if (
          event.key === "ArrowRight"
        ) {
          event.preventDefault();
          scrollNext();
        }
      },
      [scrollPrev, scrollNext]
    );

  React.useEffect(() => {
    if (!api || !setApi) return;
    setApi(api);
  }, [api, setApi]);

  React.useEffect(() => {
    if (!api) return;
    onSelect(api);
    api.on("reInit", onSelect);
    api.on("select", onSelect);

    return () => {
      api?.off("select", onSelect);
    };
  }, [api, onSelect]);

  return (
    <CarouselContext.Provider
      value={{
        carouselRef,
        api: api,
        opts,
        orientation:
          orientation ||
          (opts?.axis === "y"
            ? "vertical"
            : "horizontal"),
        scrollPrev,
        scrollNext,
        canScrollPrev,
        canScrollNext
      }}
    >
      <div
        onKeyDownCapture={handleKeyDown}
        className={cn(
          "relative",
          className
        )}
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        {...bind()}
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

function CarouselContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { carouselRef, orientation } =
    useCarousel();

  return (
    <div
      ref={carouselRef}
      className="overflow-hidden"
      data-slot="carousel-content"
    >
      <div
        className={cn(
          "flex",
          orientation === "horizontal"
            ? "-ml-4"
            : "-mt-4 flex-col",
          className
        )}
        {...props}
      />
    </div>
  );
}

function CarouselItem({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { orientation } = useCarousel();

  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        orientation === "horizontal"
          ? "pl-4"
          : "pt-4",
        className
      )}
      {...props}
    />
  );
}

export {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem
};
