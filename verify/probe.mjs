// 库外验证页的浏览器实测。由 scripts/verify-consumer.mjs 调起（预览服务需已在 4180 端口），也可以直接跑：
//   node verify/probe.mjs [<playwright-core 目录> "<Chrome>"] [--shots <目录>] [--only <场景名,…>]
// 覆盖：
//   基础接入   样式隔离、表单、传送浮层、模态里的下拉、命令面板默认文案、泛型表格、原创件、移植件、暗色
//   接入场景   暗色宿主里的浅色岛（主题类、主题变量、字体继承、传送浮层）、浅色宿主里的暗色岛、受控主题开关、
//              传送容器、就地渲染、层级 1400 的宿主浮窗（层级、非模态、Esc 只关最上层）、按容器宽度响应、
//              自定义流式后端（思考 / 工具 / 正文、停止）、消息分片与 Markdown 插槽、输入区附件、中文文案、格式化
// 只访问本机预览服务（http://127.0.0.1:4180/），不访问任何外部地址。截图默认写到系统临时目录下的 mei-probes/。
import { createRequire } from 'node:module';
import { mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveBrowserTooling } from '../scripts/browser-tooling.mjs';
import { ALLOWED, englishWords } from '../scripts/lib/copy-words.mjs';

const argv = process.argv.slice(2);
const toolingArgs = existsSync(join(argv[0] ?? '', 'package.json')) ? [argv.shift(), argv.shift()] : [];
const tooling = resolveBrowserTooling(toolingArgs);
if (!tooling) process.exit(2);
const flag = (name) => {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
};
const SHOTS = flag('--shots') ?? join(tmpdir(), 'mei-probes');
const ONLY = flag('--only')?.split(',').map((name) => name.trim()).filter(Boolean) ?? null;
mkdirSync(SHOTS, { recursive: true });
const { chromium } = createRequire(join(tooling.playwrightCoreDir, 'package.json'))('playwright-core');

const browser = await chromium.launch({ executablePath: tooling.chrome, headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, locale: 'zh-CN' });
const page = await context.newPage();
const issues = [];
const requests = [];
const results = [];
let section = '';
/** 当前场景是否被 --only 选中；没选中的场景整段跳过。 */
const inScope = (name) => {
  section = name;
  if (ONLY !== null && !ONLY.includes(name)) {
    skip(name);
    return false;
  }
  console.log(`\n==== ${name}`);
  return true;
};
const skip = (name) => console.log(`SKIP  ${name}`);
const check = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};
page.on('console', (message) => {
  if (message.type() === 'error' || message.type() === 'warning') issues.push(`${message.type()}: ${message.text().slice(0, 300)}`);
});
page.on('pageerror', (error) => issues.push(`pageerror: ${error.message.slice(0, 300)}`));
page.on('response', (response) => {
  if (response.status() >= 400) issues.push(`HTTP ${response.status()} ${response.url()}`);
});
page.on('request', (request) => requests.push(request.url()));
const shot = (name) => page.screenshot({ path: join(SHOTS, `${name}.png`) });
const menu = (label) => page.locator(`[role="dialog"][aria-label="${label}"]`);
const isVisible = (locator) => locator.isVisible().catch(() => false);
/** 库没把元素渲染出来时，`evaluate` 会等满超时再抛错、中断整段；断言要的是"不通过"，所以返回 null 让后面的检查继续 */
const info = (locator, fn) => locator.evaluate(fn).catch(() => null);
const waitFor = async (fn, { timeout = 8000, interval = 100 } = {}) => {
  for (const end = Date.now() + timeout; Date.now() < end; ) {
    if (await fn()) return true;
    await page.waitForTimeout(interval);
  }
  return Boolean(await fn());
};
const computed = (selector, properties) =>
  page.locator(selector).first().evaluate((el, props) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(props.map((prop) => [prop, style.getPropertyValue(prop)]));
  }, properties);

await page.goto('http://127.0.0.1:4180/', { waitUntil: 'load' });
await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(800);

/* ====================================================== 基础接入 */

if (inScope('isolation')) {
  const styles = await page.evaluate(() => {
    const pick = (el) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      return {
        radius: s.borderRadius,
        bg: s.backgroundColor,
        fontSize: s.fontSize,
        fontFamily: s.fontFamily.slice(0, 40),
        color: s.color,
        boxSizing: s.boxSizing,
        borderWidth: s.borderTopWidth,
        borderColor: s.borderTopColor,
      };
    };
    return {
      hostButton: pick(document.querySelector('#host-bar > button')),
      islandButton: pick(document.querySelector('#iso-primary')),
      hostH1: pick(document.querySelector('.host-bar h1')),
      islandH2: pick(document.querySelector('#iso .island-bar h2')),
      hostInput: pick(document.querySelector('.host-bar input')),
      islandInput: pick(document.querySelector('#iso input[placeholder="you@company.com"]')),
      hostRoot: pick(document.querySelector('#iso')),
      rootColorScheme: getComputedStyle(document.querySelector('#iso')).colorScheme,
    };
  });
  check('岛外按钮保持宿主样式（直角、红底、24px）', styles.hostButton?.radius === '0px' && styles.hostButton?.bg === 'rgb(239, 68, 68)' && styles.hostButton?.fontSize === '24px', JSON.stringify(styles.hostButton));
  check('岛内按钮用 MeiUI 的样式（圆角、主色、14px、border-box）', styles.islandButton && styles.islandButton.radius === '10px' && styles.islandButton.bg !== 'rgb(239, 68, 68)' && styles.islandButton.fontSize === '14px' && styles.islandButton.boxSizing === 'border-box', JSON.stringify(styles.islandButton));
  check('岛外标题是宿主字体', /Comic Sans|Marker Felt|cursive/i.test(styles.hostH1?.fontFamily ?? ''), styles.hostH1?.fontFamily);
  check('岛内标题不被宿主的 h1,h2 规则染色', styles.islandH2 && !/Comic Sans/.test(styles.islandH2.fontFamily) && styles.islandH2.color !== styles.hostH1?.color, `${styles.islandH2?.fontSize} ${styles.islandH2?.fontFamily} ${styles.islandH2?.color}`);
  check('岛内标题不被宿主 @layer base 的重置改字重（层里的规则输给不分的）', (await page.locator('#iso .island-bar h2').evaluate((el) => getComputedStyle(el).fontWeight)) !== '600');
  check('岛外输入框保持宿主的 6px 绿边、26px', styles.hostInput?.borderWidth === '6px' && styles.hostInput?.fontSize === '26px', `${styles.hostInput?.borderWidth} ${styles.hostInput?.fontSize}`);
  check('岛内输入框不是宿主的 26px / 6px 边', styles.islandInput && styles.islandInput.fontSize !== '26px' && styles.islandInput.borderWidth !== '6px', `${styles.islandInput?.fontSize} ${styles.islandInput?.borderWidth}`);
  check('宿主创建的岛根（MeiUIRoot）不被库改 box-sizing', styles.hostRoot?.boxSizing === 'content-box', styles.hostRoot?.boxSizing);
  check('不传 theme 的岛在浅色页面里是浅色', styles.rootColorScheme === 'light', styles.rootColorScheme);
  // C5：MeiUIRoot 外使用 Mei 组件。警告只在开发构建里有；生产构建静默，但样式一条都不生效
  const outside = await page.locator('#outside-button').evaluate((el) => ({ radius: getComputedStyle(el).borderRadius, inside: Boolean(el.closest('.mei-ui')) }));
  check('C5：生产构建下在 MeiUIRoot 外用 MeiButton 没有警告', !issues.some((line) => /MeiUIRoot|MeiUI component/i.test(line)));
  check('C5：MeiUIRoot 外的 MeiButton 拿不到 MeiUI 的样式（圆角不是岛内的 10px）', outside.inside === false && outside.radius !== '10px', JSON.stringify(outside));
  await shot('consumer-light');
}

