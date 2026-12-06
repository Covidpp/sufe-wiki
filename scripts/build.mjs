// SUFE Wiki 构建脚本：读取 docs/**/*.md 与 nav.json，生成站点数据 data.js
// 用法：node scripts/build.mjs
// docs/ 是唯一内容源；本脚本不做任何内容改写，只做解析、校验与打包。
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parseFrontmatter, list } from './frontmatter.mjs';

const ROOT = join(import.meta.dirname, '..');
const DOCS = join(ROOT, 'docs');
const errors = [];
const fail = msg => errors.push(msg);

const str = v => (Array.isArray(v) ? v.map(String).join('、') : v == null ? '' : String(v));

/* ── 读取全部词条 ── */
function walk(dir) {
  return readdirSync(dir).flatMap(name => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : [];
  });
}

const nav = JSON.parse(readFileSync(join(ROOT, 'nav.json'), 'utf8'));
const sectionByCategory = new Map(nav.sections.map(s => [s.label, s]));
const articles = [];

for (const file of walk(DOCS)) {
  const rel = relative(ROOT, file).split(sep).join('/');
  const id = relative(DOCS, file).split(sep).join('/').replace(/\.md$/, '');
  const shortId = id.split('/').pop();
  const { meta, body, broken } = parseFrontmatter(readFileSync(file, 'utf8'));
  if (broken) fail(`${rel}: Frontmatter 未闭合`);

  for (const k of ['category', 'subcategory', 'title', 'contributors', 'updated']) {
    if (!meta[k] || (Array.isArray(meta[k]) && !meta[k].length)) fail(`${rel}: 缺少必填字段 ${k}`);
  }
  if (!body.trim()) fail(`${rel}: 正文为空`);
  if (meta.updated && !/^\d{4}-\d{2}-\d{2}$/.test(String(meta.updated))) fail(`${rel}: updated 需为 YYYY-MM-DD`);
  if (meta.category && !sectionByCategory.has(meta.category)) {
    fail(`${rel}: category「${meta.category}」不在 nav.json 的大分区中`);
  }
  if (articles.some(a => a.shortId === shortId)) fail(`${rel}: 文件名 ${shortId} 与其它词条重复（文件名即页面 ID）`);

  articles.push({
    id: shortId, path: rel,
    category: str(meta.category), subcategory: str(meta.subcategory),
    title: str(meta.title), nav: str(meta.nav) || str(meta.title),
    contributors: list(meta.contributors).map(String),
    updated: String(meta.updated || ''), summary: str(meta.summary), tags: list(meta.tags).map(String),
    links: list(meta.official_links).map(l => ({ label: String(l?.label || ''), url: String(l?.url || '') })),
    md: body.trim()
  });
}

/* ── 组装侧边栏 ── */
const sections = nav.sections.map(sec => {
  const known = new Set(sec.order || []);
  const own = articles.filter(a => a.category === sec.label);
  for (const oid of sec.order) if (!own.some(a => a.id === oid)) fail(`nav.json: 分区「${sec.label}」的 order 引用了不存在的词条 ${oid}`);
  own.filter(a => !known.has(a.id)).forEach(a => fail(`nav.json: 分区「${sec.label}」缺少词条 ${a.id} 的排序（请加入 order）`));
  return {
    id: sec.id, label: sec.label,
    order: sec.order || [],
    todos: (sec.todos || []).map(t => ({ label: t.label, subcategory: t.subcategory || t.label, hints: t.hints || [] })),
    pages: sec.pages || []
  };
});
const orphanSections = nav.sections.filter(s => s.id !== 'contribute' && !articles.some(a => a.category === s.label) && !(s.todos || []).length);
orphanSections.forEach(s => fail(`nav.json: 分区「${s.label}」既没有词条也没有待共建条目`));

if (errors.length) {
  console.error('构建失败，发现 ' + errors.length + ' 个问题：');
  errors.forEach(e => console.error('  ✗ ' + e));
  process.exit(1);
}

/* ── 输出 ── */
const payload = { generatedAt: new Date().toISOString(), articles, sections };
writeFileSync(join(ROOT, 'data.js'), 'window.SUFE_DATA = ' + JSON.stringify(payload) + ';\n', 'utf8');
const todoCount = sections.reduce((n, s) => n + s.todos.length, 0);
console.log(`已生成 data.js：${articles.length} 篇词条，${sections.length} 个分区，${todoCount} 个待共建条目`);
