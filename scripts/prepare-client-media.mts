/**
 * Fits the client's product photos into the site's 4:5 product frame (local only — no Shopify calls).
 *
 *   npx tsx scripts/prepare-client-media.mts
 *
 * Reads SOURCE_DIR, writes OUT_DIR (git-ignored). Nothing is upscaled; quality 90 mozjpeg.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { CLIENT_PRODUCTS, COMBO_MEDIA, OUT_DIR, SOURCE_DIR, type Fit } from "./client-catalog.mts";

const RATIO = 4 / 5;

async function fit(src: string, out: string, mode: Fit) {
  const input = path.resolve(SOURCE_DIR, src);
  const { width = 0, height = 0 } = await sharp(input).metadata();
  const jpeg = { quality: 90, mozjpeg: true } as const;

  if (mode === "crop") {
    // Largest 4:5 window, centred.
    const w = Math.min(width, Math.round(height * RATIO));
    const h = Math.round(w / RATIO);
    await sharp(input)
      .extract({ left: Math.round((width - w) / 2), top: Math.round((height - h) / 2), width: w, height: h })
      .jpeg(jpeg)
      .toFile(out);
    return `${width}x${height} → crop ${w}x${h}`;
  }

  // Pad: keep the full image, grow the canvas to 4:5 (taller if square/landscape, wider if too tall).
  const W = Math.max(width, Math.round(height * RATIO));
  const H = Math.round(W / RATIO);
  const left = Math.round((W - width) / 2);
  const top = Math.round((H - height) / 2);

  const white = { r: 253, g: 253, b: 253 };
  // pad-edge: each new band takes the average colour of the image edge it touches, so it reads
  // as a continuation of the backdrop (no blurred copies of headline text).
  const edge = async (region: { left: number; top: number; width: number; height: number }) => {
    const { channels } = await sharp(input).extract(region).stats();
    return { r: Math.round(channels[0].mean), g: Math.round(channels[1].mean), b: Math.round(channels[2].mean) };
  };
  const band = 6;
  const [first, last] =
    mode === "pad-white"
      ? [white, white]
      : H > height
        ? [await edge({ left: 0, top: 0, width, height: band }), await edge({ left: 0, top: height - band, width, height: band })]
        : [await edge({ left: 0, top: 0, width: band, height }), await edge({ left: width - band, top: 0, width: band, height })];

  const canvas = sharp({ create: { width: W, height: H, channels: 3, background: last } });
  const firstBand =
    H > height
      ? { input: { create: { width: W, height: top, channels: 3 as const, background: first } }, left: 0, top: 0 }
      : { input: { create: { width: left, height: H, channels: 3 as const, background: first } }, left: 0, top: 0 };
  await canvas
    .composite([...(top > 0 || left > 0 ? [firstBand] : []), { input, left, top }])
    .jpeg(jpeg)
    .toFile(out);
  return `${width}x${height} → ${mode} ${W}x${H}`;
}

await mkdir(OUT_DIR, { recursive: true });
for (const p of CLIENT_PRODUCTS) {
  for (const m of p.media) console.log(`${p.handle.padEnd(34)} ${m.out.padEnd(22)} ${await fit(m.src, path.join(OUT_DIR, m.out), m.fit)}`);
}
for (const c of COMBO_MEDIA) {
  await sharp(path.resolve(SOURCE_DIR, c.src)).jpeg({ quality: 90, mozjpeg: true }).toFile(path.join(OUT_DIR, c.out));
  console.log(`${"(combo)".padEnd(34)} ${c.out.padEnd(22)} copied`);
}
console.log(`\nWrote ${OUT_DIR}/`);
