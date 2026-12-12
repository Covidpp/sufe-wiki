// 投稿机器人：把一条 GitHub Issue 投稿转换成 docs/ 下的词条文件
// 用法：node scripts/issue-to-doc.mjs <issue.json> <提交者登录名>
//
// 规则：
//   新词条        → 直接生成文件并登记排序（上传即上线），输出 mode=create
//   修正现有词条   → 所有用户均可编辑，校验通过后直接更新并自动上线，输出 mode=update
//                    若检测到大幅删改（净删 >35% 且 >200 字），标记 risk=high 供管理员优先审核
//   内容不合规     → 退出码 2，错误写入 publish-error.txt，不改动任何文件
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, unlinkSync } from 'node:fs';
import { join, dirname, relative, basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseFrontmatter, list, quote, slugify } from './frontmatter.mjs';

const ROOT = join(import.meta.dirname, '..');
const [, , issueFile, actor = ''] = process.argv;
if (!issueFile) { console.error('缺少 issue.json 路径'); process.exit(2); }

const issue = JSON.parse(readFileSync(issueFile, 'utf8'));
const number = issue.number;

// 合并环境变量 MAINTAINERS 与 admins.json 里的管理员名单
const adminSet = new Set(
  (process.env.MAINTAINERS || 'Covidpp').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
);
const adminsFile = join(ROOT, 'admins.json');
if (existsSync(adminsFile)) {
  try {
    const cfg = JSON.parse(readFileSync(adminsFile, 'utf8'));
    for (const a of cfg.admins || []) adminSet.add(String(a).trim().toLowerCase());
  } catch { /* ignore malformed admins.json */ }
}

const me = String(actor).toLowerCase();
const today = new Date().toISOString().slice(0, 10);

const CATEGORY_DIR = {
  学校简介: 'introduction', 信息服务: 'information-service', 本科生学习: 'undergraduate',
  研究生学习: 'graduate', 生活服务: 'life', 校园文化: 'culture', 个人成长: 'growth'
};
const die = msg => { writeFileSync(join(ROOT, 'publish-error.txt'), msg + '\n'); console.error('✗ ' + msg); process.exit(2); };
const finish = result => {
  writeFileSync(join(ROOT, 'publish-result.json'), JSON.stringify(result) + '\n');
  console.log('→ ' + JSON.stringify(result));
};

