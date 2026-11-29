/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * What an agent avatar is cut from: nine paper shapes, sixteen faces, a row of
 * paper colours — and the profile that keeps them together. Every outline is
 * drawn here from scratch on a 100 × 100 sheet centred on (50, 50).
 */

export type AgentShape = 'blob' | 'cloud' | 'star' | 'heart' | 'diamond' | 'shield' | 'flower' | 'squircle' | 'circle';

export type AgentFace =
  | 'neutral'
  | 'happy'
  | 'angry'
  | 'thinking'
  | 'amazed'
  | 'curious'
  | 'wink'
  | 'sleepy'
  | 'sad'
  | 'worried'
  | 'skeptical'
  | 'focused'
  | 'excited'
  | 'calm'
  | 'shy'
  | 'confused';

export interface AvatarShapeSpec {
  id: AgentShape;
  label: string;
  /** The outline on the 100 × 100 sheet. */
  d: string;
  /** Where the face sits on it: its centre, and its size next to the default face. */
  face: AgentFaceAnchor;
}

export interface AgentFaceAnchor {
  x: number;
  y: number;
  scale: number;
}

/* --------------------------------------------------------- sheet geometry */

type Point = readonly [number, number];

const round = (value: number) => Math.round(value * 100) / 100;
const print = (point: Point) => `${round(point[0])} ${round(point[1])}`;

/** A closed curve through the points: Catmull-Rom, written as cubic Béziers. */
function smoothClosed(points: Point[]): string {
  const count = points.length;
  const at = (index: number) => points[((index % count) + count) % count]!;
  let d = `M${print(at(0))}`;
  for (let index = 0; index < count; index += 1) {
    const before = at(index - 1);
    const from = at(index);
    const to = at(index + 1);
    const after = at(index + 2);
    const out: Point = [from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6];
    const into: Point = [to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6];
    d += `C${print(out)} ${print(into)} ${print(to)}`;
  }
  return `${d}Z`;
}

/** A curve given in polar form, r as a function of the angle. */
function polar(radius: (angle: number) => number, centre: Point, samples = 96): string {
  const points: Point[] = Array.from({ length: samples }, (_, index) => {
    const angle = (index / samples) * Math.PI * 2;
    const r = radius(angle);
    return [centre[0] + r * Math.cos(angle), centre[1] + r * Math.sin(angle)];
  });
  return smoothClosed(points);
}

/** A polygon whose every corner is rounded off by an arc. List the corners clockwise. */
function roundedPolygon(corners: Point[], radius: number): string {
  const count = corners.length;
  const parts: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const before = corners[(index - 1 + count) % count]!;
    const corner = corners[index]!;
    const after = corners[(index + 1) % count]!;
    const into = unit(before, corner);
    const out = unit(corner, after);
    const start: Point = [corner[0] - into[0] * radius, corner[1] - into[1] * radius];
    const end: Point = [corner[0] + out[0] * radius, corner[1] + out[1] * radius];
    parts.push(`${index === 0 ? 'M' : 'L'}${print(start)}`, `A${radius} ${radius} 0 0 1 ${print(end)}`);
  }
  return `${parts.join(' ')}Z`;
}

function unit(from: Point, to: Point): Point {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy) || 1;
  return [dx / length, dy / length];
}

/** `(x, y, r)` of one lobe of the cloud. */
type Lobe = readonly [number, number, number];

/**
 * The outline of a few overlapping circles: the arc of each circle from where
 * it meets the previous one to where it meets the next. List the circles
 * clockwise, each overlapping its two neighbours.
 */
