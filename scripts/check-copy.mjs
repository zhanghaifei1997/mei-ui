// 界面文案扫描：MeiUI 是中文专用库，界面文案里不允许出现英文。
//
// 扫描 .vue 的模板（可见文字、aria-label / title、placeholder、组件上的文案类属性）与脚本
// （文案类属性的默认值、文案类常量、announce / toast 的参数、其余含英文句子的字符串），
// 以及 .ts 里的同类位置，报告每一处含英文单词的文案。
//
// 英文单词的判定：按空白切成记号，去掉首尾标点后是纯拉丁字母、长度 ≥ 2、不在白名单里。
// 带 _ 或 @ 的记号（AI_API_KEY、name@company.com）和路径形状的记号（/api/chat、openai/gpt-5）
// 是标识符，不算文案。
//
// 白名单只收品牌与产品名、模型名、缩写、按键名、单位。样例数据也算界面上的字，同样要换成中文；
// 类名、枚举值、导入路径、开发者可见的报错不进扫描范围。个别确实是代码的英文串
// （比如方位值 'bottom start'），在那一行加上标记跳过：
//   <!-- check-copy:ignore -->   模板里，写在同一行或上一行
//   // check-copy:ignore         脚本里，写在同一行或上一行
//
// 用法：node scripts/check-copy.mjs [路径 ...] [--list] [--json]
//   不给路径时扫 src 与 dev/src。有条目时退出码为 1。
//   --list 逐条列出全部条目（默认只列前 40 条）；--json 输出 JSON。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'vue/compiler-sfc';
import ts from 'typescript';
import { englishWords, looksLikeClasses } from './lib/copy-words.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const LIST_ALL = args.includes('--list');
const AS_JSON = args.includes('--json');
const targets = args.filter((arg) => !arg.startsWith('--'));
if (targets.length === 0) targets.push('src', 'dev/src');

/* ------------------------------------------------------------- 词表 */

/** 模板里按静态属性读的文案属性（任何元素）。 */
const HTML_COPY_ATTRS = new Set(['aria-label', 'title', 'placeholder', 'alt', 'aria-roledescription', 'aria-valuetext']);
/** 组件上按静态属性读的文案属性：名字由这些词拼成的都算。 */
const COMPONENT_COPY_ATTR = /(^|-)(label|title|description|placeholder|text|header|heading|caption|tooltip|hint|message|summary|content|empty(-state|-text)?|confirm(-text|-label)?|cancel(-text|-label)?|action(-text|-label)?)$/;
/** 显然不是文案的属性。 */
const NOT_COPY_ATTR = /^(class|style|id|key|ref|type|for|href|to|from|value|model-value|name|as|dir|lang|icon|color|variant|size|placement|role|tabindex|step|unit|src|target|rel|download|accept|autocomplete|method|encoding|data-[\w-]+|aria-[a-z-]+)$/;
/** 脚本里按"文案"对待的对象键：这些词本身，或以驼峰接在这些词后面的（closeLabel、groupLabel、nextTitle、removeText）。 */
const COPY_KEY = /^(ariaLabel|label|labels|title|titles|description|placeholder|text|header|heading|caption|tooltip|hint|message|summary|content|emptyState|emptyText)$|[a-z](Label|Labels|Title|Titles|Text|Message|Messages|Description|Descriptions|Placeholder|Placeholders|Hint|Hints|Tooltip|Tooltips|Caption|Heading|Headings|Summary)$/;
/** 文案类常量的变量名。 */
const COPY_VARIABLE = /(LABEL|LABELS|TITLE|TITLES|SUGGESTION|SUGGESTIONS|OPTION|OPTIONS|STEP|STEPS|MENU|NAV|COPY|TEXT|MESSAGE|MESSAGES|HINT|HINTS|TOOLTIP|TOOLTIPS|DESCRIPTION|DESCRIPTIONS|PLACEHOLDER|PLACEHOLDERS|HEADING|HEADINGS|ANSWER|ANSWERS|PROMPT|PROMPTS|QUESTION|QUESTIONS|NAME|NAMES)$/;
/** 参数是界面文案的函数。 */
const COPY_CALL = /^(announce|toast|setError|setMessage|setDescription|setTitle|setStatus|notify|alert|confirm|prompt)$/;
/** 值整串都是类名或样式的上下文。 */
const CLASS_CONTEXT = /class|style/i;

const MARKER = /check-copy:ignore/;

/* ------------------------------------------------------------- 判定 */

