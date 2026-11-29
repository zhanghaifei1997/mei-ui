// 界面文案扫描和演示站巡检共用的判定：什么算"英文单词"。
// 按空白切记号，去掉首尾标点后是纯拉丁字母、长度 ≥ 2、不在白名单里的算英文；
// 带 _ / @ 的记号（AI_API_KEY、name@company.com）、路径形状的记号（/api/chat、openai/gpt-5）
// 和全小写的连字符标识符（dev-replay、studio-art）是标识符，不算。

/** 品牌、产品、模型、缩写、按键、单位。按小写比较。 */
export const ALLOWED = new Set(
  (
    'ai api id url uri ui ux vip ok json xml html css js ts sql http https sse jwt oauth sso sdk ide pdf png jpg jpeg svg gif webp csv md ' +
    'markdown token tokens esc enter tab shift ctrl alt cmd del space caps ' +
    'vue vite reka tailwind typescript javascript react node npm pnpm yarn git github gitlab gitee docker linux macos windows ios android ' +
    'mei bui meiui boardui chatgpt gpt claude gemini openai anthropic google microsoft azure aws deepseek qwen kimi doubao moonshot zhipu glm ' +
    'misans inter jetbrains vercel groq xai openrouter hugging figma slack sonnet opus haiku ' +
    'apple facebook linkedin discord notion dropbox spotify twitch reddit tiktok instagram telegram whatsapp amazon bitbucket okta ' +
    'chrome firefox safari edge opera brave ' +
    'pro max mini nano ultra lite plus flash thinking regular premium ' +
    'pr mr ci cd it qa db mcp ' +
    'px ms kb mb gb tb ghz mhz rem em dpi dpr bpm km kg cm mm rh oklch rgb hsl srgb ' +
    'main master ' +
    'demo zh cn en'
  )
    .split(/\s+/)
    .filter(Boolean),
);

/** 一段文案里的英文单词：带 _ / @ 或路径形状的记号是标识符，不算。 */
export function englishWords(text) {
  const words = [];
  for (const raw of String(text).split(/\s+/)) {
    // 标识符看原记号：@提及、/路径 的首字符本身就是标记，去掉首尾标点后就看不出来了
    if (/[_@]/.test(raw)) continue;
    if (/^\/[\w./-]+$/.test(raw) || /^[\w.-]+\/[\w./-]+$/.test(raw)) continue;
    const token = raw.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, '');
    if (!token) continue;
    // 全小写的连字符标识符：分支名、仓库名、枚举值（dev-replay、studio-art、read-only）；"Read-only" 这种带大写的仍算文案
    if (/^[a-z0-9]+(-[a-z0-9]+)+$/.test(token)) continue;
    const match = /^[A-Za-z][A-Za-z'’-]*$/.exec(token);
    if (!match) continue;
    for (const word of match[0].split(/[-'’]/)) {
      if (word.length >= 2 && !ALLOWED.has(word.toLowerCase())) words.push(word);
    }
  }
  return words;
}

/** 代码形状的字符串：Tailwind 类名、HTTP 头名这类连字符标识符（Content-Type）、kebab-case 的枚举值（bottom-start）、着色器源码、CSS 值、方位值。 */
export function looksLikeClasses(text) {
  const trimmed = text.trim();
  // GLSL 着色器源码
  if (/\bvoid main\s*\(|\bgl_\w+|\b(uniform|varying|precision|attribute)\s+\w/.test(trimmed)) return true;
  // CSS：animation / transition 简写，或者全是 CSS 关键字和带单位的数（`0 auto auto 0`）
  if (/cubic-bezier\(|\binfinite\b|\balternate\b/.test(trimmed)) return true;
  // 方位值：`bottom start`、`left top`（Floating UI 的 12 种写法）
  if (
    trimmed.split(/\s+/).length > 1 &&
    trimmed.split(/\s+/).every((token) => /^(top|bottom|left|right|start|end)$/.test(token))
  )
    return true;
  const CSS_KEYWORDS = /^(auto|inherit|initial|unset|none|hidden|solid|dashed|dotted|transparent|currentcolor|center|normal|nowrap|wrap|clip|visible|hidden|contain|cover|flex|column|row|inline|block|start|end|space-between|space-around|stretch|\d+(\.\d+)?(px|%|ms|s|rem|em|deg|fr|vw|vh|dvh|dpr)?|-\d+(\.\d+)?(px|%|ms|s|rem|em|deg|fr|vw|vh)?)$/i;
  if (trimmed !== '' && trimmed.split(/\s+/).every((token) => CSS_KEYWORDS.test(token)) && /\d/.test(trimmed)) return true;
  // 连字符连接的标识符（可以有多个段）
  if (/^[A-Za-z]+(-[A-Za-z0-9]+)+$/.test(trimmed)) return true;
  // 没有首字母大写的英文单词（句子不会全是小写单词），且出现了带单位、方括号、连字符的代码记号
  if (/\b[A-Z][a-z]{2,}\b/.test(trimmed)) return false;
  return trimmed
    .split(/\s+/)
    .some((token) => /[[\]/]|-\d|\d+(\.\d+)?(px|ms|s|%|fr|rem|em|vh|vw|dvh|deg)\b|[a-z]-[a-z]|^\[|^--/.test(token));
}