function lobes(circles: Lobe[]): string {
  const count = circles.length;
  const middle: Point = [
    circles.reduce((sum, circle) => sum + circle[0], 0) / count,
    circles.reduce((sum, circle) => sum + circle[1], 0) / count,
  ];
  /** Of the two points where the circles meet, the one on the outside. */
  const meeting = (first: Lobe, second: Lobe): Point => {
    const dx = second[0] - first[0];
    const dy = second[1] - first[1];
    const distance = Math.hypot(dx, dy);
    const along = (first[2] ** 2 - second[2] ** 2 + distance ** 2) / (2 * distance);
    const across = Math.sqrt(Math.max(0, first[2] ** 2 - along ** 2));
    const chordX = first[0] + (dx * along) / distance;
    const chordY = first[1] + (dy * along) / distance;
    const left: Point = [chordX - (dy * across) / distance, chordY + (dx * across) / distance];
    const right: Point = [chordX + (dy * across) / distance, chordY - (dx * across) / distance];
    const far = (point: Point) => Math.hypot(point[0] - middle[0], point[1] - middle[1]);
    return far(left) > far(right) ? left : right;
  };
  const meetings = circles.map((_, index) => meeting(circles[index]!, circles[(index + 1) % count]!));
  let d = `M${print(meetings[count - 1]!)}`;
  for (let index = 0; index < count; index += 1) {
    const r = circles[index]![2];
    d += `A${r} ${r} 0 0 1 ${print(meetings[index]!)}`;
  }
  return `${d}Z`;
}

/* ------------------------------------------------------------- the shapes */

const CENTRED: AgentFaceAnchor = { x: 50, y: 51, scale: 1 };

export const AVATAR_SHAPES: AvatarShapeSpec[] = [
  {
    id: 'blob',
    label: '不规则形',
    d: polar((angle) => 43 * (1 + 0.085 * Math.sin(2 * angle + 0.7) + 0.05 * Math.cos(3 * angle - 1.1)), [50, 51]),
    face: { x: 50, y: 52, scale: 1 },
  },
  {
    id: 'cloud',
    label: '云朵',
    d: lobes([
      [26, 68, 17],
      [38, 40, 20],
      [61, 36, 23],
      [76, 68, 17],
      [50, 74, 16],
    ]),
    face: { x: 50, y: 55, scale: 0.98 },
  },
  {
    id: 'star',
    label: '星星',
    d: roundedPolygon(
      Array.from({ length: 10 }, (_, index) => {
        const outer = index % 2 === 0;
        const angle = ((outer ? index / 2 : (index - 1) / 2 + 0.5) * 72 - 90) * (Math.PI / 180);
        const r = outer ? 47 : 21.5;
        return [50 + r * Math.cos(angle), 51 + r * Math.sin(angle)] as const;
      }),
      4.5,
    ),
    face: { x: 50, y: 50, scale: 0.72 },
  },
  {
    id: 'heart',
    label: '爱心',
    d: 'M50 87C24 68 8 51 8 33.5C8 19.5 18.5 9.5 31.5 9.5C40 9.5 47 14.5 50 21.5C53 14.5 60 9.5 68.5 9.5C81.5 9.5 92 19.5 92 33.5C92 51 76 68 50 87Z',
    face: { x: 50, y: 42, scale: 0.76 },
  },
  {
    id: 'diamond',
    label: '菱形',
    d: roundedPolygon(
      [
        [50, 4],
        [95, 50],
        [50, 96],
        [5, 50],
      ],
      12,
    ),
    face: { x: 50, y: 50, scale: 0.84 },
  },
  {
    id: 'shield',
    label: '盾牌',
    d: 'M50 4C62 12 76 16 90 17 90 50 79 80 50 96 21 80 10 50 10 17 24 16 38 12 50 4Z',
    face: { x: 50, y: 46, scale: 0.95 },
  },
  {
    id: 'flower',
    label: '花朵',
    d: polar((angle) => 41 + 7.5 * Math.cos(6 * angle), [50, 51]),
    face: { x: 50, y: 51, scale: 0.9 },
  },
  {
    id: 'squircle',
    label: '圆角方形',
    d: smoothClosed(
      Array.from({ length: 96 }, (_, index) => {
        const angle = (index / 96) * Math.PI * 2;
        const power = 2 / 3.6;
        return [
          50 + 46 * Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** power,
          51 + 46 * Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** power,
        ] as const;
      }),
    ),
    face: CENTRED,
  },
  {
    id: 'circle',
    label: '圆形',
    d: 'M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92Z',
    face: CENTRED,
  },
];

