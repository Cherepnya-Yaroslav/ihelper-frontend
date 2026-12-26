#!/usr/bin/env node

import { mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_SOURCE_URL = "https://dreamjob.ru/employers/1520102";
const sourceUrl = process.env.DREAMJOB_RATING_URL || DEFAULT_SOURCE_URL;
const outputPath = path.resolve(
  process.cwd(),
  process.env.EMPLOYER_RATING_OUTPUT || "public/data/employer-rating.json"
);

function normalizeRating(value) {
  const normalized = String(value).trim().replace(",", ".");

  if (!/^[0-5](?:\.\d+)?$/.test(normalized)) {
    return null;
  }

  const rating = Number(normalized);

  if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
    return null;
  }

  return rating.toFixed(1);
}

function extractRating(html) {
  const patterns = [
    /class=["'][^"']*company__indicator-number[^"']*["'][^>]*>\s*([0-5](?:[,.]\d+)?)/i,
    /"ratingValue"\s*:\s*"?([0-5](?:[,.]\d+)?)"?/i,
    /itemprop=["']ratingValue["'][^>]*content=["']([0-5](?:[,.]\d+)?)["']/i
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    const rating = match ? normalizeRating(match[1]) : null;

    if (rating) {
      return rating;
    }
  }

  return null;
}

function extractReviewCount(html) {
  const match = html.match(/(\d+)\s+(?:отзыв|отзыва|отзывов)/i);

  return match ? Number(match[1]) : null;
}

const response = await fetch(sourceUrl, {
  headers: {
    Accept: "text/html,application/xhtml+xml",
    "User-Agent": "ihelper-rating-updater/1.0 (+https://ihelper-seller.com)"
  }
});

if (!response.ok) {
  throw new Error(
    `DreamJob request failed: ${response.status} ${response.statusText}`
  );
}

const html = await response.text();
const rating = extractRating(html);

if (!rating) {
  throw new Error("Could not find DreamJob rating in page HTML");
}

const payload = {
  rating,
  source: "dreamjob",
  sourceUrl,
  reviewCount: extractReviewCount(html),
  updatedAt: new Date().toISOString()
};
const tempPath = `${outputPath}.tmp`;

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(tempPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
await rename(tempPath, outputPath);

console.log(`Updated employer rating: ${rating} -> ${outputPath}`);
