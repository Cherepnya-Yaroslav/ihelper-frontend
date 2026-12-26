// Run from the app root when updating the local demo posts.
import { mkdir, readFile } from "node:fs/promises";
import sharp from "sharp";

const posts = JSON.parse(await readFile("src/shared/server/data/news-demo.json", "utf8"));
const output = "public/img/news-demo/thumbs";
await mkdir(output, { recursive: true });
for (const post of posts) {
  const url = post.featuredImage?.node?.sourceUrl;
  const match = url?.match(/^\/img\/news-demo\/(\d+)\.(?:jpg|png)$/);
  if (!match) continue;
  const image = sharp("public" + url);
  await image.clone().resize(384, 384, { withoutEnlargement: true })
    .webp({ quality: 78, effort: 5 }).toFile(`${output}/${match[1]}.webp`);
  await image.resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 78, effort: 5 }).toFile(`${output}/${match[1]}-wide.webp`);
}