export const DEFAULT_AGENT_SHAPE: AgentShape = 'cloud';

export function avatarShape(id: AgentShape | undefined): AvatarShapeSpec {
  return AVATAR_SHAPES.find((shape) => shape.id === id) ?? AVATAR_SHAPES.find((shape) => shape.id === DEFAULT_AGENT_SHAPE)!;
}

/* --------------------------------------------------------------- the fold */

/** How the sheets under the top one sit: the edge the paper shows. */
export type AgentFoldShape =
  /** A loose pile: both sheets drift down and to the left and turn a little the same way. */
  | 'stack'
  /** A neat stack: the sheets drop straight down and show a thin edge along the bottom. */
  | 'slender'
  /** A hand of cards: the sheets swing about the bottom of the shape. */
  | 'fan'
  /** One sheet peeking from behind the top-left corner, turned the other way. */
  | 'corner';

/** What the eyes do while nobody speaks. */
export type AgentLookAt =
  /** They stay put and only blink. */
  | 'center'
  /** They glance around on their own, each on its own clock. */
  | 'wander'
  /** They follow the pointer. */
  | 'follow';

export interface AgentAvatarConfig {
  foldShape?: AgentFoldShape;
  /** How far the sheets under the top one sit out of line, 0–30: 0 is a perfectly aligned pile, 15 about twice the default. Default 8. */
  foldDepth?: number;
  lookAt?: AgentLookAt;
}

/** The avatar's own settings. Spread it and override a field. */
export const FOLD_CONFIG: Required<AgentAvatarConfig> = { foldShape: 'stack', foldDepth: 8, lookAt: 'center' };

/** One sheet under the top one: how far it is pushed and how far it is turned, at the default depth. */
interface FoldLayer {
  x: number;
  y: number;
  /** Degrees; about `about` when not zero. */
  turn: number;
  about: [number, number];
}

const FOLD_LAYERS: Record<AgentFoldShape, FoldLayer[]> = {
  stack: [
    { x: -4.5, y: 6.5, turn: -6, about: [50, 50] },
    { x: -2, y: 3, turn: -3, about: [50, 50] },
  ],
  slender: [
    { x: 0.6, y: 5.4, turn: 0, about: [50, 50] },
    { x: 0.3, y: 2.7, turn: 0, about: [50, 50] },
  ],
  fan: [
    { x: 0, y: 0, turn: -11, about: [50, 78] },
    { x: 0, y: 0, turn: -5.5, about: [50, 78] },
  ],
  corner: [
    { x: 4.6, y: -5.2, turn: 7, about: [50, 50] },
    { x: 2.1, y: -2.4, turn: 3.2, about: [50, 50] },
  ],
};

/**
 * The SVG transform of each sheet under the top one, outermost first — empty
 * when the pile is aligned. Fields left out take `FOLD_CONFIG`'s.
 */
export function foldLayers(config: AgentAvatarConfig = FOLD_CONFIG): string[] {
  const depth = Math.max(0, Math.min(30, config.foldDepth ?? FOLD_CONFIG.foldDepth));
  if (depth === 0) return [];
  const scale = depth / FOLD_CONFIG.foldDepth;
  return FOLD_LAYERS[config.foldShape ?? FOLD_CONFIG.foldShape].map((layer) => {
    const turn = round(layer.turn * scale);
    const turnPart = turn === 0 ? '' : ` rotate(${turn} ${layer.about[0]} ${layer.about[1]})`;
    return `translate(${round(layer.x * scale)} ${round(layer.y * scale)})${turnPart}`;
  });
}

/* -------------------------------------------------------------- the faces */

