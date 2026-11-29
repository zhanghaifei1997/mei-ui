/**
 * A Chinese name for a colour, for the accessible names of colour swatches.
 * Reka names a swatch in English — `vibrant blue`, `transparent` — and MeiUI
 * is Chinese-only, so the name is derived here from the colour's hue and
 * tone instead:
 *
 *   colorName('#3b82f6')   // 鲜亮蓝色
 *   colorName('#1e3a8a')   // 深蓝色
 *   colorName('#64748b')   // 柔和蓝色
 *   colorName('#6b7280')   // 灰色
 *   colorName('#00000000') // 透明
 *
 * Hex (`#rgb`, `#rrggbb`, `#rrggbbaa`) and `rgb()` / `rgba()` are read;
 * anything else is given back as it was written.
 */
const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNCTIONAL = /^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/i;
const PAIRS = /.{2}/g;

const HUE_FAMILIES: [until: number, name: string][] = [
  [15, '红色'],
  [40, '橙色'],
  [65, '黄色'],
  [150, '绿色'],
  [195, '青色'],
  [250, '蓝色'],
  [290, '紫色'],
  [335, '粉色'],
  [360, '红色'],
];

/** `[r, g, b]` in 0–255 and alpha in 0–1, or null for a colour this does not read. */
function parseColor(color: string): [number, number, number, number] | null {
  const hex = color.trim().match(HEX);
  if (hex) {
    let digits = hex[1] ?? '';
    if (digits.length <= 4) digits = [...digits].map((digit) => digit + digit).join('');
    const pairs: string[] = digits.length === 8 ? digits.match(PAIRS) ?? [] : [...(digits.match(PAIRS) ?? []), 'ff'];
    const channels = pairs.map((pair) => Number.parseInt(pair, 16));
    return [channels[0] ?? 0, channels[1] ?? 0, channels[2] ?? 0, (channels[3] ?? 255) / 255];
  }
  const functional = color.trim().match(FUNCTIONAL);
  if (functional) {
    const alphaText = functional[4];
    const alpha = alphaText ? Number.parseFloat(alphaText) / (alphaText.endsWith('%') ? 100 : 1) : 1;
    return [Number(functional[1] ?? 0), Number(functional[2] ?? 0), Number(functional[3] ?? 0), alpha];
  }
  return null;
}

/*#__NO_SIDE_EFFECTS__*/
export function colorName(color: string | undefined | null): string {
  const parsed = color ? parseColor(color) : null;
  if (!parsed) return color || '颜色';
  const [red, green, blue, alpha] = parsed;
  if (alpha <= 0) return '透明';

  // HSL from the channels: lightness picks the tone, saturation how vivid it is
  const max = Math.max(red, green, blue) / 255;
  const min = Math.min(red, green, blue) / 255;
  const lightness = (max + min) / 2;
  const delta = max - min;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  if (saturation < 0.15) {
    if (lightness > 0.93) return '白色';
    if (lightness > 0.7) return '浅灰色';
    if (lightness > 0.35) return '灰色';
    if (lightness > 0.12) return '深灰色';
    return '黑色';
  }
  const [r, g, b] = [red / 255, green / 255, blue / 255];
  const spread = max - min;
  let hue: number;
  if (max === r) hue = ((g - b) / spread) % 6;
  else if (max === g) hue = (b - r) / spread + 2;
  else hue = (r - g) / spread + 4;
  hue = (hue * 60 + 360) % 360;

  const family = HUE_FAMILIES.find(([until]) => hue < until)?.[1] ?? '红色';
  const tone = lightness < 0.4 ? '深' : lightness > 0.75 ? '浅' : saturation > 0.6 ? '鲜亮' : saturation < 0.3 ? '柔和' : '';
  return `${tone}${family}`;
}
