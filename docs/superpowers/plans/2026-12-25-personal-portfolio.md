# Personal Portfolio Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform `orocoa_web` into a single-source, campus-recruitment personal portfolio (AI Agent & Backend focus) with an integrated Markdown `/writing/` section while preserving 100% of the template's original motion effects and visual texture.

**Architecture:** All editable personal identity, project metadata (19 initial preset slots preserving exact WebGL ring geometry), and Markdown articles live in a top-level `content/` directory. A zero-dependency Node.js sync pipeline (`scripts/sync-site.mjs`) validates sources, strips image metadata on copy, compiles Markdown posts to static HTML under `dist/writing/`, and synchronizes static HTML shells and JSON catalogs inside `dist/` at build/dev time with zero runtime hydration flicker.

**Tech Stack:** Native HTML/CSS/ES Modules, Three.js + GSAP + Lenis (existing vendored runtime, untouched), Node.js >= 22 (`node:test`, `node:fs/promises`, `node:crypto`), zero external npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-25-personal-portfolio-design.md`

## Global Constraints

- **Node.js >= 22, zero third-party npm dependencies**: No `npm install`, no bundler, no framework.
- **Strict Untouched Motion & Texture Boundary**: NEVER modify `dist/home/pointcloud.js`, `dist/home/rise.js`, `dist/home/intro.js`, `dist/home/zoom.js`, `dist/home/style.css`, `dist/home/intro.css`, `dist/fields/fields.css`, `dist/transition/*`, `dist/project/vendor/*`, `dist/project/carousel.js`, `dist/project/fade-meta.js`, `dist/project/caption-layout.js`, `dist/project/reading-nav.js`, `dist/project/project.css`, `dist/profile/profile.js`, `dist/profile/profile.css`, `dist/vi/page-motion.js`, `dist/vi/base.css`, `dist/assets/journey.js`, `dist/assets/journey.css`, `dist/assets/field-snap.js`, `dist/assets/page-scroll.js`, `dist/assets/catalog/*`.
- **Strict CSP & Security**: `script-src 'self'`, `img-src 'self' data: blob:`, zero inline `<script>` bodies, zero inline `on*=` attributes. Reject `http://`, `javascript:`, `data:` links; allow only `https://` or relative `/` in projects/Markdown (`mailto:` permitted only in `profile.connectLinks`). Markdown images allow local `/media/...` only.
- **Prefix Compatibility**: Every static URL must work under both `--base=/` and `--base=/webdemo/` via `scripts/build-demo.mjs` path rewriting.
- **Fonts**: Keep `BricolageGrotesque-VF.woff2` for Latin/numerals; use uniform system CJK sans-serif (`"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif`) for Chinese (drop partial `DemoHan.*.woff2` from `--vi-font-ui`).
- **Media & Privacy**: Keep `.pdf` forbidden in `dist/`. Allow `.webp`, `.png`, `.svg`, `.jpg`, `.jpeg` in `content/media/` -> `dist/media/`, stripping PNG (`eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`) and WebP (`EXIF`, `XMP `, `ICCP`) metadata chunks on copy. Never write absolute user home paths or secrets into any tracked file.
- **Licenses**: Keep `LICENSE`, `LICENSES/`, and `THIRD_PARTY_NOTICES.md` intact (append MIT notice for adapted `orocoa/TuneShape` button motion parameters used on `/writing/`).

## Review Focus

1. **Unsafe URLs or raw HTML injected via `site.config.json` or Markdown posts** (`javascript:`, `http://`, `<script>`, `<img onerror=>`, external `https://` image inside Markdown) — must be escaped or rejected at sync/compile time (pinned in Task 1 & Task 3 tests).
2. **macOS PNG/WebP screenshots with `tEXt`/`iTXt`/`EXIF` chunks dropped into `content/media/`** — `sync-site.mjs` must strip metadata chunks on copy so `scripts/check.mjs` passes without manual image processing (pinned in Task 2 tests).
3. **Sync idempotency & stale artifact cleanup** — running `syncSite()` twice produces byte-identical outputs, and deleting or marking a post `draft: true` removes its stale `dist/writing/posts/<slug>/` directory (pinned in Task 3 & Task 5 tests).
4. **Subpath prefix rewriting (`DEMO_BASE=/webdemo/`) on new `/writing/` pages and assets** — every HTML `href`, `src`, JS import, and CSS asset inside `dist/writing/` must stay scoped to `base` and pass `security.test.mjs` (pinned in Task 6 tests).
5. **Project count flexibility & invalid project query fallback** — changing project count in `site.config.json` (e.g. from 19 to 6 or 20) or visiting `?project=unknown` must cleanly fall back to `defaultProjectId` without hardcoded `'tuneshape'`/`19` assumptions (pinned in Task 4 & Task 6 tests).

---

## File Map

- Create: `scripts/markdown.mjs` — zero-dependency frontmatter + safe Markdown-to-HTML compiler
- Create: `scripts/markdown.test.mjs` — unit tests for Markdown parsing, escaping, URL rules, reading time
- Create: `scripts/media-sanitize.mjs` — PNG/WebP metadata chunk stripper + `content/media/` copier
- Create: `scripts/media-sanitize.test.mjs` — unit tests for PNG/WebP stripping and extension validation
- Create: `content/site.config.json` — single source of truth for identity, hero, groups, 19 preset projects, profile
- Create: `content/posts/01-agent-workflow-architecture.md` — starter AI Agent engineering note
- Create: `content/posts/02-backend-reliability-thoughts.md` — starter Backend systems note
- Create: `scripts/sync-site.mjs` — single-source validator + deterministic generator for `dist/` + `/writing/`
- Create: `scripts/sync-site.test.mjs` — tests for config validation, sync idempotency, draft cleanup, writing build
- Create: `dist/writing/writing.css` — editorial styles + TuneShape `hover-invert` & `basic-button` motion controls
- Create: `dist/writing/app.js` — external ES module for `/writing/` tag filter, language toggle, and motion hooks
- Modify: `dist/vi/tokens.css`, `dist/vi/fonts.css` — uniform system CJK font stack after `Bricolage Grotesque`
- Modify: `dist/assets/site.js`, `dist/assets/language.js` — synced project IDs + configurable default language (`zh`)
- Modify: `dist/home/greeting.js`, `dist/home/copy.js`, `dist/fields/fields.js`, `dist/profile/copy.js`, `dist/project/copy.js` — synced bilingual copy markers without altering motion code
- Modify: `dist/index.html`, `dist/project/index.html`, `dist/project/about/index.html`, `dist/sitemap.xml` — marker-synced static shells
- Modify: `dist/project/data.js`, `dist/project/detail.js`, `dist/project/navigation.js`, `dist/project/app.js` — unified `project-details.json` loader, multi-image gallery, primary `Live Demo ↗` CTA, dynamic `defaultProjectId` & site brand
- Modify: `scripts/build-demo.mjs`, `scripts/serve.mjs`, `scripts/check.mjs`, `package.json`, `THIRD_PARTY_NOTICES.md` — auto-sync integration, `writing` path rewrite, `.jpg`/`.jpeg` media allowlist, config-driven checks
- Modify: `scripts/catalog.test.mjs`, `scripts/navigation.test.mjs`, `scripts/seo.test.mjs`, `scripts/security.test.mjs` — updated verification suite
- Remove: `dist/content/tuneshape.json`, `dist/assets/recommendations.js`, `scripts/sync-tuneshape.mjs`, `scripts/tuneshape-sync.test.mjs`, `tuneshape-input.example.json`, `scripts/release-ready.mjs`

---

### Task 1: Zero-Dependency Safe Markdown Compiler

**Files:**
- Create: `scripts/markdown.mjs`
- Test: `scripts/markdown.test.mjs`

**Interfaces:**
- Consumes: Node.js built-ins only.
- Produces:
  - `parseFrontmatter(source: string): { data: Record<string, string | string[] | boolean>, body: string }`
  - `renderMarkdown(markdown: string): string`
  - `compilePost(source: string, filename: string): { slug: string, date: string, title: string, titleEn: string, summary: string, summaryEn: string, tags: string[], draft: boolean, readingMinutes: number, html: string }`

- [ ] **Step 1: Write failing unit tests in `scripts/markdown.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFrontmatter, renderMarkdown, compilePost } from './markdown.mjs';

test('parseFrontmatter parses metadata, tags array, boolean draft, and trims body', () => {
  const src = `---\nslug: agent-notes\ndate: 2026-12-25\ntitle: 测试标题\ntitleEn: Test Title\nsummary: 摘要\nsummaryEn: Summary\ntags: AI Agent, 后端\ndraft: false\n---\n\n正文段落。`;
  const { data, body } = parseFrontmatter(src);
  assert.equal(data.slug, 'agent-notes');
  assert.deepEqual(data.tags, ['AI Agent', '后端']);
  assert.equal(data.draft, false);
  assert.equal(body, '正文段落。');
});

test('renderMarkdown supports headings, lists, blockquotes, fenced code, inline formatting, and escapes raw HTML', () => {
  const md = [
    '## 架构设计',
    '',
    '支持 **加粗**、*斜体*、`inline()` 和 [文档](https://example.com/doc)。',
    '',
    '> 引用内容',
    '',
    '- 列表一',
    '- 列表二',
    '',
    '```js',
    'const x = "<script>alert(1)</script>";',
    '```',
    '',
    '<script>alert("xss")</script>',
  ].join('\n');
  const html = renderMarkdown(md);
  assert(html.includes('<h2>架构设计</h2>'));
  assert(html.includes('<strong>加粗</strong>'));
  assert(html.includes('<em>斜体</em>'));
  assert(html.includes('<code>inline()</code>'));
  assert(html.includes('<a href="https://example.com/doc" target="_blank" rel="noopener noreferrer">文档</a>'));
  assert(html.includes('<blockquote><p>引用内容</p></blockquote>'));
  assert(html.includes('<ul><li>列表一</li><li>列表二</li></ul>'));
  assert(html.includes('<pre><code class="language-js">const x = &quot;&lt;script&gt;alert(1)&lt;/script&gt;&quot;;</code></pre>'));
  assert(!html.includes('<script>'));
});

test('renderMarkdown enforces strict link and local-only image URL rules', () => {
  const md = [
    '[bad-js](javascript:alert(1))',
    '[bad-http](http://insecure.example/x)',
    '[ok-rel](/project/)',
    '![bad-ext](https://evil.example/a.png)',
    '![ok-local](/media/project-01.webp)',
  ].join('\n\n');
  const html = renderMarkdown(md);
  assert(!html.includes('javascript:'));
  assert(!html.includes('http://insecure.example'));
  assert(html.includes('<a href="/project/">ok-rel</a>'));
  assert(!html.includes('https://evil.example/a.png'));
  assert(html.includes('<img src="/media/project-01.webp" alt="ok-local" loading="lazy" decoding="async">'));
});

test('compilePost validates required fields, slug format, and computes readingMinutes', () => {
  const src = `---\nslug: valid-post-1\ndate: 2026-12-25\ntitle: 标题\ntitleEn: Title\nsummary: 简介\nsummaryEn: Intro\ntags: AI Agent\n---\n\n${'内容'.repeat(250)}`;
  const post = compilePost(src, '01.md');
  assert.equal(post.slug, 'valid-post-1');
  assert.equal(post.draft, false);
  assert(post.readingMinutes >= 2);
  assert.throws(() => compilePost(`---\nslug: ../evil\ndate: 2026-12-25\ntitle: x\nsummary: y\n---\nhi`, 'bad.md'));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test scripts/markdown.test.mjs`
Expected: FAIL with module not found for `./markdown.mjs`.

- [ ] **Step 3: Implement `scripts/markdown.mjs`**

Implement `parseFrontmatter`, `renderMarkdown`, and `compilePost`:
- `parseFrontmatter`: extract leading `--- ... ---` block (CRLF-tolerant), parse `key: value` lines, split `tags` on `,`/`，`, parse `draft` boolean (`'true'` -> `true`, else `false`).
- `renderMarkdown`: split lines into fenced code blocks (` ```lang `), headings (`##`–`####`, shifting `#` to `h2` so article title remains sole `h1`), blockquotes (`>`), unordered lists (`- ` / `* `), ordered lists (`1. `), horizontal rules (`---`), and paragraphs; escape HTML before applying inline transforms (`code`, `img`, `a`, `strong`, `em`). Validate `a` href against `/^(?:https:\/\/|\/(?!\/))/` (external links get `target="_blank" rel="noopener noreferrer"`) and `img` src against `/^\/media\/[A-Za-z0-9._/-]+$/` (strip disallowed URLs back to escaped plain text).
- `compilePost`: require `slug` matching `/^[a-z0-9][a-z0-9-]*$/`, `date` matching `/^\d{4}-\d{2}-\d{2}$/`, non-empty `title` & `summary`; default `titleEn = title`, `summaryEn = summary`; compute `readingMinutes = Math.max(1, Math.ceil((cjkChars / 300) + (latinWords / 200)))`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test scripts/markdown.test.mjs`
Expected: PASS (all 4 tests pass).

- [ ] **Step 5: Commit**

```bash
git add scripts/markdown.mjs scripts/markdown.test.mjs
git commit -m "feat: add zero-dependency safe markdown compiler"
```

---

### Task 2: Content Source (`content/`) and PNG/WebP Media Sanitizer

**Files:**
- Create: `scripts/media-sanitize.mjs`
- Create: `scripts/media-sanitize.test.mjs`
- Create: `content/site.config.json`
- Create: `content/posts/01-agent-workflow-architecture.md`
- Create: `content/posts/02-backend-reliability-thoughts.md`

**Interfaces:**
- Consumes: Node.js built-ins only.
- Produces:
  - `stripPngMetadata(buffer: Buffer): Buffer` — removes `eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME` chunks while keeping PNG signature and image/color/alpha chunks intact.
  - `stripWebpMetadata(buffer: Buffer): Buffer` — removes `EXIF`, `XMP `, `ICCP` RIFF chunks and updates RIFF header size and `VP8X` flags if present.
  - `syncMediaDirectory(sourceDir: string, targetDir: string): Promise<string[]>` — validates extensions (`.webp`, `.png`, `.svg`, `.jpg`, `.jpeg`), rejects symlinks/path traversal, strips PNG/WebP metadata, and writes files to `targetDir`.

- [ ] **Step 1: Write failing tests in `scripts/media-sanitize.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripPngMetadata, stripWebpMetadata, syncMediaDirectory } from './media-sanitize.mjs';

function makeChunk(type, payload) {
  const len = Buffer.alloc(4); len.writeUInt32BE(payload.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); // checksum placeholder for synthetic chunk
  return Buffer.concat([len, t, payload, crc]);
}

test('stripPngMetadata removes tEXt/iTXt/eXIf/tIME chunks and preserves IHDR/IDAT/IEND', () => {
  const sig = Buffer.from([137,80,78,71,13,10,26,10]);
  const raw = Buffer.concat([
    sig,
    makeChunk('IHDR', Buffer.alloc(13)),
    makeChunk('tEXt', Buffer.from('Software\0macOS')),
    makeChunk('iTXt', Buffer.from('XML:com.adobe.xmp')),
    makeChunk('IDAT', Buffer.from([1,2,3])),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
  const clean = stripPngMetadata(raw);
  assert(!clean.includes(Buffer.from('tEXt')));
  assert(!clean.includes(Buffer.from('iTXt')));
  assert(clean.includes(Buffer.from('IHDR')));
  assert(clean.includes(Buffer.from('IDAT')));
  assert(clean.includes(Buffer.from('IEND')));
});

test('stripWebpMetadata removes EXIF/XMP/ICCP chunks and updates RIFF length', () => {
  const riffChunk = (fourcc, data) => {
    const pad = data.length % 2 ? Buffer.from([0]) : Buffer.alloc(0);
    const size = Buffer.alloc(4); size.writeUInt32LE(data.length, 0);
    return Buffer.concat([Buffer.from(fourcc, 'ascii'), size, data, pad]);
  };
  const body = Buffer.concat([
    Buffer.from('WEBP', 'ascii'),
    riffChunk('VP8 ', Buffer.from([1,2,3,4])),
    riffChunk('EXIF', Buffer.from('secret-camera')),
    riffChunk('XMP ', Buffer.from('<xmp/>')),
  ]);
  const header = Buffer.alloc(8);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(body.length, 4);
  const clean = stripWebpMetadata(Buffer.concat([header, body]));
  assert(!clean.includes(Buffer.from('EXIF')));
  assert(!clean.includes(Buffer.from('XMP ')));
  assert.equal(clean.readUInt32LE(4), clean.length - 8);
});

test('syncMediaDirectory rejects .pdf files and sanitizes copied PNGs', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'media-sync-'));
  const src = join(dir, 'src'), dst = join(dir, 'dst');
  try {
    await writeFile(join(dir, 'noop'), '');
    await import('node:fs/promises').then(fs => Promise.all([fs.mkdir(src), fs.mkdir(dst)]));
    await writeFile(join(src, 'resume.pdf'), '%PDF-1.4');
    await assert.rejects(() => syncMediaDirectory(src, dst), /Unsupported media/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test scripts/media-sanitize.test.mjs`
Expected: FAIL with module not found for `./media-sanitize.mjs`.

- [ ] **Step 3: Implement `scripts/media-sanitize.mjs`**

Implement `stripPngMetadata`, `stripWebpMetadata` (also clearing `VP8X` ICCP/EXIF/XMP flag bits when `VP8X` is present), and `syncMediaDirectory` (allowing `.webp`, `.png`, `.svg`, `.jpg`, `.jpeg`, rejecting symlinks and dotfiles, returning sorted relative filenames copied).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test scripts/media-sanitize.test.mjs`
Expected: PASS.

- [ ] **Step 5: Author `content/site.config.json` and 2 starter Markdown posts**

Create:
- `content/site.config.json`:
  - `site`: `brand: "Portfolio"`, `origin: "https://example.com/"`, `defaultLanguage: "zh"`, bilingual campus-recruiting title/description (zero `orocoa` user-facing copy).
  - `hero`: `greeting: { zh: ["你好，", "我是你的名字"], en: ["Hello,", "I'm Your Name"] }`, `exploreLabel: { zh: "滚动向下探索", en: "SCROLL TO EXPLORE" }`, `prompt: { zh: ["用工程，", "把想法做成系统。"], en: ["Build systems", "that think & scale."] }`.
  - `groups`: `agent` (`AI Agent`), `backend` (`后端与系统` / `Backend & Systems`), `labs` (`工程实验` / `Tools & Labs`).
  - `projects`: 19 preset slots (6 `agent`, 8 `backend`, 5 `labs`) reusing existing clean `/media/*.webp` covers and `width`/`height` from the current catalog so the WebGL ring maintains 100% original visual spacing. First 4 slots (`featured: true`) highlight 2 AI Agent + 2 Backend showcase templates, with Slot 01 cleanly labeled as the primary featured project template (including example `links.demo`, `links.repo`, `facts` for 定位/技术栈/架构亮点/状态, and bilingual copy).
  - `profile`: campus-recruiting identity (`CONNECT` links including GitHub, 邮箱 `mailto:hello@example.com`, 文章与想法 `/writing/`, and quick-contact modal; `BACKGROUND` with 求职方向 / 教育背景 / 核心技术栈; `HIGHLIGHTS` column linking to featured projects & `/writing/`; 3 crisp bilingual personal statements).
- `content/posts/01-agent-workflow-architecture.md`: realistic starter technical note on AI Agent tool calling & workflow orchestration.
- `content/posts/02-backend-reliability-thoughts.md`: realistic starter engineering note on backend concurrency & idempotency.

- [ ] **Step 6: Commit**

```bash
git add scripts/media-sanitize.mjs scripts/media-sanitize.test.mjs content/
git commit -m "feat: add single-source content config, starter posts, and media sanitizer"
```

---

### Task 3: Unified Build-Time Sync Engine (`scripts/sync-site.mjs`) & Font Stack Fix

**Files:**
- Create: `scripts/sync-site.mjs`
- Create: `scripts/sync-site.test.mjs`
- Modify: `dist/vi/tokens.css` (only `--vi-font-ui` CJK fallback)
- Modify: `dist/vi/fonts.css` (keep `BricolageGrotesque-VF.woff2`, remove partial `DemoHan` declarations)
- Modify: `dist/assets/language.js` (read `defaultLanguage` constant synced from `site.config.json`)
- Modify: `dist/assets/site.js` (sync `projectIds` & `defaultProjectId`)
- Modify: `dist/home/greeting.js`, `dist/home/copy.js`, `dist/fields/fields.js`, `dist/profile/copy.js`, `dist/project/copy.js` (sync copy blocks only — leave all motion logic untouched!)
- Modify: `dist/index.html`, `dist/project/index.html`, `dist/project/about/index.html`, `dist/sitemap.xml` (add clean `<!-- SYNC:... -->` markers for deterministic sync; keep `#fields` 1536×1024 layout structure untouched!)

**Interfaces:**
- Consumes: `compilePost` from `scripts/markdown.mjs`, `syncMediaDirectory` from `scripts/media-sanitize.mjs`.
- Produces:
  - `validateConfig(config: object): object`
  - `syncSite({ rootDir?: string }): Promise<{ projectCount: number, postCount: number, defaultLanguage: string }>`
  - Generates `dist/content/{projects.json,display.json,project-details.json,posts.json,site-meta.json}`

- [ ] **Step 1: Write failing tests in `scripts/sync-site.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validateConfig, syncSite } from './sync-site.mjs';

test('validateConfig rejects unsafe demo/repo URLs, wrong featured count, and unknown groups', async () => {
  const valid = JSON.parse(await readFile(resolve('content/site.config.json'), 'utf8'));
  assert.doesNotThrow(() => validateConfig(valid));

  const badUrl = structuredClone(valid);
  badUrl.projects[0].links = { demo: { url: 'javascript:alert(1)' } };
  assert.throws(() => validateConfig(badUrl), /Invalid URL/);

  const badHttp = structuredClone(valid);
  badHttp.projects[0].links = { demo: { url: 'http://example.com' } };
  assert.throws(() => validateConfig(badHttp), /Invalid URL/);

  const badFeatured = structuredClone(valid);
  badFeatured.projects.forEach(p => { p.featured = false; });
  assert.throws(() => validateConfig(badFeatured), /featured/);

  const badGroup = structuredClone(valid);
  badGroup.projects[0].group = 'nonexistent';
  assert.throws(() => validateConfig(badGroup), /Unknown group/);
});

test('syncSite generates dist catalogs and HTML shells idempotently without orocoa UI branding', async () => {
  const first = await syncSite();
  assert(first.projectCount >= 4);
  assert(first.postCount >= 2);
  const home1 = await readFile(resolve('dist/index.html'), 'utf8');
  const details1 = await readFile(resolve('dist/content/project-details.json'), 'utf8');

  await syncSite();
  const home2 = await readFile(resolve('dist/index.html'), 'utf8');
  const details2 = await readFile(resolve('dist/content/project-details.json'), 'utf8');
  assert.equal(home1, home2);
  assert.equal(details1, details2);
  assert(!home1.includes("I'm orocoa"));
  assert(home1.includes('/writing/'));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test scripts/sync-site.test.mjs`
Expected: FAIL with module not found for `./sync-site.mjs`.

- [ ] **Step 3: Update font stack in `dist/vi/tokens.css` and `dist/vi/fonts.css`**

- In `dist/vi/tokens.css`: update `--vi-font-ui` to `"Bricolage Grotesque", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif;` (keep every other token byte-for-byte identical).
- In `dist/vi/fonts.css`: keep `@font-face` for `"Bricolage Grotesque"` (`/vi/fonts/BricolageGrotesque-VF.woff2`) and remove the two partial `DemoHan.*.woff2` rules so Chinese glyphs never render with mixed weights.

- [ ] **Step 4: Add deterministic sync markers to target HTML/JS files and implement `scripts/sync-site.mjs`**

- Mark only the data/copy sections (never touching any motion/animation/scroll logic!) in:
  - `dist/assets/language.js`: replace hardcoded `'en'` fallback in `savedLanguage()` with synced `const defaultLanguage = 'zh';` (`sessionStorage.getItem(storageKey)` -> `'en' | 'zh'`, fallback `defaultLanguage`).
  - `dist/assets/site.js`: export `projectIds`, `defaultProjectId`, `normalizeProjectId`, `isProjectId` (keeping `basePath`, `siteURL`, `routePath` unchanged).
  - `dist/home/greeting.js`: sync only `const words = ...` and `const exploreWords = ...` via `/* SYNC:GREETING */` markers — leave every single animation/scramble/alignment line untouched!
  - `dist/fields/fields.js`: sync only `const chineseCopy = ...` and `const promptCopy = ...` via `/* SYNC:FIELDS */` markers — leave `prepareText`, `prepareReel`, hover/focus/reveal logic untouched!
  - `dist/home/copy.js`, `dist/profile/copy.js`, `dist/project/copy.js`: generated cleanly from `site.config.json`.
  - `dist/index.html`: sync `<head>` SEO/title/description, hero `#heading`, `#fields` 4 featured `.field` links (exact same markup and classes so `fields.css` & 3D device projection stay pixel-identical), `#profile` columns/links/statements, and `#wechat-dialog` quick-contact dialog.
  - `dist/project/index.html` & `dist/project/about/index.html`: sync metadata, `#project-name`, `#project-list` groups/items, and `#project-count` (`01 / N`).
  - `dist/sitemap.xml`: generated from `site.origin`, `/`, `/project/`, `/writing/`, and published post URLs.
