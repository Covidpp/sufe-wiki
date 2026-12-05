// 站点自检：确认 data.js 已生成、词条非空，且 index.html 内联脚本可被解析。
// 用法：node scripts/check.mjs（需先运行 node scripts/build.mjs）
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Script } from 'node:vm';

const ROOT = join(import.meta.dirname, '..');
const problems = [];

if (!existsSync(join(ROOT, 'data.js'))) {
  problems.push('data.js 不存在：请先运行 node scripts/build.mjs');
} else {
  const src = readFileSync(join(ROOT, 'data.js'), 'utf8');
  const data = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf(';')));
  if (!data.articles?.length) problems.push('data.js 中没有任何词条');
  for (const a of data.articles || []) {
    for (const k of ['id', 'title', 'category', 'md']) if (!a[k]) problems.push(`词条缺少 ${k}：${a.path}`);
  }
  console.log(`data.js 正常：${data.articles.length} 篇词条`);
}

const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (!scripts.length) problems.push('index.html 中没有找到内联脚本');
scripts.forEach((code, i) => {
  try { new Script(code, { filename: `index.html#inline-${i + 1}` }); }
  catch (e) { problems.push(`index.html 内联脚本语法错误：${e.message}`); }
});
for (const f of ['README.md', 'CONTRIBUTING.md', 'nav.json', '.nojekyll']) {
  if (!existsSync(join(ROOT, f))) problems.push(`缺少文件：${f}`);
}

if (problems.length) {
  console.error('检查未通过：');
  problems.forEach(p => console.error('  ✗ ' + p));
  process.exit(1);
}
console.log('index.html 脚本语法正常，必要文件齐全');