if (inScope('form')) {
  await page.getByPlaceholder('you@company.com').fill('mei@example.com');
  await page.getByLabel('静音', { exact: true }).locator('xpath=ancestor::label[1]').click();
  await page.getByText('同意条款', { exact: true }).click();
  const stateText = await page.locator('#grid-note').innerText();
  check('v-model 在库外工作', /静音=是/.test(stateText) && /同意=是/.test(stateText), stateText.slice(0, 80));
}

if (inScope('overlays')) {
  await page.getByRole('button', { name: '操作', exact: true }).click();
  await page.waitForTimeout(500);
  const dropdown = menu('操作菜单');
  check('下拉打开', await isVisible(dropdown));
  const dropdownRoot = await page.evaluate(() => {
    const item = [...document.querySelectorAll('button')].find((el) => el.textContent?.trim() === '重命名');
    let node = item;
    while (node && !node.classList.contains('mei-ui')) node = node.parentElement;
    if (!node) return { hasIsland: false };
    const s = getComputedStyle(node);
    return { hasIsland: true, outsideApp: !node.closest('#iso'), boxSizing: s.boxSizing, isIslandRoot: node.classList.contains('mei-island'), width: Math.round(node.getBoundingClientRect().width), zIndex: s.zIndex };
  });
  check('传送到 body 的下拉带着 .mei-ui 岛类', dropdownRoot.hasIsland, JSON.stringify(dropdownRoot));
  check('传送出去的浮层根是 border-box（mei-island）', dropdownRoot.isIslandRoot && dropdownRoot.boxSizing === 'border-box', JSON.stringify(dropdownRoot));
  check('下拉面板的层级是变量算出来的（100 + 10 = 110）', dropdownRoot.zIndex === '110', dropdownRoot.zIndex);
  const itemStyle = await page.evaluate(() => {
    const item = [...document.querySelectorAll('button')].find((el) => el.textContent?.trim() === '重命名');
    const s = getComputedStyle(item);
    return { bg: s.backgroundColor, fontSize: s.fontSize, border: s.borderTopWidth };
  });
  check('传送出去的菜单项不被宿主 button 规则带偏', itemStyle.bg !== 'rgb(239, 68, 68)' && itemStyle.fontSize !== '24px' && itemStyle.border !== '3px', JSON.stringify(itemStyle));
  await shot('consumer-dropdown');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  check('Escape 关闭下拉', !(await isVisible(dropdown)));

  await page.getByRole('button', { name: '打开对话框', exact: true }).click();
  await page.waitForTimeout(900);
  const dialog = page.getByRole('dialog').filter({ hasText: '来自安装包的对话框' });
  check('对话框打开', await isVisible(dialog));
  check('对话框里读到表单状态', /mei@example\.com/.test(await dialog.innerText().catch(() => '')));
  const overlayZ = await page.evaluate(() => getComputedStyle(document.querySelector('[role="dialog"][aria-label="示例对话框"]').closest('.mei-island')).zIndex);
  check('模态的层级是变量算出来的（100）', overlayZ === '100', overlayZ);

  const inModalMenu = menu('对话框里的操作菜单');
  await dialog.getByRole('button', { name: '选一项' }).click();
  await page.waitForTimeout(600);
  check('对话框里的下拉打开', await isVisible(inModalMenu));
  const menuFocus = await page.evaluate(() => {
    const target = document.querySelector('[role="dialog"][aria-label="对话框里的操作菜单"]');
    return Boolean(target && target.contains(document.activeElement));
  });
  check('焦点进了对话框里的下拉面板', menuFocus);
  const menuPointer = await page.evaluate(() => {
    const target = document.querySelector('[role="dialog"][aria-label="对话框里的操作菜单"]');
    const first = target?.querySelector('button');
    if (!first) return null;
    const r = first.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { bodyPointerEvents: document.body.style.pointerEvents, itemHits: Boolean(hit && first.contains(hit)) };
  });
  check('模态把 body 设成 pointer-events:none 时，菜单项仍然点得到', menuPointer?.bodyPointerEvents === 'none' && menuPointer?.itemHits === true, JSON.stringify(menuPointer));
  await inModalMenu.getByRole('button', { name: '重命名' }).click();
  await page.waitForTimeout(600);
  check('点菜单项：菜单关闭、对话框还开着', !(await isVisible(inModalMenu)) && (await isVisible(dialog)));
  check('菜单项的选择回到宿主', /对话框里的选择：重命名/.test(await dialog.innerText()));
  await dialog.getByRole('button', { name: '选一项' }).click();
  await page.waitForTimeout(600);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  check('面板里按 Esc：只关下拉，对话框还开着', !(await isVisible(inModalMenu)) && (await isVisible(dialog)));
  await shot('consumer-modal');
  await dialog.getByRole('button', { name: '取消', exact: true }).click();
  let closed = false;
  closed = await waitFor(async () => !(await isVisible(dialog)), { timeout: 4000 });
  check('对话框关闭', closed);
  await page.waitForTimeout(300);
}

if (inScope('palette')) {
  await page.getByRole('button', { name: '打开命令面板', exact: true }).click();
  await page.waitForTimeout(500);
  const palette = page.getByRole('dialog', { name: '示例命令面板', exact: true });
  const placeholder = await palette.locator('input').getAttribute('placeholder');
  check('命令面板的默认占位符是中文', placeholder === '输入命令或搜索…', placeholder);
  await palette.locator('input').fill('zzz');
  await page.waitForTimeout(300);
  check('命令面板的空状态是中文', /没有匹配的结果/.test(await page.locator('body').innerText()));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}

if (inScope('grid')) {
  const grid = page.getByRole('grid', { name: '客户账户' });
  check('表格渲染出行', (await grid.getByRole('gridcell').count()) >= 6, `cells: ${await grid.getByRole('gridcell').count()}`);
  const firstCell = grid.getByRole('gridcell').nth(1);
  await firstCell.dblclick();
  await page.waitForTimeout(500);
  const editor = grid.locator('input:not([type="checkbox"])').first();
  check('双击单元格进入编辑', await isVisible(editor));
  await editor.fill('恒远科技（改）');
  await editor.press('Enter');
  await page.waitForTimeout(500);
  const note = await page.locator('#grid-note').innerText();
  check('表格编辑经 @data-change 回到宿主', /恒远科技（改）/.test(note), note.slice(0, 100));
}