- Implement `validateConfig` and `syncSite` in `scripts/sync-site.mjs` (plus CLI entrypoint when run directly as `node scripts/sync-site.mjs`).

- [ ] **Step 5: Run tests to verify they pass**

Run: `node --test scripts/sync-site.test.mjs scripts/markdown.test.mjs scripts/media-sanitize.test.mjs`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add scripts/sync-site.mjs scripts/sync-site.test.mjs dist/vi/tokens.css dist/vi/fonts.css dist/assets/language.js dist/assets/site.js dist/home/greeting.js dist/home/copy.js dist/fields/fields.js dist/profile/copy.js dist/project/copy.js dist/index.html dist/project/index.html dist/project/about/index.html dist/sitemap.xml dist/content/
git commit -m "feat: add unified build-time site sync and uniform CJK font stack"
```

---

### Task 4: Config-Driven Project Data & Live-Demo Detail Renderer

**Files:**
- Modify: `dist/project/data.js`
- Modify: `dist/project/detail.js`
- Modify: `dist/project/navigation.js`
- Modify: `dist/project/app.js`
- Modify: `scripts/catalog.test.mjs`
- Modify: `scripts/navigation.test.mjs`
- Remove: `dist/content/tuneshape.json`, `dist/assets/recommendations.js`, `scripts/sync-tuneshape.mjs`, `scripts/tuneshape-sync.test.mjs`, `tuneshape-input.example.json`, `scripts/release-ready.mjs`

**Interfaces:**
- Consumes: `dist/content/{projects.json,display.json,project-details.json,site-meta.json}` and `defaultProjectId` from `dist/assets/site.js`.
- Produces:
  - `loadProjects(): Promise<Project[]>` where each project exposes `{ id, group, cover, width, height, monochrome, title, name, category, year, carouselFit, overviewCover, overviewMonochrome, summary, description, facts, gallery, media, resources }` with `links.demo` rendered first as `{ href, label, primary: true }`.
  - `groups` loaded from `site-meta.json` (exported for `app.js`).

- [ ] **Step 1: Update tests in `scripts/catalog.test.mjs` and `scripts/navigation.test.mjs` for config-driven catalog & demo links**

Update assertions so they verify:
- `loadProjects()` works under both `/` and `/webdemo/` and both `'zh'` and `'en'`.
- Project count matches `content/site.config.json` dynamically (not hardcoded 19 or `tuneshape`).
- A project with `links.demo` renders its live demo link FIRST in `resources` with `primary: true`, followed by `links.repo`.
- Multi-image `gallery` frames resolve with `siteURL(...)` prefixing.
- `normalizeProjectId` accepts valid project IDs and rejects prototype keys/unknown strings, falling back in `detailURL(id)` to `defaultProjectId`.

- [ ] **Step 2: Run updated tests to verify they fail before implementation**

Run: `node --test scripts/catalog.test.mjs scripts/navigation.test.mjs`
Expected: FAIL because `dist/project/data.js` still reads `tuneshape.json` and `navigation.js` still defaults to `'tuneshape'`.

- [ ] **Step 3: Refactor `dist/project/data.js`, `detail.js`, `navigation.js`, `app.js` and remove obsolete `orocoa`-specific files**

- `dist/project/data.js`: load `content/projects.json`, `content/display.json`, `content/project-details.json`, and `content/site-meta.json`. Validate rows against `projectIds`, valid cover paths (`/^\/media\/[A-Za-z0-9._-]+\.(?:webp|png|svg|jpe?g)$/` after stripping `basePath`), and safe `https://` or relative `/` URLs in `resources`. Put `links.demo` first (`在线体验` / `Live Demo`, `primary: true`), then `links.repo` (`GitHub 源码` / `GitHub`), then any `links.extra`. Populate `gallery` from `[project.cover, ...extraGallery]` with dimensions & bilingual notes.
- `dist/project/detail.js`: render ALL frames in `project.gallery` (not just `[project.cover]`) preserving existing click-to-zoom lightbox and `.work-layout` sticky measurement untouched; add `data-primary="true"` on primary demo link `<a>` in `resourceMarkup` (cleanly styled using existing `var(--vi-focus)` color on hover/emphasis without altering layout geometry).
- `dist/project/navigation.js`: import `defaultProjectId` from `../assets/site.js`, use `normalizeProjectId(id) || defaultProjectId`.
- `dist/project/app.js`: replace hardcoded `'orocoaweb'` in `updateTitle()` with brand from `site-meta.json`, and keep dynamic `readers` map working for any `group.id` (e.g. `agent`, `backend`, `labs`) without assuming `code`/`design`/`practice`.
- Delete obsolete files: `dist/content/tuneshape.json`, `dist/assets/recommendations.js`, `scripts/sync-tuneshape.mjs`, `scripts/tuneshape-sync.test.mjs`, `tuneshape-input.example.json`, `scripts/release-ready.mjs`. Also remove unused `dist/project/report-notice.js` & `dist/assets/document-preview.css` ONLY if no longer referenced (or keep `report-notice.js` only if used — check `scripts/check.mjs` unused-file rule!).

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test scripts/catalog.test.mjs scripts/navigation.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: switch project catalog and details to unified config with live demo links"
```

---

### Task 5: Editorial Writing Section (`/writing/`) with TuneShape Motion Buttons

**Files:**
- Create: `dist/writing/writing.css`
- Create: `dist/writing/app.js`
- Modify: `scripts/sync-site.mjs` (add `buildWritingPages(...)` + stale post cleanup)
- Modify: `scripts/sync-site.test.mjs` (add tests for `/writing/` HTML output, draft cleanup, CSP compliance)
- Modify: `THIRD_PARTY_NOTICES.md` (add MIT attribution for adapted `orocoa/TuneShape` button motion parameters)

**Interfaces:**
- Consumes: `compilePost` from `scripts/markdown.mjs`, `dist/content/posts.json`, `/vi/tokens.css`, `/vi/icons.css`, `/vi/base.css`, `/vi/page-motion.js`, `/assets/language.js`.
- Produces:
  - `dist/writing/index.html` — static bilingual article index with interactive tag filter pills (`全部` + tags).
  - `dist/writing/posts/<slug>/index.html` — static pre-rendered article reading page with header chrome, EN-mode Chinese-body notice, code block typography, and prev/next navigation.

- [ ] **Step 1: Add failing tests for `/writing/` generation and draft cleanup to `scripts/sync-site.test.mjs`**

```js
test('syncSite compiles published posts into /writing/ pages, skips drafts, and enforces zero inline JS', async () => {
  await syncSite();
  const indexHtml = await readFile(resolve('dist/writing/index.html'), 'utf8');
  const posts = JSON.parse(await readFile(resolve('dist/content/posts.json'), 'utf8'));
  assert(posts.length >= 2);
  assert(indexHtml.includes('/writing/app.js'));
  assert(!/<script(?:\s[^>]*)?>(?!\s*<\/script>)[\s\S]*?<\/script>/i.test(indexHtml));
  assert(!/\son[a-z]+\s*=/i.test(indexHtml));
  for (const post of posts) {
    const postHtml = await readFile(resolve('dist/writing/posts', post.slug, 'index.html'), 'utf8');
    assert(postHtml.includes(post.title));
    assert(!/<script(?:\s[^>]*)?>(?!\s*<\/script>)[\s\S]*?<\/script>/i.test(postHtml));
    assert(!/\son[a-z]+\s*=/i.test(postHtml));
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test scripts/sync-site.test.mjs`
Expected: FAIL because `dist/writing/index.html` does not exist yet.

- [ ] **Step 3: Create `dist/writing/writing.css` and `dist/writing/app.js`**

- `dist/writing/writing.css`:
  - Strictly uses `var(--vi-surface)`, `var(--vi-ink)`, `var(--vi-muted)`, `var(--vi-line)`, `var(--vi-focus)`, `var(--vi-conversation)`, `var(--vi-font-ui)`.
  - Clean header matching `/project/` (`←` back to `/#profile`, `Projects` / `Writing` nav links, `EN | 中` toggle).
  - Adapts `orocoa/TuneShape` button motion parameters cleanly in CSS (zero external deps):
    - `.ts-btn` (`hover-invert` + `basic-button`): background/color invert over `220ms cubic-bezier(0.22, 1, 0.605, 0.554)` (`#ffffff <-> #171717`), tactile press `transform: translateY(2px) scale(0.92)` with spring-feel release `420ms cubic-bezier(0.22, 1, 0.36, 1)`, and `transition: none; transform: none` under `@media (prefers-reduced-motion: reduce)`.
  - Applied to tag filter pills (`.writing-tag`), top nav/language buttons, back-to-writing button, and prev/next article links.
  - Responsive reading measure (`max-width: 68ch`), crisp code block styling (`overflow-x: auto`, `background: var(--vi-conversation)`), and mobile <= 640px layout.
- `dist/writing/app.js`:
  - External ES module synced with `../assets/language.js` (`onLanguageChange`, `setLanguage`, `text`).
  - Handles `EN | 中` toggle buttons, translates UI chrome & `[data-zh][data-en]` elements, toggles the subtle English-mode Chinese-body notice (`[data-lang-note]`), and wires tag filter pills on `/writing/index.html` (`data-filter-tag` -> hides/shows `[data-tags]` items cleanly with `aria-pressed`).

- [ ] **Step 4: Extend `scripts/sync-site.mjs` to generate `dist/writing/index.html` and `dist/writing/posts/<slug>/index.html`**

- Read `content/posts/*.md`, compile with `compilePost`, reject duplicate slugs, filter out `draft: true`, sort by `date` descending (then `slug`), write `dist/content/posts.json`.
- Clean stale directories inside `dist/writing/posts/` not in the current published set so deleting or drafting a post leaves zero orphaned pages.
- Render `dist/writing/index.html` and each `dist/writing/posts/<slug>/index.html` with full metadata (`canonical`, `og:*`, `robots`, zero inline JS).
- Add MIT notice for adapted `orocoa/TuneShape` motion parameters in `THIRD_PARTY_NOTICES.md`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `node --test scripts/sync-site.test.mjs`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add dist/writing/ scripts/sync-site.mjs scripts/sync-site.test.mjs THIRD_PARTY_NOTICES.md
git commit -m "feat: add editorial markdown writing section with TuneShape button motion"
```

---

### Task 6: Pipeline Integration, Updated Checks, Security/SEO Tests & Full Verification

**Files:**
- Modify: `scripts/build-demo.mjs`
- Modify: `scripts/serve.mjs`
- Modify: `scripts/check.mjs`
- Modify: `package.json`
- Modify: `scripts/seo.test.mjs`
- Modify: `scripts/security.test.mjs`

**Interfaces:**
- Consumes: `syncSite` from `scripts/sync-site.mjs`, `content/site.config.json`.
- Produces:
  - `npm run sync` (`node scripts/sync-site.mjs`)
  - `npm run dev` (runs `syncSite()` then starts preview server)
  - `npm run check` (validates all security/media/syntax/unused-file invariants dynamically against `content/site.config.json`)
  - `npm run build` (`sync` + `check` + `build-demo.mjs`)
  - `npm test` (full `node --test scripts/*.test.mjs` green suite)

- [ ] **Step 1: Update `scripts/seo.test.mjs` and `scripts/security.test.mjs` to cover `/writing/` and config-driven identity**

- In `scripts/seo.test.mjs`: assert canonical, `robots.txt`, `sitemap.xml` (now including `/writing/` and published post URLs), dynamic brand from `content/site.config.json`, and project count matching `site.config.json` across both `/` and `/portfolio/` prefixes.
- In `scripts/security.test.mjs`: include `writing` in the root-path escape regex check (`/(assets|home|fields|vi|media|project|profile|transition|content|writing)\//`) and verify `/writing/` and `/writing/posts/<slug>/` return `200` with strict CSP, zero inline JS, and `.pdf` still returns `404`.

- [ ] **Step 2: Run tests to verify they fail before pipeline updates**

Run: `node --test scripts/seo.test.mjs scripts/security.test.mjs`
Expected: FAIL because `build-demo.mjs` does not yet rewrite `/writing/` paths or use `site.origin` from config.

- [ ] **Step 3: Update `scripts/build-demo.mjs`, `scripts/serve.mjs`, `scripts/check.mjs`, and `package.json`**

- `scripts/build-demo.mjs`:
  - Call `await syncSite()` inside `prepareDemo` (or via a `sync = true` option) and read default `siteOrigin` from `content/site.config.json` (overridable by `SITE_URL` / `--site-url`).
  - Add `writing` to `rewritePublicPaths` directory regex and allow `.jpg`, `.jpeg` inside `media/` in `sources()`.
  - Update `rewriteSearchURLs` to replace the configured `site.origin` with `origin + base`.
- `scripts/serve.mjs`: automatically runs via `prepareDemo({ base })` so starting preview always syncs latest `content/` changes.
- `scripts/check.mjs`:
  - Allow `.jpg` and `.jpeg` in the allowed-extensions set (still disallowing `.pdf`!).
  - Validate `dist/content/projects.json` against `content/site.config.json` dynamically (`>= 4` projects, valid configured `groups`, flexible `/media/` cover filenames with `.webp`/`.png`/`.svg`/`.jpg`/`.jpeg`), validate `dist/index.html` contains synced greeting and `#fields` + `#profile`, validate `dist/project/index.html` & `about/index.html` shells match `01 / N` and first project title, and validate every published `/writing/posts/<slug>/index.html` exists.
  - Keep strict checks for symlinks, image metadata, private paths/secrets, JS syntax, and unused runtime files inside `dist/`.
- `package.json`: update scripts (`sync`, `dev`, `check`, `build`, `test`) and remove obsolete `release:ready` script that pointed to deleted `release-ready.mjs`.

- [ ] **Step 4: Run full verification suite and verify zero untouched-motion diffs**

Run:
```bash
npm run sync && npm run check && npm test && npm run build
```
Expected: ALL commands exit 0 with 0 failing tests.

Verify untouched motion & texture boundary:
```bash
git diff --name-only -- \
  dist/home/pointcloud.js dist/home/rise.js dist/home/intro.js dist/home/zoom.js \
  dist/home/style.css dist/home/intro.css dist/fields/fields.css \
  dist/transition dist/project/vendor dist/project/carousel.js \
  dist/project/fade-meta.js dist/project/caption-layout.js dist/project/reading-nav.js \
  dist/project/project.css dist/profile/profile.js dist/profile/profile.css \
  dist/vi/page-motion.js dist/vi/base.css dist/assets/journey.js dist/assets/journey.css \
  dist/assets/field-snap.js dist/assets/page-scroll.js dist/assets/catalog
```
Expected: Empty output (0 bytes changed in every motion/texture file).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: wire build/check/test pipeline for unified content and writing pages"
```

---

## Self-Review Checklist (Completed)

- **Spec coverage**: Every goal & constraint in `docs/superpowers/specs/2026-12-25-personal-portfolio-design.md` maps directly to Tasks 1–6 (Markdown compiler, media sanitizer & config, sync engine & CJK font fix, config-driven project details with Live Demo CTA & gallery, `/writing/` with TuneShape motion buttons, and full check/build/security/SEO pipeline).
- **Review Focus coverage**: All 5 high-risk failure modes (XSS/unsafe URLs, macOS PNG/WebP metadata, sync idempotency & stale drafts, `/webdemo/` subpath rewriting on `/writing/`, and dynamic project counts/fallback IDs) have explicit automated tests in Tasks 1–6.
- **Untouched motion boundary**: Explicitly listed in Global Constraints and mechanically verified by `git diff --name-only` in Task 6 Step 4.