export type AgentEye =
  /** A rounded capsule. `wide` and `tall` stretch it; `tall` under 1 is a narrowed eye. */
  | { kind: 'open'; tilt: number; wide: number; tall: number; dx: number; dy: number }
  /** A curved stroke: `flip` turns a happy ˆ into a relaxed ˍ. */
  | { kind: 'arc'; flip: boolean; dx: number; dy: number }
  /** A flat stroke: squeezed shut. */
  | { kind: 'line'; tilt: number; dx: number; dy: number };

/** One eyebrow: how much it slopes (positive: its inner end lower) and how far it sits from its rest. */
export interface AgentBrow {
  tilt: number;
  lift: number;
}

export type AgentMouthKind = 'smile' | 'grin' | 'flat' | 'frown' | 'oh' | 'wavy' | 'smirk';

export interface AgentFaceSpec {
  id: AgentFace;
  label: string;
  left: AgentEye;
  right: AgentEye;
  /** No eyebrows at all when omitted; one side alone is fine. */
  brows?: { left?: AgentBrow; right?: AgentBrow };
  mouth: { kind: AgentMouthKind; dx: number; dy: number };
  blush?: boolean;
  /** Two small z's drifting off the top right. */
  doze?: boolean;
}

const open = (changes: Partial<Extract<AgentEye, { kind: 'open' }>> = {}): AgentEye => ({ kind: 'open', tilt: 0, wide: 1, tall: 1, dx: 0, dy: 0, ...changes });
const arc = (flip = false, dx = 0, dy = 0): AgentEye => ({ kind: 'arc', flip, dx, dy });
const line = (tilt = 0, dx = 0, dy = 0): AgentEye => ({ kind: 'line', tilt, dx, dy });
const mouth = (kind: AgentMouthKind, dx = 0, dy = 0): AgentFaceSpec['mouth'] => ({ kind, dx, dy });

export const AGENT_FACES: AgentFaceSpec[] = [
  { id: 'neutral', label: '平静', left: open(), right: open(), mouth: mouth('flat') },
  { id: 'happy', label: '开心', left: arc(), right: arc(), mouth: mouth('grin') },
  {
    id: 'angry',
    label: '生气',
    left: open({ tilt: -12, tall: 0.9 }),
    right: open({ tilt: 12, tall: 0.9 }),
    brows: { left: { tilt: 17, lift: 1 }, right: { tilt: -17, lift: 1 } },
    mouth: mouth('frown', 0, 1),
  },
  {
    id: 'thinking',
    label: '思考中',
    left: open({ dy: 1 }),
    right: open({ tall: 0.5, dy: 1.5 }),
    brows: { left: { tilt: -4, lift: 2 }, right: { tilt: 6, lift: -4 } },
    mouth: mouth('oh', -5, 0),
  },
  {
    id: 'amazed',
    label: '惊讶',
    left: open({ wide: 1.12, tall: 1.3 }),
    right: open({ wide: 1.12, tall: 1.3 }),
    brows: { left: { tilt: 0, lift: -6 }, right: { tilt: 0, lift: -6 } },
    mouth: mouth('oh', 0, 1),
  },
  {
    id: 'curious',
    label: '好奇',
    left: open({ dy: 1 }),
    right: open({ wide: 1.1, tall: 1.18, dy: -1.5 }),
    brows: { left: { tilt: 2, lift: 1.5 }, right: { tilt: -8, lift: -4 } },
    mouth: mouth('smile', -4, 0),
  },
  { id: 'wink', label: '眨眼', left: arc(), right: open({ wide: 1.06 }), mouth: mouth('smirk', 1, -1) },
  { id: 'sleepy', label: '困倦', left: arc(true), right: arc(true), mouth: mouth('oh', 0, -1), doze: true },
  {
    id: 'sad',
    label: '难过',
    left: arc(true),
    right: arc(true),
    brows: { left: { tilt: -15, lift: -1 }, right: { tilt: 15, lift: -1 } },
    mouth: mouth('frown', 0, -1),
  },
  {
    id: 'worried',
    label: '担忧',
    left: open({ wide: 0.92, tall: 1.1 }),
    right: open({ wide: 0.92, tall: 1.1 }),
    brows: { left: { tilt: -14, lift: -3 }, right: { tilt: 14, lift: -3 } },
    mouth: mouth('wavy', 0, 1),
  },
  {
    id: 'skeptical',
    label: '怀疑',
    left: line(-6, 0, 1),
    right: open({ wide: 0.95 }),
    brows: { left: { tilt: 4, lift: 2.5 }, right: { tilt: -10, lift: -3 } },
    mouth: mouth('smirk', 0, 1),
  },
  {
    id: 'focused',
    label: '专注',
    left: open({ wide: 0.9, tall: 1.2 }),
    right: open({ wide: 0.9, tall: 1.2 }),
    brows: { left: { tilt: 8, lift: 2.5 }, right: { tilt: -8, lift: 2.5 } },
    mouth: mouth('flat', 0, 1),
  },
  {
    id: 'excited',
    label: '兴奋',
    left: open({ wide: 1.14, tall: 1.22 }),
    right: open({ wide: 1.14, tall: 1.22 }),
    brows: { left: { tilt: -6, lift: -5 }, right: { tilt: 6, lift: -5 } },
    mouth: mouth('grin', 0, -1),
    blush: true,
  },
  { id: 'calm', label: '放松', left: open({ tall: 0.55 }), right: open({ tall: 0.55 }), mouth: mouth('smile', 0, -1) },
  { id: 'shy', label: '害羞', left: open({ dx: 2, dy: 1 }), right: open({ dx: 2, dy: 1 }), mouth: mouth('wavy', 2, 1), blush: true },
  {
    id: 'confused',
    label: '疑惑',
    left: open({ wide: 1.12, tall: 1.16, dy: -1 }),
    right: open({ wide: 0.88, tall: 0.82, dy: 1.5 }),
    brows: { left: { tilt: -4, lift: -4 }, right: { tilt: 8, lift: 2 } },
    mouth: mouth('wavy', 1, 0),
  },
];