if (inScope('original')) {
  const original = page.locator('#original');
  const note = async () => (await page.locator('#original-note').innerText()).replace(/\s+/g, ' ');
  const chart = page.locator('#revenue-card');
  const figureBefore = (await chart.locator('header p.text-title-1-medium').first().innerText()).trim();
  const chartStyle = await chart.evaluate((el) => {
    const s = getComputedStyle(el);
    return { radius: s.borderRadius, bg: s.backgroundColor, gap: s.gap };
  });
  await chart.getByRole('button', { name: '每周', exact: true }).click();
  await page.waitForTimeout(900);
  check(
    '原创图表卡：外壳样式来自发布 CSS，周期切换换数字',
    /^¥[\d,]+$/.test(figureBefore) && chartStyle.radius === '16px' && chartStyle.bg !== 'rgba(0, 0, 0, 0)' && chartStyle.gap === '16px' && (await chart.locator('header p.text-title-1-medium').first().innerText()).trim() !== figureBefore,
    `${figureBefore} → ${(await chart.locator('header p.text-title-1-medium').first().innerText()).trim()} · ${JSON.stringify(chartStyle)}`,
  );
  check('原创图表卡：线和渐变面积都在', (await chart.locator('path.mei-chart-draw').count()) === 1 && (await chart.locator('linearGradient').count()) === 1);

  const records = original.getByRole('table', { name: '客户' });
  const countText = async () => (await original.locator('p', { hasText: /\d+\s*\S*客户$/ }).first().innerText()).trim();
  const before = await countText();
  await original.getByRole('button', { name: '全部价位', exact: true }).click();
  await page.waitForTimeout(500);
  const filterMenu = page.locator('[role="dialog"]').filter({ hasText: '¥1,000 以下' }).first();
  const filterItemStyle = await filterMenu.getByRole('button', { name: '¥1,000 以下' }).evaluate((el) => {
    const s = getComputedStyle(el);
    return { bg: s.backgroundColor, fontSize: s.fontSize, border: s.borderTopWidth };
  });
  check('原创记录表：过滤器菜单传送出去，菜单项不被宿主 button 规则带偏', (await isVisible(filterMenu)) && filterItemStyle.bg !== 'rgb(239, 68, 68)' && filterItemStyle.fontSize !== '24px' && filterItemStyle.border !== '3px', JSON.stringify(filterItemStyle));
  await filterMenu.getByRole('button', { name: '¥1,000 以下' }).click();
  await page.waitForTimeout(500);
  check('原创记录表：过滤后计数变化', /^共\s*1\s/.test(await countText()) && (await countText()) !== before, `${before} → ${await countText()}`);
  await original.getByRole('button', { name: '全部价位', exact: true }).click();
  await page.waitForTimeout(500);
  await page.locator('[role="dialog"]').filter({ hasText: '¥1,000 以下' }).first().getByRole('button', { name: '全部价位', exact: true }).click();
  await page.waitForTimeout(500);
  await records.getByRole('button', { name: '消费金额', exact: true }).click();
  await page.waitForTimeout(500);
  const firstSpent = (await records.locator('tbody tr').first().innerText()).replace(/\s+/g, ' ');
  await records.getByRole('button', { name: '消费金额', exact: true }).click();
  await page.waitForTimeout(500);
  const firstSpentAgain = (await records.locator('tbody tr').first().innerText()).replace(/\s+/g, ' ');
  check('原创记录表：数字列按大小排序', /远航物流/.test(firstSpent) && /风筝工作室/.test(firstSpentAgain), `${firstSpent.slice(0, 40)} → ${firstSpentAgain.slice(0, 40)}`);
  await records.getByRole('button', { name: '消费金额', exact: true }).click();
  await page.waitForTimeout(500);
  await records.locator('tbody tr').first().getByRole('checkbox').locator('xpath=ancestor::label[1]').click();
  await records.locator('tbody tr').first().getByRole('button', { name: '编辑', exact: true }).click();
  await page.waitForTimeout(400);
  check('原创记录表：行选择与行操作回到宿主', /选中 1 行/.test(await note()) && /最近一行=远航物流/.test(await note()), await note());

  const boardNote = /看板 2\/1/.test(await note());
  await original.locator('[role="list"][aria-label="Board"] [data-card], [role="list"][aria-label="看板"] [data-card]').first().focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  check('原创看板：键盘移动卡片，新顺序回到宿主', boardNote && /看板 1\/2/.test(await note()), await note());

  const composer = original.locator('#composer-panel [role="textbox"]').first();
  await composer.click();
  await page.keyboard.type('发布');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  check('原创编辑器：回车提交回到宿主', /编辑器=发布/.test(await note()), await note());

  const avatarStyle = await original.locator('.mei-agent-avatar').first().evaluate((el) => ({ position: getComputedStyle(el).position, filters: el.querySelectorAll('svg filter').length, size: Math.round(el.getBoundingClientRect().width) }));
  check('原创头像：样式与纸纹滤镜来自安装包', avatarStyle.position === 'relative' && avatarStyle.filters >= 1 && Math.abs(avatarStyle.size - 48) <= 1, JSON.stringify(avatarStyle));
  await waitFor(() => page.locator('#original-note').evaluate((el) => /进度完成/.test(el.textContent ?? '')), { timeout: 15000 }).catch(() => {});
  check('原创进度：走完后通知宿主', /进度完成/.test(await note()), await note());
  await original.scrollIntoViewIfNeeded();
  await shot('consumer-original');
}

