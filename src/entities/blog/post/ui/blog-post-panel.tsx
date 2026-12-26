import Image from "next/image";
import TagIcon from "@/shared/icons/tag.svg";
import UiLink from "@/shared/ui/ui-link";
import { PostMetrics } from "@/shared/types/utils";
import { TimerIcon } from "lucide-react";

export interface BlogPostPanelProps {
  uuid: string;
  title: string;
  thumbnail: string;
  date: string;
  tag: string;
  metrics: PostMetrics;
}

export function BlogPostPanel({
  uuid,
  title,
  thumbnail,
  date,
  tag,
  metrics
}: BlogPostPanelProps) {
  const formattedDate = new Date(
    date
  ).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
  function getReadingTimeText(
    minutes: number
  ): string {
    const lastDigit = minutes % 10;
    const lastTwoDigits = minutes % 100;

    if (
      lastTwoDigits >= 11 &&
      lastTwoDigits <= 19
    ) {
      return `${minutes} минут`;
    }

    if (lastDigit === 1) {
      return `${minutes} минута`;
    }

    if (
      lastDigit >= 2 &&
      lastDigit <= 4
    ) {
      return `${minutes} минуты`;
    }

    return `${minutes} минут`;
  }
  return (
    <UiLink
      href={`/blog/${uuid}`}
      className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.045] p-3 shadow-[0_24px_70px_rgba(0,0,0,0.18)] transition duration-300 hover:-translate-y-1 hover:border-[#2b6fff]/45 hover:bg-white/[0.075]"
    >
      <div className="relative h-38 w-full overflow-hidden rounded-[18px] md:h-50">
        <Image
          src={thumbnail}
          alt={title}
          className="object-cover transition duration-500 group-hover:scale-105"
          quality={100}
          fill
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 px-1 pt-4">
        <p className="font-ruberoid text-[15px] font-semibold leading-5 text-white transition ease-in-out group-hover:text-[#6ab0ff]">
          {title}
        </p>
        <ul className="mt-auto flex flex-wrap gap-x-2 gap-y-px text-sm font-light text-white/48">
          <li className="flex items-center gap-1">
            <span>
              {
                formattedDate.split(
                  "T"
                )[0]
              }
            </span>
          </li>
          <li className="flex items-center gap-1">
            <TagIcon className="w-4 flex-shrink-0 text-[#4f8aff]" />
            <span>{tag}</span>
          </li>
          <li className="flex items-center gap-1">
            <TimerIcon className="w-4 flex-shrink-0 text-[#4f8aff]" />
            <span>
              {getReadingTimeText(
                metrics.readingTimeMinutes
              )}
            </span>
          </li>
        </ul>
      </div>
    </UiLink>
  );
}
