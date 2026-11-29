/**
 * Ported from BoardUI 'components/application/data-table/data-table.tsx' (demo data, MIT).
 * The customers the Data Table example ships with: eight people with photos
 * pinned first, then forty generated with a seeded PRNG so the page is stable
 * across renders. Split out of the SFC to keep the component about the table.
 */
import { formatCurrency, formatDate } from '@/foundations/format';

export type StatusColor = 'lime' | 'yellow' | 'rose' | 'cyan';
export type Status = { label: string; color: StatusColor };

export const STATUSES: Status[] = [
  { label: '已发货', color: 'lime' },
  { label: '待发货', color: 'yellow' },
  { label: '配送失败', color: 'rose' },
  { label: '已确认', color: 'cyan' },
];

/** The statuses under which a purchase counts as completed. */
const COMPLETED_STATUSES: readonly string[] = ['已发货', '已确认'];

export const PRODUCTS = ['运动鞋', '双肩包', '智能手表', '耳机', '太阳镜', '钱包'];
export const REGIONS = ['北美', '欧洲', '亚洲', '大洋洲'];

export interface PriceBucket {
  id: string;
  label: string;
  test: (price: number) => boolean;
}

/** `¥1,000` — a whole-yuan price, as the price chips write it. */
const priceLabel = (value: number) => formatCurrency(value, { maximumFractionDigits: 0, minimumFractionDigits: 0 });

export const PRICE_BUCKETS: PriceBucket[] = [
  { id: 'all', label: '全部价格', test: () => true },
  { id: 'under-100', label: `${priceLabel(100)} 以下`, test: (p) => p < 100 },
  { id: '100-500', label: `${priceLabel(100)} – ${priceLabel(500)}`, test: (p) => p >= 100 && p <= 500 },
  { id: '500-1000', label: `${priceLabel(500)} – ${priceLabel(1000)}`, test: (p) => p > 500 && p <= 1000 },
  { id: 'over-1000', label: `${priceLabel(1000)} 以上`, test: (p) => p > 1000 },
];

export type Customer = {
  id: string;
  name: string;
  avatar?: string;
  initialsColor: 'neutral' | 'blue';
  purchase: 'completed' | 'waiting' | 'processing';
  status: Status;
  product: string;
  region: string;
  price: number;
  /** Display date, `2026/05/11`. */
  updated: string;
  updatedTs: number;
};

const PHOTO_PEOPLE: { name: string; avatar: string }[] = [
  { name: '陈志远', avatar: '/avatars/john-clarkson.webp' },
  { name: '林清岚', avatar: '/avatars/aspen-lubin.webp' },
  { name: '王浩然', avatar: '/avatars/michael-ekstrom.webp' },
  { name: '周子航', avatar: '/avatars/kianna-vaccaro.webp' },
  { name: '苏婉宁', avatar: '/avatars/livia-saris.webp' },
  { name: '赵铭轩', avatar: '/avatars/jaydon-aminoff.webp' },
  { name: '顾雨桐', avatar: '/avatars/maria-lubin.webp' },
  { name: '许静怡', avatar: '/avatars/ann-press.webp' },
];

const SURNAMES = ['陈', '林', '王', '苏', '顾', '赵', '周', '许', '张', '李', '刘', '杨', '黄', '吴', '郑', '孙', '胡', '朱', '高', '罗'];
const GIVEN_NAMES = ['伟明', '晓峰', '静怡', '浩然', '思琪', '子涵', '雨桐', '志强', '婉宁', '建国', '丽华', '文博', '嘉怡', '俊杰', '雅琪', '明轩', '若曦', '泽宇', '慧敏', '宇航'];

/** mulberry32 — deterministic, so the generated customers never change between loads. */
function makeRng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `¥1,234` — whole yuan, as the table's price chips read. */
export function formatPrice(n: number) {
  return formatCurrency(n, { maximumFractionDigits: 0, minimumFractionDigits: 0 });
}

export function initialsOf(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export const CUSTOMERS: Customer[] = (() => {
  const rng = makeRng(42);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)]!;
  return Array.from({ length: 48 }, (_, i) => {
    const status = pick(STATUSES);
    const purchase: Customer['purchase'] = rng() < 0.24 ? 'processing' : COMPLETED_STATUSES.includes(status.label) ? 'completed' : 'waiting';
    const price = 20 + Math.floor(rng() * 3980);
    const monthIdx = Math.floor(rng() * 12);
    const day = 1 + Math.floor(rng() * 28);
    const updatedTs = new Date(2026, monthIdx, day).getTime();
    const updated = formatDate(updatedTs, { style: 'short' });
    const base = { id: String(i), purchase, status, product: pick(PRODUCTS), region: pick(REGIONS), price, updated, updatedTs };
    if (i < PHOTO_PEOPLE.length) {
      return { ...base, name: PHOTO_PEOPLE[i]!.name, avatar: PHOTO_PEOPLE[i]!.avatar, initialsColor: 'neutral' as const };
    }
    // The given name is drawn first so the seeded stream stays as it was; a Chinese name reads surname first
    const givenName = pick(GIVEN_NAMES);
    return { ...base, name: `${pick(SURNAMES)}${givenName}`, initialsColor: rng() > 0.5 ? ('blue' as const) : ('neutral' as const) };
  });
})();

export const PER_PAGE = 8;

/** Placeholder widths per loading row, varied a little so the rows read as
 *  data on its way rather than one stamped shape. */
export const LOADING_WIDTHS = [
  { nameWidth: 'w-28', statusWidth: 'w-[108px]', priceWidth: 'w-[57px]' },
  { nameWidth: 'w-24', statusWidth: 'w-[124px]', priceWidth: 'w-12' },
  { nameWidth: 'w-32', statusWidth: 'w-[68px]', priceWidth: 'w-[57px]' },
  { nameWidth: 'w-[104px]', statusWidth: 'w-[84px]', priceWidth: 'w-11' },
  { nameWidth: 'w-20', statusWidth: 'w-[108px]', priceWidth: 'w-[52px]' },
  { nameWidth: 'w-28', statusWidth: 'w-[124px]', priceWidth: 'w-12' },
  { nameWidth: 'w-24', statusWidth: 'w-[68px]', priceWidth: 'w-[57px]' },
  { nameWidth: 'w-[116px]', statusWidth: 'w-[84px]', priceWidth: 'w-11' },
];