if (inScope('ported')) {
  const ported = page.locator('#ported');
  await ported.scrollIntoViewIfNeeded();
  await ported.getByLabel('表单邮箱').fill('mei@example.com');
  await ported.getByRole('button', { name: '提交具名表单' }).click();
  await page.waitForTimeout(300);
  const namedNote = await ported.locator('#named-note').innerText();
  // `name` 是 FieldProps 里的 prop：不落到 <input> 上，非受控表单提交出来的 FormData 就是空的
  check('表单字段的 name 落在输入框上：提交带出 email', /"email":"mei@example\.com"/.test(namedNote), namedNote);

  await ported.getByRole('button', { name: /^模型/ }).click();
  await page.waitForTimeout(500);
  const pickerDialog = page.getByRole('dialog').filter({ hasText: /⌘ ?K|Ctrl ?K/ }).first();
  check('模型选择器：标题旁有快速搜索提示（⌘K / Ctrl K）', await isVisible(pickerDialog));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);

  const folded = await ported.locator('.mei-agent-avatar').evaluate((el) => ({
    look: el.getAttribute('data-look-at'),
    edges: [...el.querySelectorAll('.mei-agent-avatar-edge')].map((node) => node.getAttribute('transform')),
  }));
  check('头像 config：slender 折法、深度 15 的两张底纸', folded.look === 'center' && folded.edges.length === 2 && folded.edges[0].startsWith('translate(1.13 10.13)'), JSON.stringify(folded));

  const cards = ported.locator('.island-row.items-start');
  const patient = cards.locator(':scope > *').first();
  const patientStyle = await patient.evaluate((el) => {
    const row = el.querySelector('.bg-background-inner-default');
    return {
      height: Math.round(el.getBoundingClientRect().height),
      gap: getComputedStyle(el).gap,
      radius: getComputedStyle(el).borderRadius,
      rows: el.querySelectorAll('.bg-background-inner-default').length,
      rowBg: row ? getComputedStyle(row).backgroundColor : '',
      copy: el.innerText.replace(/\s+/g, ' ').slice(0, 60),
    };
  });
  check('病人卡：330 高、15px 间距、20px 圆角、四行内层底色来自安装包', patientStyle.height === 330 && patientStyle.gap === '15px' && patientStyle.radius === '20px' && patientStyle.rows === 4 && patientStyle.rowBg !== 'rgba(0, 0, 0, 0)', JSON.stringify(patientStyle));
  const alerts = cards.locator(':scope > *').nth(1);
  await page.waitForTimeout(500);
  const alertsInfo = await alerts.evaluate((el) => {
    const feed = el.querySelector('.overflow-y-auto');
    const row = feed.firstElementChild;
    const circle = row.querySelector('.rounded-full');
    return {
      copy: el.innerText.replace(/\s+/g, ' ').slice(0, 80),
      rows: feed.children.length,
      shift: feed.style.getPropertyValue('--mei-alert-in'),
      transition: getComputedStyle(row).transitionProperty,
      date: row.querySelector('span.absolute').textContent.trim(),
      circleBg: circle ? getComputedStyle(circle).backgroundColor : '',
    };
  });
  check(
    '提醒流：本周 12 条、六行、滑动变量与过渡来自安装包，日期是中文格式',
    /12/.test(alertsInfo.copy) && alertsInfo.rows === 6 && alertsInfo.shift === '-12px' && /opacity/.test(alertsInfo.transition) && /\d+月\s*\d+日?/.test(alertsInfo.date) && alertsInfo.circleBg === 'oklch(0.586 0.253 17.585)',
    JSON.stringify(alertsInfo),
  );

  const shell = ported.locator('.island-shell');
  const shellInfo = await shell.evaluate((el) => ({
    height: Math.round(el.getBoundingClientRect().height),
    links: el.querySelectorAll('a').length,
    heading: el.querySelector('h1')?.textContent?.trim() ?? '',
  }));
  check(
    '起步外壳：contained 760 高、侧栏五个入口、标题、默认操作区',
    shellInfo.height === 760 && shellInfo.links >= 5 && shellInfo.heading === '验证外壳' && (await shell.getByRole('button', { name: /工单/ }).count()) === 1 && (await shell.getByRole('button', { name: /^通知/ }).count()) === 1,
    JSON.stringify(shellInfo),
  );
  await shot('consumer-ported');
}

if (inScope('dark')) {
  // MeiThemeToggle 的根就是 <label>（它不透传 id），点它即切换
  const toggle = page.locator('#iso .island-bar label');
  await toggle.click();
  await page.waitForTimeout(1300);
  check('不受控的 MeiThemeToggle 切到暗色（html.dark）', await page.evaluate(() => document.documentElement.classList.contains('dark')));
  const hostBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check('暗色不影响岛外的 body', hostBg === 'rgb(255, 247, 237)', hostBg);
  const isoScheme = await page.evaluate(() => getComputedStyle(document.querySelector('#iso')).colorScheme);
  check('不传 theme 的岛跟随宿主变暗', isoScheme === 'dark', isoScheme);
  await shot('consumer-dark');
  await toggle.click();
  await page.waitForTimeout(1300);
  check('再切回浅色', !(await page.evaluate(() => document.documentElement.classList.contains('dark'))));
}

/* ====================================================== 接入场景：主题 */

if (inScope('forced-light')) {
  const lightText = await computed('#forced-light-text', ['color']);
  // 让宿主变暗（直接改 <html>，模拟宿主自己的主题机制）
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.waitForTimeout(300);
  const scheme = await page.evaluate(() => getComputedStyle(document.querySelector('#forced-light')).colorScheme);
  check('暗色宿主里的 theme="light" 岛：color-scheme 是 light', scheme === 'light', scheme);
  const darkText = await computed('#forced-light-text', ['color']);
  check('暗色宿主里的 theme="light" 岛：文字色不变（浅色令牌）', lightText.color === darkText.color, `${lightText.color} → ${darkText.color}`);
  // 主按钮的底色是渐变（background-image），取渐变里的强调色
  const accent = await computed('#forced-light-primary', ['background-image']);
  check('主题变量到得了岛内：主按钮的渐变是 #3F54E2', /63, 84, 226/.test(accent['background-image']), accent['background-image'].slice(0, 80));

  // 字体继承
  const fonts = await page.evaluate(() => ({
    body: getComputedStyle(document.body).fontFamily,
    button: getComputedStyle(document.querySelector('#forced-light-primary')).fontFamily,
    island: getComputedStyle(document.querySelector('#iso-primary')).fontFamily,
  }));
  check('font="inherit"：岛内按钮的字体等于宿主的', fonts.button === fonts.body && fonts.button !== fonts.island, `${fonts.button} | 岛默认 ${fonts.island}`);

  // 从浅色岛里打开的下拉
  await page.getByRole('button', { name: '浅色岛的操作', exact: true }).click();
  await page.waitForTimeout(500);
  const lightMenu = menu('浅色岛的操作菜单');
  const lightMenuInfo = await info(lightMenu, (el) => {
    // 可访问名在面板里的 dialog 元素上；岛的类与 data 属性在传送根（最近的 .mei-ui）上
    const root = el.closest('.mei-ui');
    const s = getComputedStyle(root);
    return { theme: root.getAttribute('data-mei-theme'), hasClass: root.classList.contains('mei-theme-x'), accent: root.style.getPropertyValue('--mei-color-accent-500'), scheme: s.colorScheme, dark: root.classList.contains('dark'), font: root.getAttribute('data-mei-font') };
  }).catch((error) => ({ error: String(error).slice(0, 120) }));
  check(
    '浅色岛传送出去的下拉：带 data-mei-theme="light"、主题类、主题变量，color-scheme 仍是 light',
    lightMenuInfo?.theme === 'light' && lightMenuInfo?.hasClass && lightMenuInfo?.accent === '#3F54E2' && lightMenuInfo?.scheme === 'light' && !lightMenuInfo?.dark,
    JSON.stringify(lightMenuInfo),
  );
  const menuItemFont = await info(lightMenu.getByRole('button', { name: '甲' }), (el) => getComputedStyle(el).fontFamily);
  check('font="inherit"：传送出去的浮层也用宿主字体', menuItemFont === fonts.body, `${menuItemFont} | 宿主 ${fonts.body}`);
  await shot('consumer-forced-light-menu');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);

  // 对话框（可访问名来自标题）
  await page.getByRole('button', { name: '浅色岛的对话框', exact: true }).click();
  await page.waitForTimeout(900);
  const lightDialog = page.getByRole('dialog').filter({ hasText: '暗色宿主里也应该保持浅色' });
  const lightDialogInfo = await info(lightDialog, (el) => {
    const root = el.closest('.mei-island');
    const s = getComputedStyle(root);
    return { theme: root.getAttribute('data-mei-theme'), hasClass: root.classList.contains('mei-theme-x'), scheme: s.colorScheme, accent: getComputedStyle(document.querySelector('#forced-light-modal-primary')).backgroundImage };
  }).catch((error) => ({ error: String(error).slice(0, 120) }));
  check('浅色岛传送出去的对话框：浅色，主按钮的渐变也是 #3F54E2', lightDialogInfo?.theme === 'light' && lightDialogInfo?.scheme === 'light' && /63, 84, 226/.test(lightDialogInfo?.accent), JSON.stringify(lightDialogInfo));
  await shot('consumer-forced-light-dialog');
  await page.locator('#forced-light-close').click();
  await waitFor(async () => !(await isVisible(lightDialog)), { timeout: 4000 });

  // 提示
  await page.getByRole('button', { name: '浅色岛里的提示', exact: true }).hover();
  await page.waitForTimeout(600);
  const tooltip = page.getByText('浅色岛传送出去的提示', { exact: true });
  const tooltipInfo = await info(tooltip, (el) => {
    let node = el;
    while (node && !node.classList.contains('mei-ui')) node = node.parentElement;
    const s = getComputedStyle(node);
    return { theme: node.getAttribute('data-mei-theme'), scheme: s.colorScheme, hasClass: node.classList.contains('mei-theme-x'), zIndex: s.zIndex };
  }).catch((error) => ({ error: String(error).slice(0, 120) }));
  check('浅色岛传送出去的 tooltip：浅色，层级 100 + 20 = 120', tooltipInfo?.theme === 'light' && tooltipInfo?.scheme === 'light' && tooltipInfo?.hasClass && tooltipInfo?.zIndex === '120', JSON.stringify(tooltipInfo));
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.waitForTimeout(200);
}

