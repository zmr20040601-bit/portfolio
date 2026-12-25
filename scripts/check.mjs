import { projectIds } from '../dist/assets/site.js';
import { readdir, readFile, lstat } from 'node:fs/promises';
import { resolve, relative, dirname, extname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { validateConfig } from './sync-site.mjs';

const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
const files = [];

async function walk(dir) {
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, item.name);
    if (item.isDirectory() && ['.git', '.superpowers', '.vercel', 'node_modules', 'output'].includes(item.name)) continue;
    if ((await lstat(path)).isSymbolicLink()) throw Error('Symlinks are not allowed');
    if (item.isDirectory()) {
      await walk(path);
    } else files.push(path);
  }
}
await walk(root);

const sources = new Map();
const allowed = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.png', '.webp', '.jpg', '.jpeg', '.woff2', '.bin', '.md', '.txt', '.py', '.yml', '.xml']);

for (const path of files) {
  const name = relative(root, path);
  if (['.gitignore', 'LICENSE', '.DS_Store', '.env'].includes(name) || /^\.env\./.test(name)) continue;
  const ext = extname(path).toLowerCase();
  if (!allowed.has(ext)) throw Error('Unexpected file type: ' + name);
  const data = await readFile(path);
  if (ext === '.webp') {
    for (let offset = 12; offset + 8 <= data.length;) {
      const type = data.toString('ascii', offset, offset + 4), size = data.readUInt32LE(offset + 4);
      if (['EXIF', 'XMP ', 'ICCP'].includes(type)) throw Error('Image metadata: ' + name);
      offset += 8 + size + (size % 2);
    }
  }
  if (ext === '.png') {
    for (let offset = 8; offset + 12 <= data.length;) {
      const size = data.readUInt32BE(offset), type = data.toString('ascii', offset + 4, offset + 8);
      if (['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'].includes(type)) throw Error('PNG metadata: ' + name);
      offset += size + 12;
    }
  }
  if (['.html', '.js', '.mjs', '.css', '.json', '.svg', '.md', '.txt', '.py', '.yml', '.xml'].includes(ext)) {
    const source = data.toString();
    if (/\/Users\/|[A-Z]:\\Users\\|-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{30,}/.test(source)) {
      throw Error('Potential private data: ' + name);
    }
    if (path.startsWith(dist)) sources.set(path, source);
  }
  if (['.js', '.mjs'].includes(ext)) execFileSync(process.execPath, ['--check', path], { stdio: 'pipe' });
}

const live = new Set();
function visit(path) {
  if (live.has(path)) return;
  const source = sources.get(path);
  if (source === undefined) throw Error('Missing runtime file: ' + relative(dist, path));
  live.add(path);
  for (const [, ref] of source.matchAll(/["']((?:\/|\.\.?\/)[^"'\s]+\.(?:js|css))(?:\?[^"']*)?["']/g)) {
    visit(ref.startsWith('/') ? resolve(dist, '.' + ref) : resolve(dirname(path), ref));
  }
}
for (const path of sources.keys()) if (extname(path) === '.html') visit(path);
const unused = [...sources.keys()].filter(path => ['.js', '.css'].includes(extname(path)) && !live.has(path));
if (unused.length) throw Error('Unused runtime files: ' + unused.map(p => relative(dist, p)).join(', '));

const config = validateConfig(JSON.parse(await readFile(resolve(root, 'content/site.config.json'), 'utf8')));
const groupIds = new Set(config.groups.map(g => g.id));
const rows = JSON.parse(await readFile(resolve(dist, 'content/projects.json'), 'utf8'));
if (rows.length !== projectIds.length || rows.length !== config.projects.length) throw Error('Unexpected project count');
const keys = ['id', 'group', 'cover', 'width', 'height', 'monochrome'].sort().join(',');
for (const [index, row] of rows.entries()) {
  if (Object.keys(row).sort().join(',') !== keys || row.id !== projectIds[index]) throw Error('Unexpected catalog fields');
  if (!/^\/media\/[A-Za-z0-9._-]+\.(?:webp|png|svg|jpe?g)$/i.test(row.cover) || !groupIds.has(row.group)) throw Error('Invalid cover');
  await readFile(resolve(dist, '.' + row.cover));
  const cfgProject = config.projects[index];
  if (cfgProject.coverSmall) await readFile(resolve(dist, '.' + cfgProject.coverSmall));
  for (const frame of cfgProject.gallery || []) await readFile(resolve(dist, '.' + frame.src));
}

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

const home = await readFile(resolve(dist, 'index.html'), 'utf8');
for (const id of ['fields', 'profile']) {
  if ([...home.matchAll(new RegExp('id="' + id + '"', 'g'))].length !== 1) throw Error('Duplicate chapter: ' + id);
}
const expectedCount = 'id="project-count">01 / ' + String(rows.length).padStart(2, '0') + '<';
const expectedFirstTitle = 'id="project-name">' + escapeHtml(config.projects[0].en.title) + '<';
for (const shell of ['project/index.html', 'project/about/index.html']) {
  const source = await readFile(resolve(dist, shell), 'utf8');
  if (!source.includes(expectedCount) || !source.includes(expectedFirstTitle)) {
    throw Error('Stale project loading shell: ' + shell);
  }
}

const posts = JSON.parse(await readFile(resolve(dist, 'content/posts.json'), 'utf8'));
await readFile(resolve(dist, 'writing/index.html'), 'utf8');
for (const post of posts) {
  await readFile(resolve(dist, 'writing/posts', post.slug, 'index.html'), 'utf8');
}

if (!files.some(path => path.endsWith('/LICENSES/Three-MIT.txt'))) throw Error('Missing notices');
console.log(`Passed: ${files.length} files; ${live.size} runtime modules; ${rows.length} projects; ${posts.length} posts; JS syntax and image metadata checks.`);