/** 代码形状的字符串片段：SVG 路径、CSS 函数实参、`translateY(`、`" height="`、拼接的前后缀（`-start`、`file-`）。 */
const CODE_SHAPED = /["'=<>(),{};]|^\s*[a-z-]+\(\s*$|^\s*\)\s*$|^[a-z]+-\d|^-|-[a-z0-9]*$/;
/** 模板字面量里只有一个英文单词的片段，要前后贴着空白才像一句话里的词（`${n} messages`）；紧贴着插值的（`on${x}`）是拼接。 */
const GLUED_WORD = (text) => /^\S/.test(text) && /\S$/.test(text);

/** 不扫的文件：演示站目录的标题是有意写成"英文组件名 中文"的（和上游文档页一一对应），不算界面文案。 */
const SKIP_FILES = new Set(['dev/src/catalog.ts']);

function walkFiles(dir, found = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return found;
  }
  for (const name of entries) {
    if (name === 'node_modules' || name === 'generated' || name === 'dist') continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walkFiles(path, found);
    else if (/\.(vue|ts)$/.test(name) && !name.endsWith('.d.ts') && !SKIP_FILES.has(relative(ROOT, path).split('\\').join('/'))) found.push(path);
  }
  return found;
}

/* ------------------------------------------------------------- 模板 */

function scanTemplate(source, descriptor, file, report) {
  const ast = descriptor.template?.ast;
  if (!ast) return;
  const lines = source.split('\n');
  const isIgnored = (line) => MARKER.test(lines[line - 1] ?? '') || MARKER.test(lines[line - 2] ?? '');
  const isComponent = (tag) => /^[A-Z]/.test(tag) || tag.includes('-');

  const add = (category, line, text) => {
    const words = englishWords(text);
    if (words.length === 0 || isIgnored(line)) return;
    report.push({ file, line, category, text: text.trim().replace(/\s+/g, ' ').slice(0, 120), words: [...new Set(words)].join(', ') });
  };
  /** 属性值类别：placeholder 单列，其余按读屏文案计。 */
  const categoryOf = (name) => (name === 'placeholder' ? 'placeholder' : name === 'alt' || name === 'aria-valuetext' ? '可见文字' : 'aria-label 与 title');

  const visit = (node) => {
    if (node.type === 2) {
      if (node.content.trim()) add('可见文字', node.loc.start.line, node.content);
    } else if (node.type === 1) {
      // 行内代码与代码块里的是代码，不是界面文案（和演示站巡检跳过 code / pre 的规则一致）
      if (node.tag === 'code' || node.tag === 'pre') return;
      const component = isComponent(node.tag);
      for (const prop of node.props) {
        if (prop.type === 6) {
          // 静态属性：aria-label="…"、placeholder="…"、<MeiX label="…">。值在 SFC 的模板 AST 里是文本节点。
          const value = typeof prop.value === 'string' ? prop.value : (prop.value?.content ?? '');
          if (value === '') continue;
          const name = prop.name;
          if (HTML_COPY_ATTRS.has(name)) add(categoryOf(name), prop.loc.start.line, value);
          else if (component && COMPONENT_COPY_ATTR.test(name) && !NOT_COPY_ATTR.test(name)) add('label 类属性', prop.loc.start.line, value);
        } else if (prop.type === 7 && prop.name === 'bind' && prop.arg) {
          // 绑定：:aria-label="'…'"、:label="copied ? '已复制' : '复制'"、:aria-label="`第 ${n} 张`"——取表达式里的字符串字面量与模板片段。
          // SFC 模板 AST 里表达式是节点（.content 是源码），不是字符串
          const expression = typeof prop.exp === 'string' ? prop.exp : (prop.exp?.content ?? '');
          const name = prop.arg.type === 4 ? prop.arg.content : '';
          const copyAttr = HTML_COPY_ATTRS.has(name) || (component && COMPONENT_COPY_ATTR.test(name) && !NOT_COPY_ATTR.test(name));
          if (!copyAttr || !expression) continue;
          const category = HTML_COPY_ATTRS.has(name) ? categoryOf(name) : 'label 类属性';
          for (const literal of stringLiterals(expression, { copyOnly: true })) add(category, prop.loc.start.line, literal);
        }
      }
    } else if (node.type === 5 && typeof node.content?.content === 'string') {
      // 插值：`{{ t('New chat') }}` 的实参一定算文案；其余字面量（`row.stage === 'Won'` 这种比较）含两个以上英文单词才算
      for (const { text, forced } of interpolationCopy(node.content.content)) {
        if (forced || englishWords(text).length >= 2) add('可见文字', node.loc.start.line, text);
      }
    }
    if (node.children) for (const child of node.children) visit(child);
    if (node.branches) for (const branch of node.branches) visit(branch);
  };
  visit(ast);
}