if (inScope('forced-dark')) {
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  const scheme = await page.evaluate(() => getComputedStyle(document.querySelector('#forced-dark')).colorScheme);
  check('浅色宿主里的 theme="dark" 岛：color-scheme 是 dark', scheme === 'dark', scheme);
  await page.getByRole('button', { name: '深色岛的操作', exact: true }).click();
  await page.waitForTimeout(500);
  const darkMenu = await info(menu('深色岛的操作菜单'), (el) => {
    const root = el.closest('.mei-ui');
    return { theme: root.getAttribute('data-mei-theme'), dark: root.classList.contains('dark'), scheme: getComputedStyle(root).colorScheme };
  });
  check('深色岛传送出去的下拉也是暗色', darkMenu?.theme === 'dark' && darkMenu?.dark && darkMenu?.scheme === 'dark', JSON.stringify(darkMenu));
  await shot('consumer-forced-dark-menu');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}

if (inScope('managed')) {
  const before = await page.evaluate(() => ({ cls: document.documentElement.className, stored: localStorage.getItem('mei-ui:theme') }));
  await page.locator('#managed .island-bar label').click();
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => ({ cls: document.documentElement.className, stored: localStorage.getItem('mei-ui:theme'), styleTag: Boolean(document.getElementById('mei-ui-theme-transition-style')), transitioning: document.documentElement.classList.contains('mei-theme-transitioning'), note: document.querySelector('#managed-note')?.textContent?.replace(/\s+/g, ' ') }));
  check('受控开关点击后不改 <html> 的 class', after.cls === before.cls, `${before.cls} → ${after.cls}`);
  check('受控开关点击后不写 mei-ui:theme', after.stored === before.stored, `${before.stored} → ${after.stored}`);
  check('受控开关点击后 <head> 里没有转场样式', after.styleTag === false && after.transitioning === false);
  check('受控开关只上报事件（change 与 update:modelValue）', /收到 1 次点击/.test(after.note ?? ''), after.note);
}

if (inScope('portal-target')) {
  const win = page.locator('#win');
  await win.scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: '容器里的下拉', exact: true }).click();
  await page.waitForTimeout(500);
  const targetMenu = menu('容器里的菜单');
  check('portal="#win"：下拉渲染在 #win 里', (await targetMenu.count()) === 1 && (await info(targetMenu, (el) => Boolean(el.closest('#win')))));
  await targetMenu.getByRole('button', { name: '容器里的菜单项' }).click().catch(() => {});
  await page.waitForTimeout(500);
  check('portal="#win"：选菜单项后关闭', !(await isVisible(targetMenu)));

  await page.getByRole('button', { name: '容器里的对话框', exact: true }).click();
  await page.waitForTimeout(900);
  const targetDialog = page.getByRole('dialog').filter({ hasText: '遮罩只盖住容器' });
  check('portal="#win"：对话框渲染在 #win 里', (await info(targetDialog, (el) => Boolean(el.closest('#win')))));
  const rects = await page.evaluate(() => {
    const overlay = document.querySelector('#win .mei-island')?.getBoundingClientRect() ?? null;
    const win = document.querySelector('#win').getBoundingClientRect();
    return { overlay: overlay ? [Math.round(overlay.top), Math.round(overlay.height)] : null, win: [Math.round(win.top), Math.round(win.height)] };
  });
  // 遮罩按容器的 padding box 定位，容器 1px 的边框不算在内：允许 2px 误差
  check('容器里的对话框：遮罩只盖住容器，不盖整页', rects.overlay !== null && Math.abs(rects.overlay[0] - rects.win[0]) <= 2 && Math.abs(rects.overlay[1] - rects.win[1]) <= 2, JSON.stringify(rects));
  const hostState = await page.evaluate(() => ({ hidden: document.querySelector('#host-button').closest('[aria-hidden="true"]') !== null, bodyPointer: getComputedStyle(document.body).pointerEvents }));
  check('modal=false：宿主其余部分不被 aria-hidden、不被禁点', hostState.hidden === false && hostState.bodyPointer !== 'none', JSON.stringify(hostState));
  await page.locator('#host-button').click();
  await page.waitForTimeout(200);
  check('modal=false：岛外的宿主按钮可点击', /宿主按钮点于/.test(await page.locator('#host-note').innerText()));
  check('isDismissable=false：点岛外不关闭', await isVisible(targetDialog));
  await shot('consumer-portal-target');
  // 头部的关闭按钮（MeiModalHeader 自带，默认文案"关闭"）在 DOM 里排在页脚按钮前面，取第一个
  await targetDialog.getByRole('button', { name: '关闭', exact: true }).first().click().catch(() => {});
  await waitFor(async () => !(await isVisible(targetDialog)), { timeout: 4000 });
  check('对话框里的"关闭"关掉它', !(await isVisible(targetDialog)));
}

if (inScope('in-place')) {
  const root = page.locator('#inplace-root');
  await root.scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: '就地渲染的下拉', exact: true }).click();
  await page.waitForTimeout(500);
  const inPlaceMenu = menu('就地渲染的菜单');
  check(':portal="false"：下拉渲染在岛的 DOM 里面', (await info(inPlaceMenu, (el) => Boolean(el.closest('#inplace-root')))));
  await shot('consumer-inplace-menu');
  await inPlaceMenu.getByRole('button', { name: '就地渲染的菜单项' }).click().catch(() => {});
  await page.waitForTimeout(500);
  check(':portal="false"：选菜单项后关闭', !(await isVisible(inPlaceMenu)));

  await page.getByRole('button', { name: '就地渲染的对话框', exact: true }).click();
  await page.waitForTimeout(900);
  const inPlaceDialog = page.getByRole('dialog').filter({ hasText: '就地渲染的对话框' });
  check(':portal="false"：对话框渲染在岛的 DOM 里面', (await info(inPlaceDialog, (el) => Boolean(el.closest('#inplace-root')))));
  await page.locator('#host-button').click();
  await page.waitForTimeout(200);
  check(':portal="false" + modal=false：宿主按钮可点击', /宿主按钮点于/.test(await page.locator('#host-note').innerText()));
  // isDismissable 默认 true：岛外的按下算"点外面"，按钮照常触发，对话框随之关闭
  await waitFor(async () => !(await isVisible(inPlaceDialog)), { timeout: 4000 });
  check('isDismissable 默认：点岛外关闭对话框', !(await isVisible(inPlaceDialog)));
}