/* ── 解析 Issue 表单：每个字段是一个 "### 标题（key）" 小节 ── */
const FIELD_ALIAS = { Markdown: 'body' }; // 「正文（Markdown）」括号里不是字段名
function parseForm(body) {
  const form = {};
  const parts = String(body || '').split(/^### (.+)$/m);
  for (let i = 1; i < parts.length; i += 2) {
    const found = parts[i].match(/[（(]([\w-]+)[）)]/);
    let key = found ? found[1] : parts[i].trim();
    key = FIELD_ALIAS[key] || key;
    form[key] = (parts[i + 1] || '').trim();
  }
  return form;
}

/* ── 校验 ── */
const form = parseForm(issue.body);
if (form.body === undefined && form.category === undefined) die('这不是通过「词条投稿」表单创建的 Issue，机器人不处理');
const NO_RESPONSE = /^_No response_$/i;
const clean = v => String(v == null ? '' : v).replace(/\r\n/g, '\n').trim().replace(NO_RESPONSE, '').trim();
const type = /修正/.test(clean(form.type)) ? 'update' : 'create';
const category = clean(form.category);
const subcategory = clean(form.subcategory);
const title = clean(form.title).replace(/\s+/g, ' ');
const contributors = clean(form.contributors).split(/[,，、]/).map(s => s.trim()).filter(Boolean);
const tags = clean(form.tags).split(/[,，、]/).map(s => s.trim()).filter(Boolean).slice(0, 8);
const summary = clean(form.summary).replace(/\s+/g, ' ');
let body = clean(form.body);

// 回滚并重新生成数据，保证工作区回到投稿前的状态
const rollback = files => {
  for (const f of files) if (existsSync(join(ROOT, f))) spawnSync('git', ['checkout', '--', f], { cwd: ROOT });
  spawnSync('node', [join(ROOT, 'scripts/build.mjs')], { encoding: 'utf8' });
};

if (!CATEGORY_DIR[category]) die(`大分区「${category || '（空）'}」无效，可选：${Object.keys(CATEGORY_DIR).join('、')}`);
if (!body) die('正文为空');
if (body.length > 30000) die('正文超过 30000 字符，请精简或拆分为多篇');
if (/^---\n[\s\S]*?\n---/.test(body)) die('正文不需要再写 Frontmatter，请只提交 Markdown 正文');
// 统一换行并去掉 Frontmatter 式的分隔，防止破坏文件结构
body = body.replace(/\r\n/g, '\n').replace(/^---$/gm, '***').trim() + '\n';

if (type === 'update') {
  /* ── 修正现有词条（所有人可编辑并自动上线，大幅删改自动标预警） ── */
  const target = clean(form.target);
  if (!target) die('修正现有词条时需要填写要修正的词条');
  const raw = decodeURIComponent(target.match(/#\/docs\/([^\s/?#]+)/)?.[1] || target).replace(/\.md$/i, '').replace(/^.*docs\//, '');
  const id = raw.split('/').pop();
  const all = [];
  (function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : n.endsWith('.md') && all.push(p); } })(join(ROOT, 'docs'));
  const relOf = f => relative(join(ROOT, 'docs'), f).split('\\').join('/').replace(/\.md$/, '');
  const file = all.find(f => relOf(f) === raw) || all.find(f => basename(f, '.md') === id);
  if (!file) die(`找不到词条「${id}」。请在「要修正的词条」里填写词条链接（形如 https://covidpp.github.io/sufe-wiki/#/docs/词条id）或文件名`);

  const src = readFileSync(file, 'utf8');
  const { meta, body: oldBody, bodyStart } = parseFrontmatter(src, m => die('目标词条文件损坏：' + m));
  const owners = list(meta.contributors).map(String).map(s => s.toLowerCase());
  // 所有词条全部开放修改权限（正文、标题、小分区、摘要、标签均可修改，管理员可随时回滚）
  if (title && (title.length < 2 || title.length > 80)) {
    die('标题长度需在 2–80 个字符之间');
  }

  // 检测潜在破坏/恶意删除：正文净减少超过 35% 且减少超过 200 字
  const oldLen = oldBody.trim().length;
  const newLen = body.trim().length;
  const dropRatio = oldLen > 0 ? (oldLen - newLen) / oldLen : 0;
  const risk = (dropRatio > 0.35 && (oldLen - newLen) > 200) ? 'high' : 'normal';

  const rel = relative(ROOT, file).split('\\').join('/');
  const nextContributors = [...list(meta.contributors).map(String)];
  if (actor && !owners.includes(me)) nextContributors.push(actor);
  const nextTitle = title || clean(meta.title).replace(/\s+/g, ' ');
  const nextSub = subcategory || clean(meta.subcategory);
  const nextSummary = summary || clean(meta.summary);
  const nextTags = tags.length ? tags : list(meta.tags).map(String);
  const nextLinks = list(meta.official_links).filter(l => l && (l.label || l.url));

  const fm = ['---',
    'category: ' + clean(meta.category),
    'subcategory: ' + quote(nextSub || '未分类'),
    'title: ' + quote(nextTitle),
    'nav: ' + quote(nextTitle),
    'contributors:',
    ...nextContributors.map(c => '  - ' + quote(c))];
  if (meta.author_github) fm.push('author_github: ' + String(meta.author_github));
  fm.push('updated: ' + today);
  if (nextSummary) fm.push('summary: ' + quote(nextSummary.slice(0, 200)));
  if (nextTags.length) fm.push('tags:', ...nextTags.map(t => '  - ' + quote(t)));
  if (nextLinks.length) {
    fm.push('official_links:');
    for (const l of nextLinks) {
      fm.push('  - label: ' + quote(l.label || ''));
      fm.push('    url: ' + quote(l.url || ''));
    }
  }
  fm.push('---', '', '');
  writeFileSync(file, fm.join('\n') + body);
  const check = spawnSync('node', [join(ROOT, 'scripts/build.mjs')], { encoding: 'utf8' });
  if (check.status !== 0) {
    rollback([rel]);
    die('修正后的内容未通过校验：\n' + (check.stdout + check.stderr).split('\n').filter(l => l.includes('✗')).slice(0, 5).join('\n'));
  }
  finish({
    mode: 'update', id, path: rel, issue: number, risk,
    oldLen, newLen, dropPercent: Math.round(dropRatio * 100)
  });
  process.exit(0);
}

/* ── 新词条 ── */
if (title.length < 2 || title.length > 80) die('标题长度需在 2–80 个字符之间');
if (contributors.length > 8) die('贡献者最多 8 位');
if (!contributors.length) contributors.push(actor || '匿名');

// 文件名/目录名用的安全名称：去掉路径分隔符与 Windows 非法字符，压缩空白
const safeName = s => String(s).replace(/[\\/:*?"<>|#%?\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
const taken = new Set();
(function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : n.endsWith('.md') && taken.add(basename(n, '.md')); } })(join(ROOT, 'docs'));

let id = slugify(title) || safeName(title) || 'entry';
if (taken.has(id)) id += '-' + number; // 文件名即页面 ID，全仓唯一
const subDir = slugify(subcategory) || safeName(subcategory) || '未分类';
const rel = ['docs', CATEGORY_DIR[category], subDir, id + '.md'].join('/');
const file = join(ROOT, rel);
if (existsSync(file)) die(`目标文件已存在：${rel}`);

const fm = ['---',
  'category: ' + category,
  'subcategory: ' + quote(subcategory || '未分类'),
  'title: ' + quote(title),
  'nav: ' + quote(title),
  'contributors:',
  ...contributors.map(c => '  - ' + quote(c)),
  'author_github: ' + (actor || 'anonymous'),
  'updated: ' + today];
if (summary) fm.push('summary: ' + quote(summary.slice(0, 200)));
if (tags.length) fm.push('tags:', ...tags.map(t => '  - ' + quote(t)));
fm.push('---', '', '');

const navFile = join(ROOT, 'nav.json');
const nav = JSON.parse(readFileSync(navFile, 'utf8'));
const section = nav.sections.find(s => s.label === category);
section.order = section.order || [];
section.order.push(id);
const todoIdx = (section.todos || []).findIndex(t => t.label === subcategory);
if (todoIdx >= 0) section.todos.splice(todoIdx, 1); // 该占位条目已有正式词条

mkdirSync(dirname(file), { recursive: true });
writeFileSync(navFile, JSON.stringify(nav, null, 2) + '\n');
writeFileSync(file, fm.join('\n') + body);

const check = spawnSync('node', [join(ROOT, 'scripts/build.mjs')], { encoding: 'utf8' });
if (check.status !== 0) {
  rollback(['nav.json']);
  if (existsSync(file)) unlinkSync(file);
  die('投稿内容未通过校验：\n' + (check.stdout + check.stderr).split('\n').filter(l => l.includes('✗')).slice(0, 5).join('\n'));
}
finish({ mode: 'create', id, path: rel, issue: number, risk: 'normal', dropPercent: 0 });