/** 插值表达式里的字符串：`t('…')` 的实参标成 forced，其余原样返回。 */
function interpolationCopy(expression) {
  const file = ts.createSourceFile('x.ts', `(${expression})`, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const found = [];
  const isText = (node) => ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);
  const visit = (node) => {
    if (isText(node)) {
      const call = ts.isCallExpression(node.parent) && ts.isIdentifier(node.parent.expression) ? node.parent.expression.text : '';
      found.push({ text: node.text, forced: call === 't' });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

/** 表达式里的字符串字面量：`copied ? '已复制' : '复制'` → ['已复制', '复制']。
 *  `copyOnly`：去掉代码里的字面量——和 `typeof` / 其他值比较的（`layout === 'stacked'`、`'description' in filter`），
 *  以及作为普通函数实参的（`format.date(cell.date, 'date')`）；`t()`、`announce()` 这类文案函数的实参保留。 */
function stringLiterals(expression, { copyOnly = false } = {}) {
  const file = ts.createSourceFile('x.ts', `(${expression})`, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const found = [];
  const isText = (node) => ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);
  const isComparison = (node) => ts.isBinaryExpression(node) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken, ts.SyntaxKind.InKeyword, ts.SyntaxKind.InstanceOfKeyword].includes(node.operatorToken.kind);
  const calleeOf = (node) => (ts.isCallExpression(node) ? node.expression.getText(file) : '');
  const visit = (node) => {
    if (isText(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const parent = node.parent;
      const comparisonOperand = copyOnly && isComparison(parent);
      const callArgument = copyOnly && ts.isCallExpression(parent) && !/^(t|\$t|announce|toast|setError|setMessage|setDescription|setTitle|setStatus|notify|alert|confirm|prompt)$/.test(calleeOf(parent));
      if (!comparisonOperand && !callArgument) found.push(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

/* ------------------------------------------------------------- 脚本 */

function scanScript(code, file, lineOffset, report, lines) {
  const source = ts.createSourceFile(`${file}.ts`, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const isIgnored = (line) => MARKER.test(lines[line - 1] ?? '') || MARKER.test(lines[line - 2] ?? '');
  const lineOf = (node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1 + lineOffset;
  const ancestorsOf = (node) => {
    const chain = [];
    for (let current = node.parent; current; current = current.parent) chain.push(current);
    return chain;
  };
  const nameOf = (node) => (node && ts.isIdentifier(node) ? node.text : node && ts.isStringLiteral(node) ? node.text : '');
  const keyOf = (property) => nameOf(property.name).replace(/^['"]|['"]$/g, '');
  /** 类名与样式：cx() 的参数、`class`/`style` 键下的值、名为 xxxClass / xxxStyle 的变量。 */
  const inClassContext = (node) =>
    ancestorsOf(node).some(
      (ancestor) =>
        (ts.isPropertyAssignment(ancestor) && CLASS_CONTEXT.test(keyOf(ancestor))) ||
        (ts.isVariableDeclaration(ancestor) && ts.isIdentifier(ancestor.name) && CLASS_CONTEXT.test(ancestor.name.text)) ||
        (ts.isCallExpression(ancestor) && ts.isIdentifier(ancestor.expression) && /^(cx|sortCx)$/.test(ancestor.expression.text)),
    );
  const isConsole = (node) => {
    for (let current = node; current; current = current.parent) {
      if (ts.isCallExpression(current) && /^console\.\w+$/.test(current.expression.getText(source))) return true;
    }
    return false;
  };
  /** 所在变量（或对象键）的名字：`const SUGGESTIONS = [...]`、`NAV_GROUPS = [{ items: [...] }]`。 */
  const containerOf = (node) => {
    for (const ancestor of ancestorsOf(node)) {
      if (ts.isVariableDeclaration(ancestor) && ts.isIdentifier(ancestor.name)) return ancestor.name.text;
      if (ts.isPropertyAssignment(ancestor)) return keyOf(ancestor);
    }
    return '';
  };
  const add = (category, node, text, minimum) => {
    const words = englishWords(text);
    if (words.length < minimum) return;
    const line = lineOf(node);
    if (isIgnored(line)) return;
    report.push({ file, line, category, text: text.trim().replace(/\s+/g, ' ').slice(0, 120), words: [...new Set(words)].join(', ') });
  };

  const visit = (node) => {
    const isText =
      ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node);
    if (isText) {
      const text = node.text;
      const parent = node.parent;
      const dynamicImport = ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword;
      const developerFacing =
        ts.isLiteralTypeNode(parent) ||
        ts.isImportDeclaration(parent) ||
        ts.isExportDeclaration(parent) ||
        dynamicImport ||
        (ts.isNewExpression(parent) && parent.expression.getText(source) === 'Error') ||
        (ts.isCallExpression(parent) && parent.expression.getText(source) === 'defineOptions') ||
        isConsole(node);
      const codeKey =
        (ts.isPropertyAssignment(parent) &&
          /^(type|id|key|href|src|to|from|icon|color|variant|size|placement|role|value|for|as|dir|lang|method|encoding|target|rel|download|accept|autocomplete|slot|ref|tabindex|step|unit|provider|model|kind|mode|status|state|level|side|align|event|action|format|unit)$/.test(
            keyOf(parent),
          )) ||
        // CSS 选择器：closest('button, a')、matches('…')、querySelector('…')
        (ts.isCallExpression(parent) && /\.(closest|matches|querySelector|querySelectorAll)$/.test(parent.expression.getText(source)));
      // 模板字面量的片段（`${n} 条` 里的" 条"）单独判：片段里出现一个英文单词就算；
      // 但整条模板字面量是代码形状（animation 简写、CSS 值）时，它的片段也都是代码
      const isTemplatePiece = ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node);
      // 片段的父节点是 TemplateSpan（中段、尾段）或整条模板（首段），往上找到整条模板字面量
      let whole = node.parent;
      while (whole && !ts.isTemplateExpression(whole) && !ts.isNoSubstitutionTemplateLiteral(whole)) whole = whole.parent;
      const wholeTemplate = whole ? whole.getText(source) : '';
      const pieceIsCode = isTemplatePiece && (CODE_SHAPED.test(text) || looksLikeClasses(wholeTemplate));
      if (!developerFacing && !codeKey && !inClassContext(node) && !looksLikeClasses(text) && !pieceIsCode) {
        const property = ts.isPropertyAssignment(parent) ? parent : null;
        const key = property ? keyOf(property) : '';
        const call = ts.isCallExpression(parent) && ts.isIdentifier(parent.expression) ? parent.expression.text : '';
        const container = containerOf(node);
        if (COPY_KEY.test(key)) add('默认 labels 值', node, text, 1);
        else if (COPY_VARIABLE.test(container)) add('文案类常量', node, text, 1);
        else if (COPY_CALL.test(call)) add('announce / toast 文案', node, text, 1);
        else if (isTemplatePiece) add('脚本里的英文句子', node, text, GLUED_WORD(text) ? 2 : 1);
        else add('脚本里的英文句子', node, text, 2);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

/* ------------------------------------------------------------- 主流程 */

function scanFile(file, report) {
  const source = readFileSync(file, 'utf8');
  const shown = relative(ROOT, file);
  if (file.endsWith('.vue')) {
    const { descriptor, errors } = parse(source, { filename: file });
    if (errors.length) return;
    scanTemplate(source, descriptor, shown, report);
    const lines = source.split('\n');
    for (const block of [descriptor.script, descriptor.scriptSetup]) {
      if (block) scanScript(block.content, shown, block.loc.start.line - 1, report, lines);
    }
  } else {
    scanScript(source, shown, 0, report, source.split('\n'));
  }
}

const files = [...new Set(targets.flatMap((target) => walkFiles(resolve(ROOT, target))))].sort();
const report = [];
for (const file of files) scanFile(file, report);
report.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);

const byCategory = {};
for (const entry of report) byCategory[entry.category] = (byCategory[entry.category] ?? 0) + 1;
const byFile = {};
for (const entry of report) byFile[entry.file] = (byFile[entry.file] ?? 0) + 1;

if (AS_JSON) {
  console.log(JSON.stringify({ total: report.length, byCategory, byFile, entries: report }, null, 2));
} else {
  console.log(`文案扫描：${files.length} 个文件，${report.length} 条含英文的界面文案`);
  for (const [category, count] of Object.entries(byCategory).sort((a, b) => b[1] - a[1])) console.log(`  ${category}：${count}`);
  const busiest = Object.entries(byFile).sort((a, b) => b[1] - a[1]).slice(0, LIST_ALL ? Object.keys(byFile).length : 15);
  if (busiest.length) {
    console.log('  按文件：');
    for (const [file, count] of busiest) console.log(`    ${String(count).padStart(4)}  ${file}`);
  }
  if (LIST_ALL || report.length <= 40) {
    for (const entry of report) console.log(`  ${entry.file}:${entry.line}  [${entry.category}]  ${entry.text}   ← ${entry.words}`);
  }
  if (report.length) {
    console.log('处理：换成中文；确属代码的英文串在那一行加 check-copy:ignore 标记。');
    process.exit(1);
  }
}