export const DEFAULT_AGENT_FACE: AgentFace = 'thinking';

export function agentFace(id: AgentFace | undefined): AgentFaceSpec {
  return AGENT_FACES.find((face) => face.id === id) ?? AGENT_FACES.find((face) => face.id === DEFAULT_AGENT_FACE)!;
}

/* ------------------------------------------------------------ the colours */

export interface AvatarColorSpec {
  id: string;
  label: string;
  /** The sheet itself. */
  paper: string;
  /** The swatch, lit from the top left. */
  light: string;
  dark: string;
}

export const AVATAR_COLORS: AvatarColorSpec[] = [
  { id: 'sky', label: '天蓝色', paper: '#a9cbf5', light: '#6fa8f2', dark: '#2d6bdf' },
  { id: 'teal', label: '蓝绿色', paper: '#9adfd0', light: '#3cbcab', dark: '#0e8f7a' },
  { id: 'violet', label: '紫色', paper: '#cdbdf7', light: '#9b7cf3', dark: '#5d3bd6' },
  { id: 'rose', label: '玫红色', paper: '#f6bedb', light: '#ea6fb9', dark: '#c92a8b' },
  { id: 'coral', label: '珊瑚色', paper: '#f7b8b4', light: '#ee6f6a', dark: '#d2362f' },
  { id: 'tangerine', label: '橘色', paper: '#fbc9a0', light: '#f39a4c', dark: '#dd6a12' },
  { id: 'cyan', label: '青色', paper: '#aee4f2', light: '#4cc3dc', dark: '#138ea8' },
  { id: 'lime', label: '青柠色', paper: '#d3e7a3', light: '#a6cf47', dark: '#6fa31a' },
  { id: 'mint', label: '薄荷绿色', paper: '#b4e6bd', light: '#62cf7c', dark: '#1e9c46' },
  { id: 'peach', label: '蜜桃色', paper: '#f3bca5', light: '#f0a184', dark: '#d97a55' },
];

