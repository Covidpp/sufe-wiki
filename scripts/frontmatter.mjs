// 极简 YAML Frontmatter 解析（支持本项目用到的子集）：供 build.mjs 与 issue-to-doc.mjs 共用
// 支持形式：
//   key: 值
//   key: "带引号的值"
//   key: [a, b]
//   key:            ← 空值表示后面是列表
//     - 字符串
//     - label: x     ← 对象列表，后续缩进行为同一对象的字段
//       url: y

export function parseScalar(v) {
  v = v.trim();
  if (v === '' || v === '~' || v === 'null') return '';
  if (/^".*"$/.test(v) || /^'.*'$/.test(v)) return v.slice(1, -1).replace(/\\"/g, '"');
  if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(',').map(s => parseScalar(s)).filter(Boolean);
  return v;
}

// 返回 { meta, body, bodyStart }；bodyStart 为正文的起始下标（用于原地替换正文）
export function parseFrontmatter(src, onError = () => {}) {
  const text = src.replace(/\r\n/g, '\n');
  if (!text.startsWith('---\n')) return { meta: {}, body: text, bodyStart: 0 };
  const end = text.indexOf('\n---', 4);
  if (end < 0) { onError('Frontmatter 未闭合'); return { meta: {}, body: text, bodyStart: 0, broken: true }; }
  const lines = text.slice(4, end).split('\n');
  const meta = {};
  let listKey = null, listItem = null;
  for (const raw of lines) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (raw.startsWith('  - ') || raw.startsWith('- ')) {
      if (!listKey) { onError('Frontmatter 中出现没有所属字段的列表项：' + raw.trim()); continue; }
      const v = raw.replace(/^\s*-\s+/, '');
      const m = v.match(/^(\w[\w-]*):\s*(.*)$/);
      if (m) { listItem = { [m[1]]: parseScalar(m[2]) }; meta[listKey].push(listItem); }
      else { listItem = null; meta[listKey].push(parseScalar(v)); }
      continue;
    }
    if (/^\s{2,}\w[\w-]*:\s*/.test(raw)) {
      const m = raw.match(/^\s+(\w[\w-]*):\s*(.*)$/);
      if (listItem) listItem[m[1]] = parseScalar(m[2]);
      continue;
    }
    const m = raw.match(/^(\w[\w-]*):\s*(.*)$/);
    if (!m) { onError('Frontmatter 中有无法解析的行：' + raw.trim()); continue; }
    const [, k, v] = m;
    if (v.trim() === '') { listKey = k; listItem = null; meta[k] = []; }
    else { listKey = null; meta[k] = parseScalar(v); }
  }
  const bodyStart = text.indexOf('\n', end + 1) + 1;
  return { meta, body: text.slice(bodyStart), bodyStart };
}

export const list = v => (v == null || v === '' ? [] : Array.isArray(v) ? v : [v]);

// 写 Frontmatter 时给字符串加引号
export const quote = v => '"' + String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ') + '"';

// 由标题生成 URL 友好的短标识；没有拉丁字母时返回空串
export function slugify(s) {
  return String(s || '').toLowerCase().normalize('NFKD')
    .replace(/['"]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
}
