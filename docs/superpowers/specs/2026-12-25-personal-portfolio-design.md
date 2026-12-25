# Personal Portfolio Website Design (Built on `orocoa_web`)

## Intent & Why

Build a personal portfolio and writing website based on the `orocoa_web` static interactive template, tailored for **campus recruitment (校招)** in **AI Agent & Backend Engineering**:

- **Primary goal**: Serve as a resume-linked portfolio that lets interviewers immediately gauge engineering quality, read concise project introductions, and click directly into live deployed demos (plus source repositories) to try the work firsthand.
- **Secondary goal**: Provide a native, matching **Writing / Notes (文章与想法)** section on the same site for publishing technical articles and thoughts over time.
- **Growth-first constraint**: The owner currently has 1 project ready and will continue building more over time. The site must look complete and polished immediately using well-crafted preset slots, while making it effortless to replace presets, add new projects, and publish new Markdown articles later without touching layout or animation code.

## Goals, Non-Goals, and Anti-Goals

### Goals
1. **100% motion & visual fidelity**: Preserve `orocoa_web`'s entire visual aesthetic and motion choreography without cuts — 3D Three.js point-cloud hero, Selected Work staggered glyph & color-reveal hover, 3D device scroll transition, WebGL viscous ring carousel (`All work`), project detail zoom/reading layout, and Profile arrival sequence.
2. **Single-source, build-time content sync**: Replace the template's 7-file manual editing workflow with a clean content source (`content/site.config.json` + `content/posts/*.md`) synced into `dist/` by a zero-dependency Node script (`scripts/sync-site.mjs`), automatically invoked by preview and build commands.
3. **Live-demo-first project details**: Every project supports direct external links (`在线体验 ↗` / `Live Demo ↗` as primary CTA, `GitHub 源码 ↗`, and optional extra links), structured engineering facts (tech stack, architecture highlights, status), and optional multi-image galleries.
4. **Integrated Markdown Writing section (`/writing/`)**: Add a static articles index and reading view styled with the exact same visual tokens (`vi/tokens.css`, `vi/base.css`, `vi/page-motion.js`) and bilingual switcher.
5. **Campus-recruitment-ready Profile & defaults**: Default language set to Simplified Chinese (`zh`) with working `EN | 中` toggle; remove `orocoa` demo copy from UI (while keeping required third-party notices in `LICENSES/` and `THIRD_PARTY_NOTICES.md`) and replace with clean, editable campus-recruiting identity & preset slots.
6. **Self-contained, zero-dependency, secure**: Keep Node.js 22+ zero-`npm install` runtime, strict CSP (no inline scripts or inline event handlers), `DEMO_BASE` prefix compatibility (`/` and `/<subpath>/`), and updated automated checks/tests.

### Non-Goals
- No CMS, database, backend API, authentication, or comment system.
- No migration to React/Next.js/Vite or external npm packages.
- No redesign of the 3D point cloud model, 3D device transition models, or WebGL ring shader mechanics.

### Anti-Goals (Failure Conditions)
- Breaking or degrading any original `orocoa_web` animation, transition, or mobile responsiveness.
- Introducing first-paint flicker or SEO regression by dynamically hydrating homepage hero/selected-work text only after client-side fetch.
- Leaving `orocoa` personal branding/links in visible user-facing slots, or leaving broken Chinese glyph rendering for characters outside the template's old subsetted font.
- Requiring the user to edit HTML/JS across multiple files just to add a project or publish an article.

## Constraints

