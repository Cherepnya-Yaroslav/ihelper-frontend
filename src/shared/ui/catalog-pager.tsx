import { ArrowLeft, ArrowRight } from "lucide-react";
import styles from "./catalog-pager.module.css";

type Props = {
  section: "cases" | "reviews";
  start: number;
  end: number;
  total: number;
  onTurn: (step: 1 | -1) => void;
};

export function CatalogPager({ section, start, end, total, onTurn }: Props) {
  const name = section === "cases" ? "кейсы" : "отзывы";
  const multiple = start > 0 || end < total;
  const controls = section + "-results";
  return (
    <div className={styles.pager}>
      {multiple && (
        <button type="button" aria-label={"Предыдущие " + name} aria-controls={controls} onClick={() => onTurn(-1)}>
          <ArrowLeft aria-hidden />
        </button>
      )}
      <span aria-live="polite" aria-atomic="true">
        {start + 1 === end ? end : `${start + 1}–${end}`} из {total}
      </span>
      {multiple && (
        <button type="button" aria-label={"Следующие " + name} aria-controls={controls} onClick={() => onTurn(1)}>
          <ArrowRight aria-hidden />
        </button>
      )}
    </div>
  );
}