if (inScope('host-window')) {
  await page.locator('#toggle-window').click();
  await page.waitForTimeout(300);
  const win = page.locator('#host-window');
  const windowZ = await win.evaluate((el) => getComputedStyle(el).zIndex);
  check('宿主浮窗的层级是 1400', windowZ === '1400', windowZ);

  await page.getByRole('button', { name: '浮窗里的下拉', exact: true }).click();
  await page.waitForTimeout(500);
  const windowMenu = menu('浮窗里的菜单');
  const menuInfo = await info(windowMenu, (el) => {
    const root = el.closest('.mei-ui');
    const s = getComputedStyle(root);
    const item = el.querySelector('button');
    const r = item.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { zIndex: s.zIndex, inside: Boolean(el.closest('#host-window')), itemHits: Boolean(hit && item.contains(hit)), theme: root.getAttribute('data-mei-theme'), accent: root.style.getPropertyValue('--mei-color-accent-500') };
  });
  check('浮窗里的下拉：层级 2000 + 10，在浮窗之上、点得到', Number(menuInfo?.zIndex) > 1448 && menuInfo?.itemHits, JSON.stringify(menuInfo));
  check('浮窗里的下拉：就地渲染、仍是浅色、带着主题变量', menuInfo?.inside && menuInfo?.theme === 'light' && menuInfo?.accent === '#3F54E2');
  await shot('consumer-host-window-menu');
  // 键盘：MeiDropdown 是弹层式下拉（role="dialog"，项是按钮），打开后面板拿焦点，Tab 到第一项、回车选择
  const firstWindowItem = windowMenu.locator('button').first();
  check('浮窗里的下拉：打开后焦点在面板里', await info(windowMenu, (el) => el.contains(document.activeElement)));
  await page.keyboard.press('Tab');
  check('浮窗里的下拉：Tab 到第一项', await info(firstWindowItem, (el) => el === document.activeElement));
  await page.keyboard.press('Enter');
  await waitFor(async () => !(await isVisible(windowMenu)), { timeout: 4000 });
  check('浮窗里的下拉：回车选择后关闭', !(await isVisible(windowMenu)));

  await page.getByRole('button', { name: '浮窗里的提示', exact: true }).hover();
  await page.waitForTimeout(600);
  const windowTooltip = page.getByText('浮窗里的提示内容', { exact: true });
  const tooltipInfo = await info(windowTooltip, (el) => {
    let node = el;
    while (node && !node.classList.contains('mei-ui')) node = node.parentElement;
    return { zIndex: getComputedStyle(node).zIndex, inside: Boolean(node.closest('#host-window')), theme: node.getAttribute('data-mei-theme') };
  }).catch((error) => ({ error: String(error).slice(0, 120) }));
  check('浮窗里的 tooltip：层级 2000 + 20，在浮窗之上', Number(tooltipInfo?.zIndex) > 1448 && tooltipInfo?.inside && tooltipInfo?.theme === 'light', JSON.stringify(tooltipInfo));
  await page.mouse.move(0, 0);

  await page.getByRole('button', { name: '浮窗里的对话框', exact: true }).click();
  await page.waitForTimeout(900);
  // 宿主浮窗自己也是 role="dialog"，按无障碍名称精确匹配
  const windowDialog = page.getByRole('dialog', { name: '浮窗里的对话框', exact: true });
  const dialogInfo = await info(windowDialog, (el) => {
    const root = el.closest('.mei-island');
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return { zIndex: getComputedStyle(root).zIndex, inside: Boolean(el.closest('#host-window')), hits: Boolean(hit && el.contains(hit)), win: document.querySelector('#host-window').getBoundingClientRect().toJSON(), overlay: root.getBoundingClientRect().toJSON() };
  });
  check('浮窗里的对话框：层级 2000，在浮窗之上、点得到', Number(dialogInfo?.zIndex) > 1448 && dialogInfo?.hits, JSON.stringify({ z: dialogInfo?.zIndex, hits: dialogInfo?.hits }));
  check('浮窗里的对话框：遮罩只盖住浮窗', dialogInfo?.inside && Math.abs(dialogInfo?.overlay?.height - dialogInfo?.win?.height) < 60, JSON.stringify({ win: dialogInfo?.win?.height, overlay: dialogInfo?.overlay?.height }));
  const hostLive = await page.evaluate(() => ({ hidden: document.querySelector('#host-bar').closest('[aria-hidden="true"]') !== null || document.querySelector('#host-bar').getAttribute('aria-hidden') === 'true', barHits: (() => { const r = document.querySelector('#window-host-button').getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return Boolean(hit && document.querySelector('#window-host-button').contains(hit)); })() }));
  check('modal=false：对话框打开期间宿主不被 aria-hidden，浮窗工具条的按钮点得到', hostLive.hidden === false && hostLive.barHits, JSON.stringify(hostLive));

  // Esc 只关最上层：对话框里的下拉
  await windowDialog.getByRole('button', { name: '对话框里的下拉' }).click().catch(() => {});
  await page.waitForTimeout(600);
  const nested = menu('浮窗对话框里的菜单');
  check('浮窗对话框里的下拉打开', await isVisible(nested));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  check('Esc 只关最上层：下拉关了，对话框还开着', !(await isVisible(nested)) && (await isVisible(windowDialog)));
  await shot('consumer-host-window-dialog');
  await page.keyboard.press('Escape');
  await waitFor(async () => !(await isVisible(windowDialog)), { timeout: 4000 });
  check('再按 Esc 关掉对话框', !(await isVisible(windowDialog)));

  // 非模态抽屉：placement=end 的面板贴在浮窗右侧——遮罩层得是 flex 容器，否则面板落在左边
  await page.getByRole('button', { name: '浮窗里的抽屉', exact: true }).click();
  await page.waitForTimeout(900);
  const windowDrawer = page.getByRole('dialog', { name: '浮窗里的抽屉', exact: true });
  const drawerInfo = await info(windowDrawer, (el) => {
    const r = el.getBoundingClientRect();
    const win = document.querySelector('#host-window').getBoundingClientRect();
    return { inside: Boolean(el.closest('#host-window')), width: Math.round(r.width), gapRight: Math.round(win.right - r.right), gapLeft: Math.round(r.left - win.left) };
  });
  check('浮窗里的抽屉：placement=end 贴在浮窗右侧（遮罩是 flex 容器）', drawerInfo?.inside && (drawerInfo?.width ?? 0) > 100 && Math.abs(drawerInfo?.gapRight ?? 999) < 48 && (drawerInfo?.gapLeft ?? 0) > 100, JSON.stringify(drawerInfo));
  await shot('consumer-host-window-drawer');
  await page.keyboard.press('Escape');
  await waitFor(async () => !(await isVisible(windowDrawer)), { timeout: 4000 });
  check('Esc 关掉抽屉', !(await isVisible(windowDrawer)));
  await page.locator('#toggle-window').click();
}