- **Runtime**: Node.js >= 22, zero third-party npm dependencies.
- **Security**: Must continue passing `scripts/security.test.mjs` — strict CSP (`script-src 'self'`, `img-src 'self' data: blob:`, no inline JS, no inline `on*=` attributes), safe URL validation (`https://` or relative `/` only across projects and Markdown links; `mailto:` permitted only in `profile.connectLinks`), HTML escaping for all generated content, and safe path handling under arbitrary `DEMO_BASE` prefixes. *(Builder call: keep `img-src 'self' data: blob:` strict so Markdown images use local `/media/...` files rather than relaxing CSP for third-party image hosts, and reject `http://` links everywhere.)*
- **Deployment**: Must continue producing a self-contained static export via `npm run build` (`scripts/build-demo.mjs`) with both `--base=/` (custom domain / Vercel / Cloudflare Pages / GitHub user site) and `--base=/subpath/` (project subpath).
- **Fonts**: *(Builder call)* Keep `BricolageGrotesque-VF.woff2` for Latin/numerals, and replace the partial `DemoHan.*.woff2` subset in `--vi-font-ui` with uniform system CJK sans-serifs (`"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif`). Removing the partial subset prevents mixed-weight Chinese rendering (where old demo glyphs used Source Han Sans while new glyphs fell back to system fonts) without adding a Python/`fonttools` build dependency.
- **Media & Resume**: *(Builder call)* Keep `.pdf` excluded from public `dist/` by default (the user's resume links *to* this site; if they also link a resume from Profile, use an external `https://` URL). Allow `.webp`, `.png`, `.svg`, `.jpg`, and `.jpeg` inside `content/media/`; `scripts/sync-site.mjs` strips non-essential PNG text/metadata chunks (`eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`) and WebP metadata chunks (`EXIF`, `XMP `, `ICCP`) when copying from `content/media/` to `dist/media/` so standard macOS screenshots work out of the box while keeping `scripts/check.mjs` privacy checks green.
- **Strict Untouched Motion & Texture Boundary**: Do NOT modify any animation, shader, scroll, or visual-texture runtime files: `dist/home/pointcloud.js`, `dist/home/rise.js`, `dist/home/intro.js`, `dist/home/zoom.js`, `dist/home/style.css`, `dist/home/intro.css`, `dist/fields/fields.css`, `dist/transition/*`, `dist/project/vendor/*`, `dist/project/carousel.js`, `dist/project/fade-meta.js`, `dist/project/caption-layout.js`, `dist/project/reading-nav.js`, `dist/project/project.css`, `dist/profile/profile.js`, `dist/profile/profile.css`, `dist/vi/page-motion.js`, `dist/vi/base.css`, `dist/assets/journey.js`, `dist/assets/journey.css`, `dist/assets/field-snap.js`, `dist/assets/page-scroll.js`, `dist/assets/catalog/*`. Only content/copy hooks, data loading, font fallback safety, and the additive `/writing/` route are touched.
- **Licenses**: Retain `LICENSE`, `LICENSES/`, and `THIRD_PARTY_NOTICES.md` unmodified as required by upstream MIT/OFL licenses.

## Approaches Considered

1. **Approach A — Replace `All work` WebGL ring with a filterable card gallery + build-time sync + Markdown `/writing/`**
   - *Trade-offs*: Highest scannability when there are only 2–4 real projects; loses the WebGL ring carousel.
   - *Why not picked*: User explicitly loves the WebGL ring carousel and requires zero cuts to original motion and style.
2. **Approach B — Keep 100% of original motion (including WebGL ring carousel) + build-time single-source sync + preset slots + Markdown `/writing/` (Picked)**
   - *Trade-offs*: Preserves every animation and visual detail with zero runtime overhead; requires running the sync step when editing content (automated inside `dev`/`build`), diverges from upstream `orocoa_web` git history, and uses preset placeholder slots in the ring while the user builds out more real projects.
   - *Why picked*: Matches user's exact preference to keep the ring carousel and full visual style intact while keeping future content updates effortless.
3. **Approach C — Minimal copy/link swap in place + external blog link**
   - *Trade-offs*: Fastest initial edit, but preserves the 7-file editing friction and splits articles onto an external platform.
   - *Why not picked*: Does not fulfill on-site writing or easy incremental project additions.

## Architecture & Content Model

### 1. Single Source of Truth (`content/`)

All editable personal content lives under a top-level `content/` directory (outside `dist/` so raw Markdown/config sources are never leaked as unapproved public files):

```text
content/
├── site.config.json        # Site metadata, hero greeting, profile, groups, and projects
├── media/                  # Optional user-added covers/screenshots (synced into dist/media/)
└── posts/                  # Markdown articles & thoughts (.md with frontmatter)
    ├── 01-agent-architecture-notes.md
    └── 02-backend-engineering-thoughts.md
```

#### `content/site.config.json` Schema
- `site`:
  - `brand`: short brand/handle name (used in `<title>`, OG tags, schema)
  - `origin`: default production HTTPS origin (e.g. `https://example.com/`)
  - `defaultLanguage`: `"zh"` (supported: `"zh" | "en"`)
  - `title`: `{ zh, en }`
  - `description`: `{ zh, en }`
- `hero`:
  - `greeting`: `{ zh: [line1, line2], en: [line1, line2] }` (e.g. `["你好，", "我是 ..."]`)
  - `exploreLabel`: `{ zh, en }`
  - `prompt`: `{ zh: [line1, line2], en: [line1, line2] }` (the Selected Work headline)
- `groups`: ordered array of project categories for `All work` navigation:
  - `{ id: "agent", label: "AI Agent", labelZh: "AI Agent" }`
  - `{ id: "backend", label: "Backend & Systems", labelZh: "后端与系统" }`
  - `{ id: "labs", label: "Tools & Labs", labelZh: "工程实验" }`
- `projects`: ordered array of project records (19 preset slots initially — 6 `agent`, 8 `backend`, 5 `labs` — preserving the exact 19-card WebGL ring spacing, goo-thread physics, and existing `dist/media/*.webp` covers until replaced one by one; the first 4 items with `featured: true` populate Homepage Selected Work; adding/removing projects later works cleanly without hardcoded count limits):
  - `id`: URL-safe slug (`^[a-z0-9][a-z0-9-]*$`)
  - `group`: one of `groups[].id`
  - `featured`: boolean (exactly 4 featured items appear in Homepage Selected Work; order follows array order)
  - `year`: string (e.g. `"2026"` or `"WIP"`)
  - `cover`: path under `/media/...` (relative to `dist/`), plus optional `coverSmall`, `width`, `height`, `carouselFit` (`"cover" | "contain"`), `monochrome` (boolean, default `false`)
  - `gallery`: optional array of additional `{ src, width, height, noteZh, noteEn }` frames shown below the cover in the detail view
  - `zh` & `en`:
    - `title`: string
    - `category`: string
    - `tagline`: 1–2 short lines for Homepage Selected Work
    - `summary`: 1-line subtitle on the project detail page
    - `description`: string[] (paragraphs on the detail page)
    - `facts`: array of `[label, value]` pairs (e.g., 方向 / 技术栈 / 核心亮点 / 状态)
  - `links`:
    - `demo`: optional `{ url, labelZh?, labelEn? }` — rendered first as primary CTA (`在线体验 ↗` / `Live Demo ↗`)
    - `repo`: optional `{ url, labelZh?, labelEn? }` — rendered as `GitHub 源码 ↗` / `Source Code ↗`
    - `extra`: optional array of `{ url, labelZh, labelEn }`
- `profile`:
  - `name`, `role`: `{ zh, en }`, `tagline`: `{ zh, en }`, `timezoneLabel`: `{ zh, en }`
  - `education`: array of `{ primaryZh, secondaryZh, primaryEn, secondaryEn }` (school/major, graduation year, core stack)
  - `connectLinks`: array of `{ labelZh, labelEn, url }` (GitHub, Email `mailto:`, Resume, Writing `/writing/`, etc.)
  - `contactDialog`: `{ triggerZh, triggerEn, titleZh, titleEn, items: [{ labelZh, labelEn, value, url? }], noteZh, noteEn }` (replaces the old `wechat-dialog` GitHub-only modal with a clean campus-recruiting quick-contact / project links dialog)
  - `highlightsTitle`: `{ zh, en }` (3rd column — featured projects or latest highlights)
  - `highlights`: array of `{ title, descZh, descEn, url }`
  - `statements`: `{ zh: string[], en: string[] }` (3 editorial paragraphs at bottom of Profile; allows safe `<strong>` emphasis only)

#### `content/posts/*.md` Format
*(Builder call: single-language body per article to keep writing effortless; UI chrome, `title`/`titleEn`, and `summary`/`summaryEn` switch with `EN | 中`, tags remain single-language strings as authored, and English view displays a subtle note when reading a Chinese article body.)*

Simple frontmatter delimited by `---`:
```markdown
---
slug: agent-workflow-notes
date: 2026-12-25
title: 从零设计一个可控的 AI Agent 工作流
titleEn: Designing a Controllable AI Agent Workflow
summary: 记录我在构建工具调用与状态编排时的踩坑与取舍。
summaryEn: Notes on tool calling, state orchestration, and reliability trade-offs.
tags: AI Agent, 工程实践
draft: false
---

正文支持标准 Markdown（标题、段落、列表、引用、代码块、行内代码、加粗/斜体、链接、图片）……
```

### 2. Build-Time Sync Pipeline (`scripts/sync-site.mjs`)

Running `node scripts/sync-site.mjs` (automatically executed before `scripts/serve.mjs` and `scripts/build-demo.mjs`, and exposed as `npm run sync`) validates `content/site.config.json` and `content/posts/*.md` and regenerates the synchronized outputs inside `dist/`:

1. **Copies custom user media** from `content/media/` into `dist/media/` (if present), stripping metadata chunks (`eXIf`/`tEXt`/`zTXt`/`iTXt`/`tIME` in PNG; `EXIF`/`XMP `/`ICCP` in WebP) on copy, without deleting existing preset covers still referenced by `site.config.json`.
2. **Generates `dist/content/` data payloads**:
   - `dist/content/projects.json` (carousel & cover catalog)
   - `dist/content/display.json` (bilingual ring metadata)
   - `dist/content/project-details.json` (full bilingual descriptions, facts, galleries, and demo/repo links — replacing the hardcoded `tuneshape.json` + `recommendations.js` coupling)
   - `dist/content/posts.json` (sorted non-draft article index)
   - `dist/content/site-meta.json` (site title/brand & language copy used by shared scripts)
3. **Syncs runtime JS & static HTML shells** (so first paint, SEO, and no-JS fallback match 100% with zero flash):
   - Updates `dist/assets/site.js` (`projectIds`, `defaultProjectId`)
   - Updates `dist/assets/language.js` default language from `site.defaultLanguage`
   - Updates `dist/home/greeting.js`, `dist/home/copy.js`, `dist/fields/fields.js`, `dist/profile/copy.js`, and `dist/project/copy.js` from `site.config.json`
   - Updates `dist/index.html` (head metadata, hero greeting, 4 featured Selected Work cards, Writing link beside `All work`, Profile columns/links/statements/dialog)
   - Updates `dist/project/index.html` and `dist/project/about/index.html` (static project count `01 / N`, initial project title, project list nav grouped by `groups`, and header navigation)
   - Updates `dist/sitemap.xml` (includes `/`, `/project/`, `/writing/`, and each published `/writing/posts/<slug>/`)
4. **Compiles Markdown posts into static `/writing/` pages**:
   - `dist/writing/index.html` — list of all published articles with tag filter (pure client-side JS module in `dist/writing/app.js`), date, reading time, summary, and language toggle.
   - `dist/writing/posts/<slug>/index.html` — pre-rendered article reading page with back-to-list link, previous/next article navigation, clean editorial typography, styled code blocks, and language toggle.
   - Safe zero-dependency Markdown compiler in `scripts/markdown.mjs`: escapes raw HTML, validates link URLs (`https://` or relative `/`) and image URLs (local `/media/...` only, matching strict CSP `img-src 'self'`), and emits semantic HTML (`h2–h4`, `p`, `ul`, `ol`, `blockquote`, `pre > code`, `hr`, `a`, `img`, `strong`, `em`, `code`).

### 3. Frontend Upgrades & Navigation Integration

- **Homepage (`dist/index.html`)**:
  - Hero 3D point cloud and greeting stay untouched in layout/motion; default greeting reflects `site.config.json` in Chinese (or English when toggled).
  - Selected Work (`#fields`): keeps the exact 4-item vertical grid, `1536 × 1024` layout geometry, and hover motion 100% untouched so both `#fields` and the 3D device projection remain pixel-identical to the original template.
  - Profile (`#profile`): keeps the exact 3-column layout (`CONNECT` / `BACKGROUND` / `HIGHLIGHTS`) and 3 bottom editorial statements, populated with campus-recruiting copy, GitHub/Email/Writing (`/writing/`) links, latest articles/projects highlights, and quick-contact modal.
- **Project Gallery & Detail (`dist/project/`)**:
  - `All work` WebGL ring carousel (`dist/project/vendor/viscose/`) remains completely untouched in visual behavior.
  - `dist/project/data.js` reads the unified `dist/content/project-details.json` (plus `projects.json` & `display.json`) instead of hardcoded `orocoa`/`tuneshape` URL regexes.
  - `dist/project/detail.js` renders **all frames in `project.gallery`** (defaulting to `[project.cover]`) and renders each project's `resources` with the **Live Demo link (`在线体验 ↗`)** highlighted first as a clear primary action, followed by GitHub repo and any custom links. Supports `mailto:`? No — project resources stay `https://` or relative `/` for strict URL safety.
  - Header navigation on `/project/` stays clean and adds a subtle link to `/writing/` (or keeps the 2-tab switch `About | Project` intact while letting the back button return cleanly to `/#fields`). *Builder decision*: keep `/project/`'s 2-tab pill (`About | Project`) strictly untouched so the sliding pill indicator (`reading-nav.js`) keeps its exact geometry and motion!
- **Writing Section (`dist/writing/`)**:
  - Shared tokens & motion: imports `/vi/tokens.css`, `/vi/icons.css`, `/vi/base.css`, `/vi/page-motion.js`, and `/assets/language.js`.
  - Interactive button motion: adapts `orocoa/TuneShape` (MIT) `hover-invert` (`220ms cubic-bezier(0.22, 1, 0.605, 0.554)` monochrome invert) and `basic-button` (`420ms cubic-bezier(0.22, 1, 0.36, 1)` tactile `translateY(2px) scale(0.92)` press feedback, instant under `prefers-reduced-motion: reduce`) for `/writing/` buttons, filter pills, and prev/next navigation, keeping visual texture cohesive with `orocoa_web`.
  - Top header mirrors `/project/`'s clean chrome: left back-to-home chevron (`←`), center navigation (`Projects` / `Writing`), right `EN | 中` language toggle.
  - Index view: minimalist editorial list with tag filter pills (`全部` + extracted tags), date, title, summary, and subtle hover hairline motion.
  - Post view: comfortable reading measure (`max-width: 68ch`), crisp typography, monospace code blocks with subtle surface fill (`var(--vi-conversation)`), back to `/writing/`, and prev/next article links.

### 4. Prefix Rewriting, Checks, and Tests

- **`scripts/build-demo.mjs`**:
  - Add `writing` to `rewritePublicPaths` regex so `--base=/webdemo/` and `--base=/` both rewrite `/writing/...` paths cleanly.
  - Replace hardcoded `https://webdemo.kai-nex.com/` with the configured `site.origin` from `content/site.config.json`.
  - Automatically invoke `syncSite()` before packaging (or keep `sync` composable and called by `dev` & `build`).
- **`scripts/check.mjs`**:
  - Preserve all security & quality checks (no symlinks, allowed extensions, no EXIF/XMP image metadata, no local home-directory paths or secret leaks, JS syntax check, unused runtime file check, cover existence check).
  - Update project/content assertions to validate against `content/site.config.json` dynamically (arbitrary project count >= 4, flexible `/media/` filenames with `.webp`/`.png`/`.svg`/`.jpg`/`.jpeg`, valid `groups`, and valid `/writing/` generated pages) instead of hardcoded `I'm orocoa`, `19` projects, or `TuneShape`.
- **Tests (`scripts/*.test.mjs`)**:
  - Update `catalog.test.mjs`, `navigation.test.mjs`, `seo.test.mjs`, and `security.test.mjs` to reflect the config-driven catalog, default Chinese behavior, and `/writing/` routes.
  - Add dedicated unit tests (`scripts/sync-site.test.mjs` / `scripts/markdown.test.mjs`) covering Markdown rendering, XSS/unsafe-URL stripping, config validation, and end-to-end sync idempotency.

## Decisions Left to the Builder

- Exact CSS spacing/responsive breakpoints for `/writing/` (must adhere to `vi/tokens.css` and mobile <= 640px usability).
- Exact copy of the 12 preset AI Agent / Backend / Labs project placeholders and the 2 starter Markdown posts (must be realistic, tasteful Chinese+English engineering templates clearly easy to replace).
- Whether `sync-site.mjs` updates `dist/index.html` via clean template markers (`<!-- SYNC:START ... -->`) or full deterministic rendering (markers recommended so untouched animation markup remains crystal clear and diffable).
- Removing obsolete `orocoa`-specific files (`scripts/sync-tuneshape.mjs`, `scripts/tuneshape-sync.test.mjs`, `tuneshape-input.example.json`, `dist/content/tuneshape.json`, `dist/assets/recommendations.js` if unused) once replaced by the unified sync pipeline, while keeping `scripts/check.mjs` unused-file check passing.
