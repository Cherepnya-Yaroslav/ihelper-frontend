import { SpriteArt } from "@/shared/ui/loading-image";
import styles from "./product-art.module.css";

const tiles = {
  bicycle: [0, 0],
  nutrition: [34.5, 0],
  sofa: [66, 0],
  drill: [100, 0],
  jewellery: [0, 50],
  purse: [34, 50],
  screen: [66.5, 50],
  chair: [100, 50],
  shoe: [0, 100],
  appliance: [34, 100],
  puzzle: [66.5, 100],
  bowl: [100, 100]
} as const;
export type Product = keyof typeof tiles;
export function ProductArt({ name }: { name: Product }) {
  const [x, y] = tiles[name];
  return (
    <SpriteArt
      sheet="objects.png"
      className={styles.art}
      data-product={name}
      style={{ backgroundPosition: x + "% " + y + "%" }}
    />
  );
}
