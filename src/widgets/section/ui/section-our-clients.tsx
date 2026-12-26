"use client";

import Image, {
  ImageProps
} from "next/image";
import Marquee from "react-fast-marquee";

export function SectionOurClientsImage(
  props: Omit<
    ImageProps,
    "width" | "height"
  >
) {
  return (
    <Image
      {...props}
      width={0}
      height={0}
      className="w-auto h-4 sm:h-5 mr-4 sm:mr-8 select-none"
      alt={props.alt}
      unoptimized
    />
  );
}

export function SectionOurClients() {
  return (
    <section className="bg-[var(--light)]">
      <div className="blog-container">
        <div className="py-4 flex flex-col md:flex-row items-center gap-2 ms:gap-4 md:gap-8 overflow-hidden">
          <p className="px-3 ms:p-0 text-sm ms:text-md sm:text-lg text-[var(--text-secondary)] font-ruberoid font-medium text-center sm:text-left flex-shrink-0">
            Наши клиенты сделали
            правильный выбор
          </p>
          <div className="relative w-full overflow-hidden">
            <div className="absolute z-2 inset-y-0 left-0 w-12 bg-gradient-to-r from-[#F0F1FA] to-[#F0F1FA]/0" />
            <Marquee>
              <SectionOurClientsImage
                src="/img/our-clients/1.png"
                alt="Client Image 1"
              />
              <SectionOurClientsImage
                src="/img/our-clients/2.png"
                alt="Client Image 2"
              />
              <SectionOurClientsImage
                src="/img/our-clients/3.png"
                alt="Client Image 3"
              />
              <SectionOurClientsImage
                src="/img/our-clients/4.png"
                alt="Client Image 4"
              />
              <SectionOurClientsImage
                src="/img/our-clients/5.png"
                alt="Client Image 5"
              />
              <SectionOurClientsImage
                src="/img/our-clients/6.png"
                alt="Client Image 6"
              />
              <SectionOurClientsImage
                src="/img/our-clients/7.png"
                alt="Client Image 7"
              />
              <SectionOurClientsImage
                src="/img/our-clients/8.png"
                alt="Client Image 8"
              />
              <SectionOurClientsImage
                src="/img/our-clients/9.png"
                alt="Client Image 9"
              />
              <SectionOurClientsImage
                src="/img/our-clients/10.png"
                alt="Client Image 10"
              />
              <SectionOurClientsImage
                src="/img/our-clients/11.png"
                alt="Client Image 11"
              />
              <SectionOurClientsImage
                src="/img/our-clients/12.png"
                alt="Client Image 12"
              />
              <SectionOurClientsImage
                src="/img/our-clients/13.png"
                alt="Client Image 13"
              />
              <SectionOurClientsImage
                src="/img/our-clients/14.png"
                alt="Client Image 14"
              />
              <SectionOurClientsImage
                src="/img/our-clients/15.png"
                alt="Client Image 15"
              />
              <SectionOurClientsImage
                src="/img/our-clients/16.png"
                alt="Client Image 16"
              />
            </Marquee>
            <div className="absolute z-2 inset-y-0 right-0 w-12 bg-gradient-to-r from-[#F0F1FA]/0 to-[#F0F1FA]" />
          </div>
        </div>
      </div>
    </section>
  );
}