if (inScope('container')) {
  const host = page.locator('#host-resizable');
  await host.scrollIntoViewIfNeeded();
  // 宿主最宽 100%：视口要放得下 1320px。容器查询量的是 @container 元素的内容宽度（去掉它自己的 p-3），
  // 所以 @7xl（80rem = 1280px）在元素 1304px 宽时才成立
  await page.setViewportSize({ width: 1600, height: 900 });
  const sidebar = page.locator('#container-chat > aside').first();
  const rail = page.locator('#container-chat aside[aria-label="聊天历史"]').first();
  const shown = async (locator) => locator.evaluate((el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0).catch(() => false);
  await host.evaluate((el) => (el.style.width = '800px'));
  await page.waitForTimeout(400);
  check('容器 800px：侧栏收起', !(await shown(sidebar)), `${await info(sidebar, (el) => getComputedStyle(el).display)}`);
  await host.evaluate((el) => (el.style.width = '1100px'));
  await page.waitForTimeout(400);
  check('容器 1100px：侧栏出现', await shown(sidebar));
  check('容器 1100px：历史栏还收着', !(await shown(rail)));
  await host.evaluate((el) => (el.style.width = '1300px'));
  await page.waitForTimeout(400);
  check('容器 1300px（内容宽 1276px，未到 @7xl）：历史栏还收着', !(await shown(rail)));
  await host.evaluate((el) => (el.style.width = '1320px'));
  await page.waitForTimeout(400);
  check('容器 1320px（内容宽 ≥ 1280px）：历史栏出现', await shown(rail));
  await shot('consumer-container-chat');
  await page.setViewportSize({ width: 1280, height: 900 });
}

if (inScope('custom-backend')) {
  const chat = page.locator('#custom-chat');
  await chat.scrollIntoViewIfNeeded();
  const field = chat.locator('textarea').first();
  await field.fill('介绍一下');
  await field.press('Enter');
  const sawReasoning = await waitFor(() => chat.getByText('思考过程', { exact: true }).first().isVisible().then(() => chat.locator('p').filter({ hasText: '先理解问题' }).first().isVisible()).catch(() => false), { timeout: 4000 });
  check('自定义后端：思考过程流式出现', sawReasoning);
  const sawRunning = await waitFor(() => chat.getByText('运行中', { exact: true }).first().isVisible().catch(() => false), { timeout: 4000 });
  check('自定义后端：工具调用卡片出现（运行中）', sawRunning);
  const sawComplete = await waitFor(() => chat.getByText('已完成', { exact: true }).first().isVisible().catch(() => false), { timeout: 4000 });
  check('自定义后端：工具调用完成后状态更新', sawComplete);
  const streaming = await waitFor(async () => /这是自定义/.test((await chat.innerText()) ?? ''), { timeout: 5000 });
  check('自定义后端：正文逐字流式出现', streaming);
  await shot('consumer-custom-backend');
  await chat.getByRole('button', { name: '停止生成' }).click();
  await page.waitForTimeout(400);
  const stoppedText = (await chat.innerText()) ?? '';
  check('自定义后端：停止后正文停在半路', (await chat.getByRole('button', { name: '发送消息' }).count()) === 1 && !stoppedText.includes('每一个分片都会实时出现在界面上'), stoppedText.replace(/\s+/g, ' ').slice(-60));
  const hiddenParts = { aside: await chat.locator('aside').count(), share: await chat.getByRole('button', { name: '分享对话' }).count(), exportThreads: await chat.getByRole('button', { name: /^导出/ }).count() };
  check('全部关掉后只剩会话列和输入区（没有侧栏、历史栏、建议词、导出）', hiddenParts.aside === 0 && hiddenParts.share === 0 && hiddenParts.exportThreads === 0, JSON.stringify(hiddenParts));
}

if (inScope('parts')) {
  const parts = page.locator('#parts');
  await parts.scrollIntoViewIfNeeded();
  const text = (await parts.innerText()).replace(/\s+/g, ' ');
  check('消息分片：思考过程、工具卡（带工具名映射）、状态都在', /思考过程/.test(text) && /查阅文档/.test(text) && /已完成/.test(text), text.slice(0, 120));
  const markdown = await page.locator('#rich-markdown').evaluate((el) => ({ strong: el.querySelectorAll('strong').length, code: el.querySelectorAll('code').length, paragraphs: el.querySelectorAll('p').length }));
  check('Markdown 插槽：正文经插槽渲染（加粗、行内代码、两段）', markdown.strong === 1 && markdown.code === 1 && markdown.paragraphs === 2, JSON.stringify(markdown));
  check('只传 text 的旧用法不变', /只传 text 的旧用法。/.test(text));
  // 思考过程折叠后可以展开
  await parts.getByRole('button', { name: /思考过程/ }).click();
  await page.waitForTimeout(200);
  check('思考过程可展开', await parts.getByText('用户要一句话介绍 MeiUI', { exact: false }).first().isVisible());
  await parts.getByRole('button', { name: /查阅文档/ }).click();
  await page.waitForTimeout(200);
  check('工具卡的输入输出可展开', await parts.getByText('页数', { exact: false }).first().isVisible());
  await shot('consumer-parts');
}

if (inScope('attachments')) {
  const area = page.locator('#attachments');
  await area.scrollIntoViewIfNeeded();
  const composer = page.locator('#attachment-composer');
  await composer.locator('input[type="file"]').setInputFiles({ name: '示意图.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') });
  await page.waitForTimeout(350);
  const tile = composer.locator('li').first();
  check('附件：上传中出现预览与进度环', (await tile.count()) === 1 && (await tile.locator('[style*="conic-gradient"]').count()) === 1);
  await shot('consumer-attachment-uploading');
  const done = await waitFor(async () => (await tile.locator('[style*="conic-gradient"]').count()) === 0, { timeout: 4000 });
  check('附件：上传完成后进度环消失', done && (await tile.count()) === 1);
  const field = composer.locator('textarea');
  await field.fill('你好');
  await field.press('Enter');
  await page.waitForTimeout(300);
  const payload = await page.locator('#attachment-note').innerText();
  check('附件：提交载荷带纯文本和已上传的文件，附件随之清空', /text="你好"/.test(payload) && /files=1/.test(payload) && (await composer.locator('li').count()) === 0, payload.replace(/\s+/g, ' '));
  await composer.locator('input[type="file"]').setInputFiles({ name: '另一张.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') });
  await waitFor(async () => (await composer.locator('li').count()) === 1, { timeout: 2000 });
  await composer.getByRole('button', { name: /^移除/ }).click();
  await page.waitForTimeout(200);
  check('附件：可以移除', (await composer.locator('li').count()) === 0);
  check('show-status=false：没有状态行', (await composer.getByText('新对话', { exact: true }).count()) === 0 && (await composer.getByText('未配置', { exact: true }).count()) === 0);
}

