/**
 * 把一个演示页（SFC）的源码切成「脚本 + 一个个小节」，给演示站的代码视图用。
 *
 * 约定：演示页的模板是 `<div>` 根元素 + 若干 `<section>` 子元素（见 demos/*.vue）。这里只做文本切分，
 * 不编译，所以标题里带插值、小节上带 v-for 的页面也都能切开，只是后者的代码块数会和页面上的小节数对不上。
 */

export interface DemoSection {
  /** 小节标题：第一个 <h2> 的文字（去掉标签）；没有 h2 时给一个序号名 */
  title: string;
  /** 该小节的模板源码，已去掉公共缩进 */
  code: string;
  /** 小节标签上带 v-for：页面上会渲染出多个同构的小节 */
  repeats: boolean;
}

export interface DemoSource {
  /** 整页源码 */
  raw: string;
  /** 顶部的 <script> 块原文（没有则为空串） */
  script: string;
  /** <style> 块原文（没有则为空串） */
  style: string;
  sections: DemoSection[];
  /** 页面上是否有切出来的小节；false 时代码视图退回整页源码 */
  split: boolean;
}

const START = /^ {4}<section\b/;

const stripTags = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\{\{.*?\}\}/g, (mustache) => mustache.slice(2, -2)).replace(/\s+/g, ' ').trim();

/** 取出顶格的 `<tag …>` … `</tag>` 块原文和它在行数组里的范围 */
function topBlock(lines: string[], tag: 'script' | 'style' | 'template') {
  const start = lines.findIndex((line) => line === `<${tag}>` || line.startsWith(`<${tag} `));
  if (start < 0) return { text: '', start: -1, end: -1 };
  const end = lines.findIndex((line, index) => index > start && line === `</${tag}>`);
  return { text: lines.slice(start, end + 1).join('\n'), start, end };
}

export function parseDemo(source: string): DemoSource {
  const lines = source.split('\n');
  const script = topBlock(lines, 'script');
  const style = topBlock(lines, 'style');
  const template = topBlock(lines, 'template');

  const sections: DemoSection[] = [];
  let current: string[] | null = null;
  let repeats = false;
  const flush = () => {
    if (!current) return;
    const code = current.map((line) => line.slice(4)).join('\n').trimEnd();
    const heading = code.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
    sections.push({ title: heading ? stripTags(heading[1]!) : `小节 ${sections.length + 1}`, code, repeats });
    current = null;
  };
  if (template.start >= 0 && template.end > template.start) {
    for (const line of lines.slice(template.start + 1, template.end)) {
      if (START.test(line)) {
        flush();
        current = [];
        repeats = /\sv-for\b/.test(line);
      }
      // 缩进回到 4 个空格以内（根元素的闭合标签）：最后一个小节到此为止。
      // 同级的小节之后的提示段落留在前一个小节里——它本来就是那个例子的说明。
      else if (current && line.trim() && !line.startsWith('    ')) flush();
      if (current) current.push(line);
    }
    flush();
  }

  return {
    raw: source,
    script: script.text,
    style: style.text,
    sections,
    split: sections.length > 0,
  };
}
