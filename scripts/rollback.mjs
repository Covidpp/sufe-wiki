// 单词条回滚脚本：把指定词条恢复到目标 Git 分支或 Commit 的状态
// 用法：node scripts/rollback.mjs <entryIdOrPath> <targetRef>
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
const [, , entryArg, rawRef] = process.argv;
if (!entryArg || !rawRef) {
  console.error('用法：node scripts/rollback.mjs <词条ID或路径> <分支名或Commit>');
  process.exit(2);
}

const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });

// 1. 解析目标 Ref（兼容本地分支名、origin/<分支名>、Commit SHA）
let resolvedSha = '';
for (const candidate of [rawRef, `origin/${rawRef}`]) {
  const r = git('rev-parse', '--verify', `${candidate}^{commit}`);
  if (r.status === 0) {
    resolvedSha = r.stdout.trim();
    break;
  }
}
if (!resolvedSha) {
  console.error(`找不到目标分支或提交：${rawRef}`);
  process.exit(2);
}

// 2. 定位词条路径（优先在当前 docs/ 查找，找不到则在目标版本中查找）
let relPath = entryArg.endsWith('.md') ? entryArg.replace(/^\/+/, '') : '';
const entryId = basename(entryArg, '.md');

if (!relPath) {
  const all = [];
  (function walk(d) {
    if (!existsSync(d)) return;
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      statSync(p).isDirectory() ? walk(p) : n.endsWith('.md') && all.push(p);
    }
  })(join(ROOT, 'docs'));
  const hit = all.find(f => basename(f, '.md') === entryId);
  if (hit) relPath = relative(ROOT, hit).split('\\').join('/');
}
if (!relPath) {
  const ls = git('ls-tree', '-r', '--name-only', resolvedSha, 'docs');
  const hit = (ls.stdout || '').split('\n').map(s => s.trim()).find(p => p && basename(p, '.md') === entryId);
  if (hit) relPath = hit;
}
if (!relPath) {
  console.error(`在当前仓库和目标版本中均找不到词条：${entryArg}`);
  process.exit(2);
}

// 3. 从目标版本提取该词条内容
const show = git('show', `${resolvedSha}:${relPath}`);
const absFile = join(ROOT, relPath);
const navFile = join(ROOT, 'nav.json');
const nav = JSON.parse(readFileSync(navFile, 'utf8'));

if (show.status === 0) {
  // 目标版本存在该词条 → 还原内容，并确保 nav.json 中包含该词条排序
  mkdirSync(dirname(absFile), { recursive: true });
  writeFileSync(absFile, show.stdout, 'utf8');

  const inNav = nav.sections.some(s => (s.order || []).includes(entryId));
  if (!inNav) {
    const oldNavRaw = git('show', `${resolvedSha}:nav.json`);
    if (oldNavRaw.status === 0) {
      const oldNav = JSON.parse(oldNavRaw.stdout);
      const oldSec = oldNav.sections.find(s => (s.order || []).includes(entryId));
      const curSec = oldSec && nav.sections.find(s => s.id === oldSec.id);
      if (curSec) {
        curSec.order = curSec.order || [];
        curSec.order.push(entryId);
        writeFileSync(navFile, JSON.stringify(nav, null, 2) + '\n');
      }
    }
  }
  console.log(`已将 ${relPath} 还原至 ${rawRef} (${resolvedSha.slice(0, 7)})`);
} else {
  // 目标版本不存在该词条（例如回滚恶意新建的词条）→ 删除文件并从 nav.json 移除
  if (existsSync(absFile)) unlinkSync(absFile);
  for (const s of nav.sections) {
    if (Array.isArray(s.order)) s.order = s.order.filter(id => id !== entryId);
  }
  writeFileSync(navFile, JSON.stringify(nav, null, 2) + '\n');
  console.log(`目标版本无此词条，已下线并移除 ${relPath}`);
}

// 4. 构建校验
const build = spawnSync('node', [join(ROOT, 'scripts/build.mjs')], { cwd: ROOT, encoding: 'utf8' });
if (build.status !== 0) {
  console.error('回滚后构建校验失败：\n' + build.stdout + build.stderr);
  process.exit(1);
}