export const DEFAULT_AGENT_COLOR = 'peach';

/** The paper a profile's colour stands for: a named one, or any CSS colour. */
export function avatarPaper(color: string | undefined): string {
  if (!color) return AVATAR_COLORS.find((entry) => entry.id === DEFAULT_AGENT_COLOR)!.paper;
  return AVATAR_COLORS.find((entry) => entry.id === color)?.paper ?? color;
}

/* ------------------------------------------------------------ the profile */

export type AgentSpeechSpeed = 0.75 | 1 | 1.25 | 1.5;

export const AGENT_SPEECH_SPEEDS: { value: AgentSpeechSpeed; label: string }[] = [
  { value: 0.75, label: '0.75×' },
  { value: 1, label: '1×' },
  { value: 1.25, label: '1.25×' },
  { value: 1.5, label: '1.5×' },
];

export interface AgentLanguage {
  /** A BCP 47 tag, or `auto`. */
  id: string;
  label: string;
}

export const AGENT_LANGUAGES: AgentLanguage[] = [
  { id: 'auto', label: '自动' },
  { id: 'en', label: '英语' },
  { id: 'zh', label: '中文' },
  { id: 'ja', label: '日语' },
  { id: 'ko', label: '韩语' },
  { id: 'es', label: '西班牙语' },
  { id: 'fr', label: '法语' },
  { id: 'de', label: '德语' },
  { id: 'pt', label: '葡萄牙语' },
];

/** Everything a profile holds. The block keeps a copy; the host may hold it instead. */
export interface AgentProfile {
  name: string;
  tagline: string;
  description: string;
  shape: AgentShape;
  face: AgentFace;
  /** One of AVATAR_COLORS' ids, or a CSS colour. */
  color: string;
  /** The name of a voice the browser offers; empty is the device's own voice. */
  voice: string;
  /** One of AGENT_LANGUAGES' ids. */
  language: string;
  /** Ask the app to notify when a reply is ready. */
  notify: boolean;
  speed: AgentSpeechSpeed;
}

export const DEFAULT_AGENT_PROFILE: AgentProfile = {
  name: '',
  tagline: '',
  description: '',
  shape: DEFAULT_AGENT_SHAPE,
  face: DEFAULT_AGENT_FACE,
  color: DEFAULT_AGENT_COLOR,
  voice: 'Alice',
  language: 'auto',
  notify: true,
  speed: 1,
};

/** A profile with every gap filled from the defaults, so a partial one is enough. */
export function agentProfile(profile: Partial<AgentProfile> | undefined): AgentProfile {
  return { ...DEFAULT_AGENT_PROFILE, ...profile };
}

/* ------------------------------------------------------- voice and speech */

/** The voices the browser offers, one per name (the first of each wins). Empty where speech is not available. */
export function agentVoices(): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return [];
  const seen = new Set<string>();
  return speechSynthesis.getVoices().filter((voice) => {
    if (seen.has(voice.name)) return false;
    seen.add(voice.name);
    return true;
  });
}

/**
 * Reads `text` aloud with the profile's voice, language and speed — only what
 * the browser has locally; nothing is fetched. Returns a function that stops
 * it. `onEnd` runs when the reading is over, stopped or finished.
 */
export function speakAgentText(
  profile: Pick<AgentProfile, 'voice' | 'language' | 'speed'>,
  text: string,
  onEnd?: () => void,
): () => void {
  if (typeof speechSynthesis === 'undefined' || !text.trim()) {
    onEnd?.();
    return () => {};
  }
  const voices = agentVoices();
  const wanted = voices.find((voice) => voice.name === profile.voice);
  const language = profile.language === 'auto' ? '' : profile.language;
  const byLanguage = language ? voices.find((voice) => voice.lang.replace('_', '-').toLowerCase().startsWith(language)) : undefined;
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = wanted ?? byLanguage ?? voices[0];
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? language ?? '';
  utterance.rate = profile.speed;
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
  return () => speechSynthesis.cancel();
}
