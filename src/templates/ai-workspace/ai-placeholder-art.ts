/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * Pictures for the image generation template to show when the host gives it
 * none: abstract posters drawn as SVG, the same for a given seed every time.
 */

export interface AiGeneration {
  id: string;
  prompt: string;
  /** The picture; left out while it is still being made. */
  src?: string;
  alt?: string;
  /** The picture's box, a width / height pair. Default "4 / 3". */
  ratio?: string;
  /** Already written out: "2分钟前". */
  when?: string;
  /** How far along a picture still being made is, 0–1, from the model. Given, it replaces the frame's timed animation. */
  progress?: number;
  /** What the model is doing right now ("正在细化光影"), shown with `progress`. */
  stage?: string;
}

const PALETTES: [string, string, string][] = [
  ['#1f6f6b', '#9fe3d8', '#f6e7c1'],
  ['#f2b3c9', '#f7e6f0', '#7a2e4f'],
  ['#f4c95d', '#f8f1e3', '#1f3a5f'],
  ['#b9a7f5', '#efe9ff', '#3b2a7a'],
  ['#ff8a5c', '#ffe1cf', '#4a1f3d'],
  ['#8ecae6', '#e8f4f8', '#023047'],
  ['#a7d95d', '#f1faee', '#244d2a'],
  ['#d4a373', '#f3e9dc', '#4a2c1b'],
];

/** A number between 0 and 1 from a seed: the same seed gives the same number. */
const unit = (seed: number, salt: number) => {
  const value = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

/**
 * An abstract poster as a data URL: a gradient field, a sun, a horizon and
 * a hill or two — the colours and the shapes follow the seed.
 */
export function aiPlaceholderArt(seed: number, width = 400, height = 300): string {
  const palette = PALETTES[Math.floor(unit(seed, 1) * PALETTES.length) % PALETTES.length]!;
  const sunX = 80 + unit(seed, 2) * (width - 160);
  const sunY = 60 + unit(seed, 3) * (height * 0.35);
  const sunR = 34 + unit(seed, 4) * 46;
  const horizon = height * (0.55 + unit(seed, 5) * 0.2);
  const hillA = height * (0.5 + unit(seed, 6) * 0.35);
  const hillB = height * (0.6 + unit(seed, 7) * 0.3);
  const tilt = Math.round(unit(seed, 8) * 360);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="g" gradientTransform="rotate(${tilt} 0.5 0.5)">
      <stop offset="0" stop-color="${palette[0]}"/>
      <stop offset="0.55" stop-color="${palette[1]}"/>
      <stop offset="1" stop-color="${palette[2]}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  <circle cx="${sunX.toFixed(0)}" cy="${sunY.toFixed(0)}" r="${sunR.toFixed(0)}" fill="${palette[2]}" opacity="0.85"/>
  <rect y="${horizon.toFixed(0)}" width="${width}" height="${height}" fill="${palette[0]}" opacity="0.35"/>
  <path d="M0 ${hillA.toFixed(0)} Q ${width * 0.3} ${hillB.toFixed(0)} ${width} ${hillA.toFixed(0)} V ${height} H 0 Z" fill="${palette[0]}" opacity="0.75"/>
  <path d="M0 ${(hillB + 40).toFixed(0)} Q ${width * 0.7} ${hillA.toFixed(0)} ${width} ${(hillB + 20).toFixed(0)} V ${height} H 0 Z" fill="${palette[2]}" opacity="0.55"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