if (inScope('copy')) {
  const formatting = await page.locator('#formatting').innerText();
  check(
    '格式化走中文习惯：货币、千分位、百分比、日期、月份、相对时间、字节',
    ['¥1,234.50', '1,234,568', '8.6%', '2026年11月29日', '11月', '3分钟前', '12 KB'].every((part) => formatting.includes(part)),
    formatting.replace(/\s+/g, ' '),
  );
  // 默认的岛（#iso）里，宿主只写了中文；出现英文只能是库自己的默认文案。判定与 `pnpm check:copy` 同一套规则（品牌、按键名、带 @ 的标识符不算）
  const english = await page.evaluate(
    ({ source, allowed }) => {
      const words = (text) => new Function('ALLOWED', `return ${source}`)(new Set(allowed))(text);
      const root = document.querySelector('#iso');
    const found = new Set();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest('code, pre, [aria-hidden="true"], input, textarea, svg, script, style')) continue;
      for (const word of words(node.textContent ?? '')) found.add(`${word}（文字）`);
    }
    for (const el of root.querySelectorAll('[aria-label], [title], [placeholder]')) {
      for (const attribute of ['aria-label', 'title', 'placeholder']) {
        for (const word of words(el.getAttribute(attribute) ?? '')) found.add(`${word}（${attribute}）`);
      }
    }
    return [...found].slice(0, 20);
  },
  { source: englishWords.toString(), allowed: [...ALLOWED] },
  );
  check('zh-CN：默认岛里的可见文字、读屏文案、占位符没有英文界面文案', english.length === 0, english.join('、') || '（无）');
}

if (inScope('chat-demo')) {
  const chat = page.locator('#iso-chat');
  await chat.scrollIntoViewIfNeeded();
  requests.length = 0;
  await chat.getByRole('button', { name: '介绍一下这个模板能做什么' }).click();
  const answered = await waitFor(async () => /MeiUI 的聊天模板/.test((await chat.textContent()) ?? ''), { timeout: 25000 });
  check('聊天模板（演示模式）在库外流式回答：思考过程、工具调用、正文', answered && /查询文档/.test((await chat.innerText()) ?? ''), (await chat.innerText()).replace(/\s+/g, ' ').slice(-80));
  check('persist=false：不写 localStorage、不发探测请求', (await page.evaluate(() => localStorage.getItem('mei-ui:agent-chat-threads'))) === null && !requests.some((url) => url.includes('/api/chat')), `${requests.length} 个请求`);
  await shot('consumer-chat');
}

if (inScope('trim')) {
  await page.locator('#trim-panel').scrollIntoViewIfNeeded();

  // F3：输入区的权限菜单、模型菜单里的思考强度可以单独关掉
  check('F3：show-permission=false 时输入区没有权限菜单', (await page.locator('#trim-panel').getByRole('button', { name: /权限/ }).count()) === 0);
  // MeiModelPicker 把属性透传给触发按钮，id 就落在按钮上
  await page.locator('#trim-model').click();
  await page.waitForTimeout(400);
  check('F3：show-effort=false 时模型菜单里没有思考强度', (await page.getByText('思考强度', { exact: true }).count()) === 0 && (await page.getByText('GPT-5', { exact: true }).count()) > 0);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // F4：侧栏的每一块都能关；关不掉的入口都发事件
  const trimmedNav = await info(page.locator('#trim-nav'), (el) => [...el.querySelectorAll('button, a')].map((node) => node.getAttribute('aria-label') ?? (node.textContent ?? '').trim()));
  check('F4：快速搜索、主题、支持、设置、团队菜单、账号菜单全关后侧栏只剩导航行和收起按钮', Array.isArray(trimmedNav) && trimmedNav.join('|') === '收起侧边栏|AI 助手', JSON.stringify(trimmedNav));
  await page.locator('#full-nav').getByText('帮助与支持', { exact: true }).click();
  check('F4：「帮助与支持」发 support 事件', (await page.locator('#trim-note').innerText()).includes('support'));
  await page.locator('#full-nav').getByText('设置', { exact: true }).click();
  await page.waitForTimeout(400);
  check('F4：宿主监听 settings 时只发事件，不开库自带的设置弹窗', (await page.locator('#trim-note').innerText()).includes('settings') && (await page.getByRole('dialog', { name: /设置/ }).count()) === 0);

  // F5：宿主驱动的进度与阶段文案；下载是内置的，也发事件
  const frameText = (await page.locator('#progress-frame').innerText()).replace(/\s+/g, ' ');
  check('F5：帧里显示模型的进度与阶段文案，不再走倒计时', /62%/.test(frameText) && /正在细化光影/.test(frameText) && !/\d+ 秒/.test(frameText), frameText.slice(0, 80));
  const bar = await info(page.locator('#progress-frame [role="progressbar"]'), (el) => el.getAttribute('aria-valuenow'));
  check('F5：进度条跟随进度', bar === '62', String(bar));
  await page.locator('#frame-advance').evaluate((el) => el.click());
  await page.waitForTimeout(300);
  check('F5：进度变了界面跟着变', /100%/.test((await page.locator('#progress-frame').innerText()).replace(/\s+/g, ' ')));
  check('F5：宿主驱动时不发 ready（没有倒计时）', !(await page.locator('#frame-note').innerText()).includes('ready'));
  const downloadEvent = page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
  await page.locator('#done-frame').getByRole('button', { name: '下载', exact: true }).click();
  const download = await downloadEvent;
  check('F5：内置下载拿到文件（跨域受限时退化为新标签）', download !== null && download.suggestedFilename() === '王冠云.png', download ? download.suggestedFilename() : '（没有下载事件）');
  check('F5：下载同时发 download 事件', (await page.locator('#frame-note').innerText()).includes('download'));

  // D4：外壳按自己的宽度响应，不是按窗口
  const host = page.locator('#trim-host');
  const workspace = page.locator('#trim-workspace');
  const rail = workspace.locator(':scope > div').first();
  const drawerButton = workspace.getByRole('button', { name: '打开导航' });
  await host.evaluate((el) => (el.style.width = '900px'));
  await page.waitForTimeout(300);
  check('D4：外壳 900px 宽时导航收成抽屉（按容器，不按 1280px 的窗口）', (await info(rail, (el) => getComputedStyle(el).display)) === 'none' && (await drawerButton.isVisible()));
  await host.evaluate((el) => (el.style.width = '1100px'));
  await page.waitForTimeout(300);
  check('D4：外壳 1100px 宽时导航成为侧栏', (await info(rail, (el) => getComputedStyle(el).display)) === 'block' && !(await drawerButton.isVisible()));
  check('D4：show-panel=false 时没有工作区面板', (await workspace.locator('[aria-label="工作区面板"]').count()) === 0);
  const bare = page.locator('#bare-workspace');
  check('D4：没有 sidebar 插槽、show-sidebar=false 时只剩会话列', (await bare.getByRole('button', { name: '打开导航' }).count()) === 0 && (await bare.locator('aside').count()) === 0);
  await shot('consumer-trim');
}

const unique = [...new Set(issues)];
console.log(`\n${results.filter(Boolean).length}/${results.length} 项通过`);
console.log('控制台与请求问题：');
console.log(unique.length ? unique.map((line) => `  - ${line}`).join('\n') : '  （无）');
console.log(`截图目录：${SHOTS}`);
await browser.close();
process.exit(results.every(Boolean) && unique.length === 0 ? 0 : 1);
