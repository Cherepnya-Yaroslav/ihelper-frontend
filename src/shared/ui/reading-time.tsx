import { estimateReadingTimeMinutes } from "@/utils/readingTime";

export default function ReadingTime({ html }: { html: string }) {
    const { minutes } = estimateReadingTimeMinutes(html);
    if (minutes === 0) {
        return <span>1 мин</span>;
    }
    return <span>{minutes} мин</span>;
}
