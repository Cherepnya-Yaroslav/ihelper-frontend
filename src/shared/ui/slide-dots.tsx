import styles from "./slide-dots.module.css";

export function SlideDots({
  index,
  total,
  label,
  onMove
}: {
  index: number;
  total: number;
  label: string;
  onMove: (delta: number) => void;
}) {
  if (total < 2) return null;
  const first = Math.max(0, Math.min(index - 1, total - 3));
  return (
    <div className={styles.dots} role="group" aria-label="Перелистывание">
      {Array.from({ length: Math.min(total, 3) }, (_, offset) => {
        const target = first + offset;
        return (
          <button
            type="button"
            key={offset}
            aria-label={`${label} ${target + 1} из ${total}`}
            aria-current={index === target ? "true" : undefined}
            onClick={() => onMove(target - index)}
          />
        );
      })}
    </div>
  );
}
