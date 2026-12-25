import { readdir, readFile, writeFile, mkdir, rm, rename } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compilePost } from './markdown.mjs';
import { syncMediaDirectory } from './media-sanitize.mjs';

const defaultRoot = resolve(import.meta.dirname, '..');

async function writeAtomic(filePath, content) {
  try {
    const existing = await readFile(filePath, 'utf8');
    if (existing === content) return;
  } catch {}
  const tmp = `${filePath}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
  await writeFile(tmp, content, 'utf8');
  await rename(tmp, filePath);
}

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

// Allow only <strong>, </strong>, <br>, and &nbsp; inside authored statement/note copy.
function sanitizeRichInline(raw) {
  const slots = [];
  const placeholder = tag => {
    const idx = slots.push(tag) - 1;
    return `\u0000TAG${idx}\u0000`;
  };
  const tokenized = String(raw ?? '')
    .replace(/<strong>/gi, () => placeholder('<strong>'))
    .replace(/<\/strong>/gi, () => placeholder('</strong>'))
    .replace(/<br\s*\/?>/gi, () => placeholder('<br>'))
    .replace(/&nbsp;/g, () => placeholder('&nbsp;'));
  return escapeHtml(tokenized).replace(/\u0000TAG(\d+)\u0000/g, (_, idx) => slots[Number(idx)]);
}

const isSafeWebUrl = url => typeof url === 'string' && /^(?:https:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>]*)$/.test(url.trim());
const isSafeContactUrl = url => typeof url === 'string' && /^(?:https:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>]*|mailto:[^\s"'<>]+@[^\s"'<>]+)$/.test(url.trim());
const isSafeCover = path => typeof path === 'string' && /^\/media\/[A-Za-z0-9._-]+\.(?:webp|png|svg|jpe?g)$/i.test(path);

function replaceMarker(source, name, content, commentStyle = 'html') {
  const start = commentStyle === 'js' ? `/* SYNC:${name}-START */` : `<!-- SYNC:${name}-START -->`;
  const end = commentStyle === 'js' ? `/* SYNC:${name}-END */` : `<!-- SYNC:${name}-END -->`;
  const startIdx = source.indexOf(start);
  const endIdx = source.indexOf(end);
  if (startIdx < 0 || endIdx < 0 || endIdx < startIdx) {
    throw Error(`Missing sync marker ${name}`);
  }
  return `${source.slice(0, startIdx + start.length)}\n${content}\n${source.slice(endIdx)}`;
}

function linkAttrs(url) {
  return url.startsWith('https://') ? ' target="_blank" rel="noopener noreferrer"' : '';
}

export function validateConfig(config) {
  if (!config || typeof config !== 'object') throw Error('Invalid config object');
  const { site, hero, groups, projects, profile } = config;
  if (!site?.brand?.trim()) throw Error('Missing site.brand');
  if (!['zh', 'en'].includes(site.defaultLanguage)) throw Error('Invalid site.defaultLanguage');
  if (typeof site.origin !== 'string' || !/^https:\/\/[^/\s]+\/$/.test(site.origin)) {
    throw Error(`Invalid site.origin: ${site.origin}`);
  }
  if (!Array.isArray(hero?.greeting?.zh) || hero.greeting.zh.length !== 2 || !Array.isArray(hero?.greeting?.en) || hero.greeting.en.length !== 2) {
    throw Error('hero.greeting.zh and hero.greeting.en must each have 2 lines');
  }
  if (!Array.isArray(groups) || groups.length === 0) throw Error('groups must be a non-empty array');
  const groupIds = new Set(groups.map(g => g.id));
  if (!Array.isArray(projects) || projects.length < 4) throw Error('At least 4 projects are required');

  const seenIds = new Set();
  let featuredCount = 0;
  for (const project of projects) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(project.id || '')) throw Error(`Invalid project id: ${project.id}`);
    if (seenIds.has(project.id)) throw Error(`Duplicate project id: ${project.id}`);
    seenIds.add(project.id);
    if (!groupIds.has(project.group)) throw Error(`Unknown group "${project.group}" on project "${project.id}"`);
    if (project.featured) featuredCount++;
    if (!isSafeCover(project.cover)) throw Error(`Invalid cover path on "${project.id}": ${project.cover}`);
    if (project.coverSmall && !isSafeCover(project.coverSmall)) throw Error(`Invalid coverSmall path on "${project.id}"`);
    if (!Number.isInteger(project.width) || !Number.isInteger(project.height) || project.width <= 0 || project.height <= 0 || project.width > 4096 || project.height > 4096) {
      throw Error(`Invalid cover dimensions on "${project.id}"`);
    }
    if (!['cover', 'contain'].includes(project.carouselFit)) throw Error(`Invalid carouselFit on "${project.id}"`);
    for (const lang of ['zh', 'en']) {
      if (!project[lang]?.title || !project[lang]?.category || !project[lang]?.summary || !Array.isArray(project[lang]?.description)) {
        throw Error(`Missing ${lang} copy on "${project.id}"`);
      }
    }
    if (project.links?.demo?.url && !isSafeWebUrl(project.links.demo.url)) {
      throw Error(`Invalid URL for demo on "${project.id}": ${project.links.demo.url}`);
    }
    if (project.links?.repo?.url && !isSafeWebUrl(project.links.repo.url)) {
      throw Error(`Invalid URL for repo on "${project.id}": ${project.links.repo.url}`);
    }
    for (const extra of project.links?.extra || []) {
      if (!isSafeWebUrl(extra.url)) throw Error(`Invalid URL for extra link on "${project.id}": ${extra.url}`);
    }
    for (const frame of project.gallery || []) {
      if (!isSafeCover(frame.src)) throw Error(`Invalid gallery media path on "${project.id}": ${frame.src}`);
      if (frame.width !== undefined && (!Number.isInteger(frame.width) || frame.width <= 0 || frame.width > 4096)) {
        throw Error(`Invalid gallery width on "${project.id}"`);
      }
      if (frame.height !== undefined && (!Number.isInteger(frame.height) || frame.height <= 0 || frame.height > 4096)) {
        throw Error(`Invalid gallery height on "${project.id}"`);
      }
    }
  }
  if (featuredCount !== 4) throw Error(`Exactly 4 featured projects are required, found ${featuredCount}`);

  if (!profile?.name) throw Error('Missing profile.name');
  for (const field of ['role', 'subtitle', 'timezoneNote', 'connectHeading', 'backgroundHeading', 'highlightsHeading']) {
    if (!profile[field]?.zh || !profile[field]?.en) throw Error(`Missing profile.${field}.{zh,en}`);
  }
  if (!Array.isArray(profile.education) || profile.education.length === 0) throw Error('Missing profile.education');
  if (!Array.isArray(profile.connectLinks)) throw Error('Missing profile.connectLinks');
  if (!Array.isArray(profile.highlights)) throw Error('Missing profile.highlights');
  if (!profile.contactDialog?.triggerZh || !profile.contactDialog?.triggerEn || !profile.contactDialog?.titleZh || !profile.contactDialog?.titleEn || !Array.isArray(profile.contactDialog?.items)) {
    throw Error('Missing profile.contactDialog fields');
  }
  if (!Array.isArray(profile.statements?.zh) || !Array.isArray(profile.statements?.en) || profile.statements.zh.length !== profile.statements.en.length) {
    throw Error('Missing or mismatched profile.statements.{zh,en}');
  }
  if (profile.subtitleUrl && !isSafeWebUrl(profile.subtitleUrl)) throw Error(`Invalid URL for profile.subtitleUrl`);
  for (const link of profile.connectLinks) {
    if (!isSafeContactUrl(link.url)) throw Error(`Invalid URL in profile.connectLinks: ${link.url}`);
  }
  for (const item of profile.contactDialog.items) {
    if (item.url && !isSafeContactUrl(item.url)) throw Error(`Invalid URL in profile.contactDialog.items: ${item.url}`);
  }
  for (const item of profile.highlights) {
    if (!isSafeWebUrl(item.url)) throw Error(`Invalid URL in profile.highlights: ${item.url}`);
  }
  return config;
}

function buildPromptMarkup(lines) {
  let idx = 0;
  const lineMarkup = lines.map(copy => {
    const chars = [...copy].map(ch => {
      const rendered = ch === ' ' ? '&nbsp;' : escapeHtml(ch);
      return `<span class="fields-prompt-mask"><span class="fields-prompt-char" data-prompt-char="${idx++}">${rendered}</span></span>`;
    }).join('');
    return `<span class="fields-prompt-line" aria-hidden="true">${chars}</span>`;
  }).join('');
  return `<header class="fields-header"><h2 id="fields-title" aria-label="${escapeHtml(lines.join(' '))}">${lineMarkup}</h2></header>`;
}

function buildFeaturedMarkup(featured) {
  const items = featured.map((project, index) => {
    const num = String(index + 1).padStart(2, '0');
    const lines = (project.en.tagline || [project.en.summary]).map(l => `<span class="field-copy-line">${escapeHtml(l)}</span>`).join('');
    const srcset = project.coverSmall ? ` srcset="${escapeHtml(project.coverSmall)} 768w, ${escapeHtml(project.cover)} ${project.width}w"` : '';
    return `            <a class="field" data-work="${escapeHtml(project.id)}" href="/project/about/?project=${escapeHtml(project.id)}" aria-label="${escapeHtml(project.en.title)} — View project">
              <span class="field-number" aria-hidden="true">${num}</span>
              <div class="field-content"><h3 class="field-title">${escapeHtml(project.en.title)}</h3><p class="field-description">${lines}</p></div>
              <div class="field-image"><img src="${escapeHtml(project.cover)}"${srcset} sizes="(max-width: 520px) 22.75vw, (max-width: 1100px) 24.5vw, min(18.75vw, 28.125vh)" alt="" width="240" height="144" decoding="async"></div>
            </a>`;
  }).join('\n');
  return `          <nav class="field-grid" aria-label="Selected work">\n${items}\n          </nav>`;
}

function buildProfileMarkup(profile) {
  const connectItems = profile.connectLinks.map((link, i) =>
    `              <li data-connect-index="${i}"><a href="${escapeHtml(link.url)}"${linkAttrs(link.url)}>${escapeHtml(link.labelEn)}</a></li>`
  ).join('\n');
  const eduItems = profile.education.map(edu =>
    `              <p>${escapeHtml(edu.primaryEn)}<span>${escapeHtml(edu.secondaryEn)}</span></p>`
  ).join('\n');
  const highlightItems = profile.highlights.map((item, i) =>
    `              <li data-highlight-index="${i}"><a href="${escapeHtml(item.url)}"${linkAttrs(item.url)}><strong>${escapeHtml(item.titleEn || item.title)}</strong><span>${escapeHtml(item.descEn)}</span></a></li>`
  ).join('\n');
  const statements = profile.statements.en.map(s =>
    `        <p class="profile-statement">${sanitizeRichInline(s)}</p>`
  ).join('\n');

  return `  <section id="profile" class="profile-scene" aria-label="About ${escapeHtml(profile.name)}" tabindex="-1">
    <div class="profile-stage">
      <div class="profile-opening" aria-hidden="true"></div>
      <div class="profile-dots" aria-hidden="true"><i class="profile-dot"></i><i class="profile-dot"></i><i class="profile-dot"></i></div>
      <div class="profile-columns">
        <section class="profile-column profile-column--connect" aria-labelledby="connect-title">
          <h2 class="profile-heading" id="connect-title"><span class="profile-heading-label">${escapeHtml(profile.connectHeading.en)}</span></h2>
          <div class="profile-details">
            <ul class="profile-links">
${connectItems}
              <li><button id="open-wechat" type="button" aria-haspopup="dialog" aria-controls="wechat-dialog">${escapeHtml(profile.contactDialog.triggerEn)}</button></li>
            </ul>
            <p class="profile-timezone">${sanitizeRichInline(profile.timezoneNote.en)}</p>
          </div>
        </section>
        <section class="profile-column profile-column--background" aria-labelledby="background-title">
          <h2 class="profile-heading" id="background-title"><span class="profile-heading-label">${escapeHtml(profile.backgroundHeading.en)}</span></h2>
          <div class="profile-details">
            <p class="profile-name">${escapeHtml(profile.name)}</p>
            <p class="profile-role">${escapeHtml(profile.role.en)}</p>
            <p class="profile-year"><a class="profile-school-link" href="${escapeHtml(profile.subtitleUrl || '/project/')}"${linkAttrs(profile.subtitleUrl || '/project/')}>${escapeHtml(profile.subtitle.en)}</a></p>
            <p class="profile-location"><span class="profile-country">UTC+8: </span><time id="beijing-time" class="profile-clock" aria-label="Current time in Beijing">UTC+8</time></p>
            <div class="profile-education">
${eduItems}
            </div>
          </div>
        </section>
        <section class="profile-column profile-column--recognition" aria-labelledby="recognition-title">
          <h2 class="profile-heading" id="recognition-title"><span class="profile-heading-label">${escapeHtml(profile.highlightsHeading.en)}</span></h2>
          <div class="profile-details">
            <ul class="profile-awards">
${highlightItems}
            </ul>
          </div>
        </section>
      </div>
      <div class="profile-statements" aria-label="About ${escapeHtml(profile.name)}">
${statements}
      </div>
    </div>
  </section>`;
}

function buildDialogMarkup(dialog) {
  const items = dialog.items.map((item, i) => {
    const label = `${escapeHtml(item.labelEn)} ↗`;
    return item.url
      ? `<li data-dialog-index="${i}"><a href="${escapeHtml(item.url)}"${linkAttrs(item.url)}>${label}</a></li>`
      : `<li data-dialog-index="${i}"><span>${escapeHtml(item.labelEn)}</span></li>`;
  }).join('');
  return `  <dialog class="wechat-dialog" id="wechat-dialog" aria-labelledby="wechat-title" data-lenis-prevent>
    <div class="wechat-dialog-header"><h2 id="wechat-title">${escapeHtml(dialog.titleEn)}</h2><button class="wechat-close vi-icon-control" type="button" aria-label="Close ${escapeHtml(dialog.titleEn)}" autofocus><span class="vi-icon" data-icon="close" aria-hidden="true"></span></button></div>
    <ul class="profile-repositories">${items}</ul>
    <p class="wechat-handle">${escapeHtml(dialog.noteEn)}</p>
  </dialog>`;
}

function buildProjectListNav(groups, projects) {
  const indexById = new Map(projects.map((p, idx) => [p.id, idx]));
  return groups.map(group => {
    const choices = projects
      .filter(p => p.group === group.id)
      .map(p => {
        const num = String(indexById.get(p.id) + 1).padStart(2, '0');
        return `<a class="project-choice" href="/project/about/?project=${escapeHtml(p.id)}"><span>${num}</span><span>${escapeHtml(p.en.title)}</span></a>`;
      }).join('');
    return `<div class="project-group" role="group" aria-label="${escapeHtml(group.label)}">${choices}</div>`;
  }).join('');
}

function buildProjectHead(config, { isAbout }) {
  const { site, projects } = config;
  const lang = site.defaultLanguage;
  const pageTitle = isAbout
    ? (lang === 'zh' ? `项目详情 — ${site.brand}` : `Project details — ${site.brand}`)
    : (lang === 'zh' ? `全部作品 — ${site.brand}` : `All work — ${site.brand}`);
  const desc = site.description[lang] || site.description.en;
  const path = isAbout ? 'project/about/' : 'project/';
  const robots = isAbout ? 'noindex, follow' : 'index, follow, max-image-preview:large';
  const ogImage = `${site.origin}${projects[0].cover.replace(/^\//, '')}`;
  return `  <title>${escapeHtml(pageTitle)}</title><link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon-orocoa-20260929.png"><meta name="description" content="${escapeHtml(desc)}">
  <link rel="icon" type="image/png" href="/assets/favicon-orocoa-20260929.png">
  <link rel="stylesheet" href="/vi/tokens.css"><link rel="stylesheet" href="/vi/icons.css"><link rel="stylesheet" href="/vi/base.css">
  <link rel="stylesheet" href="/project/project.css"><link rel="stylesheet" href="/assets/project-cta.css">
  <script type="module" src="/project/app.js"></script>
  <script type="module" src="/vi/page-motion.js"></script>
  <!-- Public project identity and canonical search / sharing metadata. -->
  <link rel="canonical" href="${escapeHtml(site.origin + path)}" data-site-root="${escapeHtml(site.origin)}">
  <meta name="robots" content="${robots}">
  <meta name="author" content="${escapeHtml(site.brand)}">
  <meta property="og:site_name" content="${escapeHtml(site.brand)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(pageTitle)}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  <meta property="og:url" content="${escapeHtml(site.origin + path)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta property="og:image:alt" content="${escapeHtml(site.brand)} portfolio">
  <meta property="og:locale" content="${lang === 'zh' ? 'zh_CN' : 'en_US'}">
  <meta property="og:locale:alternate" content="${lang === 'zh' ? 'en_US' : 'zh_CN'}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}">
  <meta name="twitter:description" content="${escapeHtml(desc)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
  <meta name="twitter:image:alt" content="${escapeHtml(site.brand)} portfolio">`;
}

async function loadPosts(postsDir) {
  let entries;
  try {
    entries = await readdir(postsDir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  const posts = [];
  const seenSlugs = new Set();
  for (const entry of entries) {
    if (!entry.isFile() || extname(entry.name) !== '.md') continue;
    const raw = await readFile(resolve(postsDir, entry.name), 'utf8');
    const compiled = compilePost(raw, entry.name);
    if (seenSlugs.has(compiled.slug)) throw Error(`Duplicate post slug: ${compiled.slug}`);
    seenSlugs.add(compiled.slug);
    if (!compiled.draft) posts.push(compiled);
  }
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  return posts;
}

async function syncWritingPages(distDir, config, posts) {
  const { site } = config;
  const isZh = site.defaultLanguage !== 'en';
  const htmlLang = isZh ? 'zh-CN' : 'en';
  const pick = (zh, en) => (isZh ? zh : en);
  const writingDir = resolve(distDir, 'writing');
  const postsRoot = resolve(writingDir, 'posts');
  await mkdir(postsRoot, { recursive: true });

  // Clean stale generated post directories so deleted/draft posts leave no leftovers.
  const activeSlugs = new Set(posts.map(p => p.slug));
  const existingDirs = await readdir(postsRoot, { withFileTypes: true });
  for (const entry of existingDirs) {
    if (!activeSlugs.has(entry.name)) {
      await rm(resolve(postsRoot, entry.name), { recursive: true, force: true });
    }
  }

  const allTags = [...new Set(posts.flatMap(p => p.tags))];
  const filterButtons = [
    `<button class="ts-btn writing-tag" type="button" data-filter-tag="all" aria-pressed="true" data-zh="全部" data-en="All">${pick('全部', 'All')}</button>`,
    ...allTags.map(tag => `<button class="ts-btn writing-tag" type="button" data-filter-tag="${escapeHtml(tag)}" aria-pressed="false">${escapeHtml(tag)}</button>`),
  ].join('\n        ');

  const listItems = posts.map(post => {
    const tagsAttr = JSON.stringify(post.tags);
    const pills = post.tags.map(t => `<span class="writing-pill">${escapeHtml(t)}</span>`).join('');
    const readZh = `约 ${post.readingMinutes} 分钟阅读`;
    const readEn = `${post.readingMinutes} min read`;
    return `      <li class="writing-item" data-tags="${escapeHtml(tagsAttr)}">
        <a class="writing-card" href="/writing/posts/${escapeHtml(post.slug)}/">
          <time class="writing-card-date" datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time>
          <div class="writing-card-body">
            <h2 class="writing-card-title" data-zh="${escapeHtml(post.title)}" data-en="${escapeHtml(post.titleEn)}">${escapeHtml(pick(post.title, post.titleEn))}</h2>
            <p class="writing-card-summary" data-zh="${escapeHtml(post.summary)}" data-en="${escapeHtml(post.summaryEn)}">${escapeHtml(pick(post.summary, post.summaryEn))}</p>
            <div class="writing-card-meta">${pills}<span data-zh="${readZh}" data-en="${readEn}">${pick(readZh, readEn)}</span></div>
          </div>
          <span class="writing-card-arrow" aria-hidden="true"><span class="vi-icon" data-icon="arrow-up-right"></span></span>
        </a>
      </li>`;
  }).join('\n');

  const headerHtml = ({ backHref, backZh, backEn }) => `  <header class="writing-header">
    <a class="ts-btn ts-btn--icon" href="${escapeHtml(backHref)}" aria-label="${escapeHtml(pick(backZh, backEn))}" data-aria-zh="${escapeHtml(backZh)}" data-aria-en="${escapeHtml(backEn)}"><span class="vi-icon" data-icon="chevron-left" aria-hidden="true"></span></a>
    <nav class="writing-nav" aria-label="Primary">
      <a class="ts-btn" href="/project/" data-zh="作品画廊" data-en="Projects">${pick('作品画廊', 'Projects')}</a>
      <a class="ts-btn" href="/writing/" aria-current="page" data-zh="文章与想法" data-en="Writing">${pick('文章与想法', 'Writing')}</a>
    </nav>
    <div class="writing-lang" role="group" aria-label="Language">
      <button id="writing-lang-zh" class="ts-btn" type="button" lang="zh-CN" aria-pressed="${isZh}">中</button>
      <button id="writing-lang-en" class="ts-btn" type="button" lang="en" aria-pressed="${!isZh}">EN</button>
    </div>
  </header>`;

  const indexTitleZh = `文章与想法 — ${site.brand}`;
  const indexTitleEn = `Writing & Notes — ${site.brand}`;
  const ogImage = `${site.origin}${config.projects[0].cover.replace(/^\//, '')}`;
  const indexDesc = pick(site.description.zh, site.description.en);
  const indexHtml = `<!doctype html>
<html lang="${htmlLang}">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title data-zh="${escapeHtml(indexTitleZh)}" data-en="${escapeHtml(indexTitleEn)}">${escapeHtml(pick(indexTitleZh, indexTitleEn))}</title>
  <meta name="description" content="${escapeHtml(indexDesc)}">
  <link rel="icon" type="image/png" href="/assets/favicon-orocoa-20260929.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon-orocoa-20260929.png">
  <link rel="stylesheet" href="/vi/tokens.css"><link rel="stylesheet" href="/vi/icons.css"><link rel="stylesheet" href="/vi/base.css"><link rel="stylesheet" href="/writing/writing.css">
  <script type="module" src="/writing/app.js"></script>
  <script type="module" src="/vi/page-motion.js"></script>
  <link rel="canonical" href="${escapeHtml(site.origin)}writing/" data-site-root="${escapeHtml(site.origin)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="author" content="${escapeHtml(site.brand)}">
  <meta property="og:site_name" content="${escapeHtml(site.brand)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(pick(indexTitleZh, indexTitleEn))}">
  <meta property="og:description" content="${escapeHtml(indexDesc)}">
  <meta property="og:url" content="${escapeHtml(site.origin)}writing/">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(pick(indexTitleZh, indexTitleEn))}">
  <meta name="twitter:description" content="${escapeHtml(indexDesc)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
</head>
<body class="writing-page">
${headerHtml({ backHref: '/#profile', backZh: '返回首页', backEn: 'Back to home' })}
  <main class="writing-main">
    <section class="writing-hero">
      <p class="writing-kicker" data-zh="${escapeHtml(site.brand)} · 工程随笔" data-en="${escapeHtml(site.brand)} · NOTES">${escapeHtml(pick(`${site.brand} · 工程随笔`, `${site.brand} · NOTES`))}</p>
      <h1 class="writing-title" data-zh="文章与想法" data-en="Writing & Notes">${pick('文章与想法', 'Writing &amp; Notes')}</h1>
      <p class="writing-lead" data-zh="记录我在 AI Agent、后端架构与工程落地中的实践复盘和思考。" data-en="Engineering notes and architecture thoughts on AI Agents, backend systems, and practical software design.">${pick('记录我在 AI Agent、后端架构与工程落地中的实践复盘和思考。', 'Engineering notes and architecture thoughts on AI Agents, backend systems, and practical software design.')}</p>
    </section>
    <div class="writing-filters" role="group" aria-label="Filter by tag">
      ${filterButtons}
    </div>
    <ul class="writing-list">
${listItems}
    </ul>
    <p class="writing-empty" hidden data-zh="该标签下暂无文章。" data-en="No articles match this tag yet.">${pick('该标签下暂无文章。', 'No articles match this tag yet.')}</p>
  </main>
</body>
</html>
`;
  await writeAtomic(resolve(writingDir, 'index.html'), indexHtml);

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const prev = i > 0 ? posts[i - 1] : null;
    const next = i < posts.length - 1 ? posts[i + 1] : null;
    const postDir = resolve(postsRoot, post.slug);
    await mkdir(postDir, { recursive: true });
    const pills = post.tags.map(t => `<span class="writing-pill">${escapeHtml(t)}</span>`).join('');
    const titleZh = `${post.title} — ${site.brand}`;
    const titleEn = `${post.titleEn} — ${site.brand}`;
    const readZh = `约 ${post.readingMinutes} 分钟阅读`;
    const readEn = `${post.readingMinutes} min read`;
    const pagerLinks = [
      prev ? `<a class="ts-btn" href="/writing/posts/${escapeHtml(prev.slug)}/" data-zh="← ${escapeHtml(prev.title)}" data-en="← ${escapeHtml(prev.titleEn)}">← ${escapeHtml(pick(prev.title, prev.titleEn))}</a>` : '',
      next ? `<a class="ts-btn" href="/writing/posts/${escapeHtml(next.slug)}/" data-zh="${escapeHtml(next.title)} →" data-en="${escapeHtml(next.titleEn)} →">${escapeHtml(pick(next.title, next.titleEn))} →</a>` : '',
    ].filter(Boolean).join('\n        ');

    const postUrl = `${site.origin}writing/posts/${post.slug}/`;
    const postDesc = pick(post.summary, post.summaryEn);
    const postTitle = pick(titleZh, titleEn);
    const postHtml = `<!doctype html>
<html lang="${htmlLang}">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title data-zh="${escapeHtml(titleZh)}" data-en="${escapeHtml(titleEn)}">${escapeHtml(postTitle)}</title>
  <meta name="description" content="${escapeHtml(postDesc)}">
  <link rel="icon" type="image/png" href="/assets/favicon-orocoa-20260929.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon-orocoa-20260929.png">
  <link rel="stylesheet" href="/vi/tokens.css"><link rel="stylesheet" href="/vi/icons.css"><link rel="stylesheet" href="/vi/base.css"><link rel="stylesheet" href="/writing/writing.css">
  <script type="module" src="/writing/app.js"></script>
  <script type="module" src="/vi/page-motion.js"></script>
  <link rel="canonical" href="${escapeHtml(postUrl)}" data-site-root="${escapeHtml(site.origin)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="author" content="${escapeHtml(site.brand)}">
  <meta property="og:site_name" content="${escapeHtml(site.brand)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeHtml(postTitle)}">
  <meta property="og:description" content="${escapeHtml(postDesc)}">
  <meta property="og:url" content="${escapeHtml(postUrl)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(postTitle)}">
  <meta name="twitter:description" content="${escapeHtml(postDesc)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
</head>
<body class="writing-page">
${headerHtml({ backHref: '/writing/', backZh: '返回文章列表', backEn: 'Back to writing' })}
  <main class="post-main">
    <article>
      <header class="post-header">
        <div class="post-meta-row">
          <time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time>
          <span data-zh="${readZh}" data-en="${readEn}">${pick(readZh, readEn)}</span>
          ${pills}
        </div>
        <h1 class="post-title" data-zh="${escapeHtml(post.title)}" data-en="${escapeHtml(post.titleEn)}">${escapeHtml(pick(post.title, post.titleEn))}</h1>
        <p class="post-summary" data-zh="${escapeHtml(post.summary)}" data-en="${escapeHtml(post.summaryEn)}">${escapeHtml(pick(post.summary, post.summaryEn))}</p>
        <p class="post-lang-note" data-lang-note${isZh ? ' hidden' : ''}>This note is written in Chinese; navigation and summaries are translated into English.</p>
      </header>
      <div class="post-body">
${post.html}
      </div>
    </article>
    <footer class="post-footer">
      <a class="ts-btn" href="/writing/" data-zh="← 全部文章" data-en="← All Writing">${pick('← 全部文章', '← All Writing')}</a>
      <nav class="post-pager" aria-label="Adjacent articles">
        ${pagerLinks}
      </nav>
    </footer>
  </main>
</body>
</html>
`;
    await writeAtomic(resolve(postDir, 'index.html'), postHtml);
  }
}

export async function syncSite({ rootDir = defaultRoot } = {}) {
  const contentDir = resolve(rootDir, 'content');
  const distDir = resolve(rootDir, 'dist');
  const config = validateConfig(JSON.parse(await readFile(resolve(contentDir, 'site.config.json'), 'utf8')));

  await syncMediaDirectory(resolve(contentDir, 'media'), resolve(distDir, 'media'));
  const posts = await loadPosts(resolve(contentDir, 'posts'));

  const { site, hero, groups, projects, profile } = config;
  const featured = projects.filter(p => p.featured);
  const firstProject = projects[0];
  const projectIds = projects.map(p => p.id);

  // 1. Write dist/content JSON payloads
  const distContentDir = resolve(distDir, 'content');
  await mkdir(distContentDir, { recursive: true });

  const catalogRows = projects.map(p => ({
    id: p.id,
    group: p.group,
    cover: p.cover,
    width: p.width,
    height: p.height,
    monochrome: Boolean(p.monochrome),
  }));
  const display = {
    en: projects.map(p => ({
      id: p.id,
      title: p.en.title,
      category: p.en.category,
      year: p.year,
      carouselFit: p.carouselFit,
      layoutReference: { title: p.en.title, category: p.en.category, year: p.year },
    })),
    zh: projects.map(p => ({
      id: p.id,
      title: p.zh.title,
      category: p.zh.category,
      year: p.year,
      carouselFit: p.carouselFit,
      layoutReference: { title: p.en.title, category: p.en.category, year: p.year },
    })),
  };
  const projectDetails = Object.fromEntries(projects.map(p => [p.id, {
    zh: { summary: p.zh.summary, description: p.zh.description, facts: p.zh.facts || [] },
    en: { summary: p.en.summary, description: p.en.description, facts: p.en.facts || [] },
    links: p.links || {},
    gallery: p.gallery || [],
  }]));
  const postsIndex = posts.map(({ slug, date, title, titleEn, summary, summaryEn, tags, readingMinutes }) => ({
    slug, date, title, titleEn, summary, summaryEn, tags, readingMinutes,
  }));
  const siteMeta = {
    brand: site.brand,
    origin: site.origin,
    defaultLanguage: site.defaultLanguage,
    title: site.title,
    description: site.description,
    groups,
    defaultProjectId: firstProject.id,
  };

  await Promise.all([
    writeAtomic(resolve(distContentDir, 'projects.json'), JSON.stringify(catalogRows, null, 2) + '\n'),
    writeAtomic(resolve(distContentDir, 'display.json'), JSON.stringify(display, null, 2) + '\n'),
    writeAtomic(resolve(distContentDir, 'project-details.json'), JSON.stringify(projectDetails, null, 2) + '\n'),
    writeAtomic(resolve(distContentDir, 'posts.json'), JSON.stringify(postsIndex, null, 2) + '\n'),
    writeAtomic(resolve(distContentDir, 'site-meta.json'), JSON.stringify(siteMeta, null, 2) + '\n'),
  ]);

  // 2. Sync dist/assets/site.js and dist/assets/language.js
  const siteJs = `// This module's location defines the deployment root, including a subdirectory.
export const basePath = new URL('../', import.meta.url).pathname;
export const siteURL = path => basePath + String(path || '').replace(/^\\/+/, '');
export function routePath(value = location) {
 const url = new URL(value.href || value, location.href);
 if (url.origin !== location.origin || !url.pathname.startsWith(basePath)) return null;
 return url.pathname.slice(basePath.length);
}
export const projectIds = Object.freeze(${JSON.stringify(projectIds)});
export const defaultProjectId = ${JSON.stringify(firstProject.id)};
const aliases = Object.fromEntries(projectIds.map((id, index) => ['project-' + String(index + 1).padStart(2, '0'), id]));
export const normalizeProjectId = id => typeof id !== 'string' ? null : projectIds.includes(id) ? id : Object.hasOwn(aliases, id) ? aliases[id] : null;
export const isProjectId = id => normalizeProjectId(id) !== null;
`;
  await writeAtomic(resolve(distDir, 'assets/site.js'), siteJs);

  const langPath = resolve(distDir, 'assets/language.js');
  const langSrc = await readFile(langPath, 'utf8');
  const storageSlug = site.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'portfolio';
  await writeAtomic(langPath, replaceMarker(langSrc, 'LANG',
    `const storageKey = ${JSON.stringify(`${storageSlug}-portfolio-language`)};\nconst defaultLanguage = ${JSON.stringify(site.defaultLanguage)};`,
    'js'));

  // 3. Sync dist/home/greeting.js, dist/home/copy.js, dist/fields/fields.js, dist/profile/copy.js, dist/project/copy.js
  const greetingPath = resolve(distDir, 'home/greeting.js');
  const greetingSrc = await readFile(greetingPath, 'utf8');
  await writeAtomic(greetingPath, replaceMarker(greetingSrc, 'GREETING',
    `const words = ${JSON.stringify({ en: hero.greeting.en, zh: hero.greeting.zh })};\nconst explore = document.querySelector('#explore-label');\nconst exploreWords = ${JSON.stringify({ en: hero.exploreLabel.en, zh: hero.exploreLabel.zh })};`,
    'js'));

  const homeCopyJs = `import { bindTranslations, onLanguageChange, text } from '../assets/language.js';
bindTranslations([
  {selector: 'title', en: ${JSON.stringify(site.title.en)}, zh: ${JSON.stringify(site.title.zh)}},
  {selector: '.journey-skip', en: 'Skip to selected work', zh: '跳到精选项目'},
  {selector: '.homepage', attribute: 'aria-label', en: ${JSON.stringify(`${site.brand} homepage`)}, zh: ${JSON.stringify(`${site.brand} 首页`)}},
  {selector: '.languages', attribute: 'aria-label', en: 'Language', zh: '语言'},
  {selector: '#device-story', attribute: 'aria-label', en: 'Work to About', zh: '从项目到个人简介'},
  {selector: '#home-loader', attribute: 'aria-label', en: 'Loading homepage', zh: '正在加载首页'},
  {selector: '.loader-error p', en: 'Unable to finish loading. Please try again.', zh: '加载未完成，请重试。'},
  {selector: '.loader-error button', en: 'Retry', zh: '重新加载'},
  {selector: 'meta[name="description"]', attribute: 'content', en: ${JSON.stringify(site.description.en)}, zh: ${JSON.stringify(site.description.zh)}},
]);

// Preserve the current loading/error state when the language changes.
onLanguageChange(() => {
  const status = document.querySelector('#status');
  const messages = [
    ['Loading…', '正在加载…'],
    ['The graphics context was interrupted. Please refresh the page.', '图形上下文已中断，请刷新页面。'],
    ['The point cloud could not be loaded. Please refresh to try again.', '点云加载失败，请刷新重试。'],
  ];
  const message = messages.find(pair => pair.includes(status?.textContent));
  if (message) status.textContent = text(...message);
});
`;
  await writeAtomic(resolve(distDir, 'home/copy.js'), homeCopyJs);

  const fieldsPath = resolve(distDir, 'fields/fields.js');
  const fieldsSrc = await readFile(fieldsPath, 'utf8');
  const chineseFields = featured.map(p => ({ title: p.zh.title, lines: p.zh.tagline || [p.zh.summary] }));
  await writeAtomic(fieldsPath, replaceMarker(fieldsSrc, 'FIELDS-COPY',
    `const chineseCopy = ${JSON.stringify(chineseFields, null, 2)};\nconst promptCopy = ${JSON.stringify({ en: hero.prompt.en, zh: hero.prompt.zh })};`,
    'js'));

  const profileTranslations = [
    { selector: '#profile', attribute: 'aria-label', zh: `关于 ${profile.name}` },
    { selector: '#connect-title .profile-heading-label', attribute: 'text', zh: profile.connectHeading.zh },
    { selector: '#background-title .profile-heading-label', attribute: 'text', zh: profile.backgroundHeading.zh },
    { selector: '#recognition-title .profile-heading-label', attribute: 'text', zh: profile.highlightsHeading.zh },
    { selector: '.profile-role', attribute: 'text', zh: profile.role.zh },
    { selector: '.profile-timezone', zh: sanitizeRichInline(profile.timezoneNote.zh) },
    { selector: '.profile-year a', attribute: 'text', zh: profile.subtitle.zh },
    { selector: '#beijing-time', attribute: 'aria-label', zh: '当前北京时间' },
    ...profile.education.map((edu, i) => ({
      selector: `.profile-education p:nth-child(${i + 1})`,
      zh: `${escapeHtml(edu.primaryZh)}<span>${escapeHtml(edu.secondaryZh)}</span>`,
    })),
    ...profile.connectLinks.map((link, i) => ({
      selector: `.profile-links [data-connect-index="${i}"] a`,
      attribute: 'text',
      zh: link.labelZh,
    })),
    { selector: '#open-wechat', attribute: 'text', zh: profile.contactDialog.triggerZh },
    { selector: '#wechat-title', attribute: 'text', zh: profile.contactDialog.titleZh },
    { selector: '.wechat-close', attribute: 'aria-label', zh: `关闭${profile.contactDialog.titleZh}` },
    { selector: '.wechat-handle', attribute: 'text', zh: profile.contactDialog.noteZh },
    ...profile.contactDialog.items.map((item, i) => ({
      selector: `.profile-repositories [data-dialog-index="${i}"] ${item.url ? 'a' : 'span'}`,
      attribute: 'text',
      zh: item.url ? `${item.labelZh} ↗` : item.labelZh,
    })),
    ...profile.highlights.flatMap((item, i) => [
      { selector: `.profile-awards [data-highlight-index="${i}"] strong`, attribute: 'text', zh: item.title },
      { selector: `.profile-awards [data-highlight-index="${i}"] span`, attribute: 'text', zh: item.descZh },
    ]),
    { selector: '.profile-statements', attribute: 'aria-label', zh: `关于 ${profile.name}` },
  ];
  const profileCopyJs = `import { bindTranslations } from '../assets/language.js';
bindTranslations(${JSON.stringify(profileTranslations, null, 2)});
export const chineseStatements = ${JSON.stringify(profile.statements.zh.map(sanitizeRichInline), null, 2)};
`;
  await writeAtomic(resolve(distDir, 'profile/copy.js'), profileCopyJs);

  const projectCopyJs = `import { bindTranslations } from './language.js';

bindTranslations([
  { selector: 'meta[name="description"]', attribute: 'content', en: ${JSON.stringify(site.description.en)}, zh: ${JSON.stringify(site.description.zh)} },
  { selector: '.project-skip', en: 'Skip to project index', zh: '跳到项目索引' },
  { selector: '.project-navigation', attribute: 'aria-label', en: 'Project navigation', zh: '项目导航' },
  { selector: '.project-tab-about span', en: 'About', zh: '关于' },
  { selector: '.project-tab-index span', en: 'Project', zh: '项目' },
  { selector: '#project-overview', attribute: 'aria-label', en: 'All work', zh: '全部作品' },
  { selector: '#project-canvas', attribute: 'aria-label', en: 'Project carousel. Use the project index or arrow buttons to select a work.', zh: '作品轮播。使用项目索引或箭头按钮选择作品。' },
  { selector: '#project-menu-toggle', attribute: 'aria-label', en: 'Choose a project', zh: '选择项目' },
  { selector: '#project-menu-dismiss', attribute: 'aria-label', en: 'Close project navigation', zh: '关闭项目导航' },
  { selector: '#project-list', attribute: 'aria-label', en: 'All projects', zh: '全部项目' },
  { selector: '#project-list > p', en: 'Loading projects…', zh: '正在载入项目…' },
  { selector: '[data-step="-1"]', attribute: 'aria-label', en: 'Previous project', zh: '上一个项目' },
  { selector: '[data-step="1"]', attribute: 'aria-label', en: 'Next project', zh: '下一个项目' },
  { selector: '#project-about', attribute: 'aria-label', en: 'About the selected project', zh: '当前项目详情' },
]);
`;
  await writeAtomic(resolve(distDir, 'project/copy.js'), projectCopyJs);

  // Forward-compatible sync for dist/project/data.js groups/brand markers (added in Task 4).
  const projectDataPath = resolve(distDir, 'project/data.js');
  const projectDataSrc = await readFile(projectDataPath, 'utf8');
  if (projectDataSrc.includes('/* SYNC:GROUPS-START */')) {
    await writeAtomic(projectDataPath, replaceMarker(projectDataSrc, 'GROUPS',
      `export const groups = ${JSON.stringify(groups)};`, 'js'));
  }

  // 4. Sync dist/index.html
  const defaultLang = site.defaultLanguage;
  const htmlLang = defaultLang === 'zh' ? 'zh-CN' : 'en';
  const ogImage = `${site.origin}${firstProject.cover.replace(/^\//, '')}`;
  const homePath = resolve(distDir, 'index.html');
  let homeHtml = await readFile(homePath, 'utf8');
  homeHtml = homeHtml.replace(/<html lang="[^"]*">/, `<html lang="${htmlLang}">`);
  homeHtml = homeHtml.replace(/<section class="homepage" aria-label="[^"]*">/, `<section class="homepage" aria-label="${escapeHtml(defaultLang === 'zh' ? `${site.brand} 首页` : `${site.brand} homepage`)}">`);
  homeHtml = replaceMarker(homeHtml, 'HEAD-META',
    `  <meta name="theme-color" content="#000000"><meta name="description" content="${escapeHtml(site.description[defaultLang])}">\n  <title>${escapeHtml(site.title[defaultLang])}</title>`);
  homeHtml = replaceMarker(homeHtml, 'SEO',
    `  <!-- Public project identity and canonical search / sharing metadata. -->
  <link rel="canonical" href="${escapeHtml(site.origin)}" data-site-root="${escapeHtml(site.origin)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="author" content="${escapeHtml(site.brand)}">
  <meta property="og:site_name" content="${escapeHtml(site.brand)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(site.title[defaultLang])}">
  <meta property="og:description" content="${escapeHtml(site.description[defaultLang])}">
  <meta property="og:url" content="${escapeHtml(site.origin)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta property="og:image:alt" content="${escapeHtml(site.brand)} interactive portfolio">
  <meta property="og:locale" content="${defaultLang === 'zh' ? 'zh_CN' : 'en_US'}">
  <meta property="og:locale:alternate" content="${defaultLang === 'zh' ? 'en_US' : 'zh_CN'}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(site.title[defaultLang])}">
  <meta name="twitter:description" content="${escapeHtml(site.description[defaultLang])}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
  <meta name="twitter:image:alt" content="${escapeHtml(site.brand)} interactive portfolio">`);
  homeHtml = replaceMarker(homeHtml, 'SCHEMA',
    `  <div itemscope itemtype="https://schema.org/WebSite">
    <meta itemprop="name" content="${escapeHtml(site.brand)}">
    <link itemprop="url" href="${escapeHtml(site.origin)}">
  </div>`);
  homeHtml = replaceMarker(homeHtml, 'HERO-HEADING',
    `            <h1 id="heading"><span class="hello">${escapeHtml(hero.greeting.en[0])}</span><span class="name">${escapeHtml(hero.greeting.en[1])}</span></h1>`);
  homeHtml = replaceMarker(homeHtml, 'FIELDS-HEADER', `          ${buildPromptMarkup(hero.prompt.en)}`);
  homeHtml = replaceMarker(homeHtml, 'FEATURED', buildFeaturedMarkup(featured));
  homeHtml = replaceMarker(homeHtml, 'PROFILE', buildProfileMarkup(profile));
  homeHtml = replaceMarker(homeHtml, 'DIALOG', buildDialogMarkup(profile.contactDialog));
  homeHtml = replaceMarker(homeHtml, 'NOSCRIPT',
    `  <noscript><p>Browse the <a href="/project/">project index</a> or <a href="/writing/">writing</a>.</p></noscript>`);
  await writeAtomic(homePath, homeHtml);

  // 5. Sync dist/project/index.html, dist/project/about/index.html, and dist/404.html
  const buildProjectNav = isAbout => `    <nav class="project-navigation" aria-label="Project navigation">
      <a class="project-tab project-tab-about" data-surface="about" href="/project/about/?project=${escapeHtml(firstProject.id)}"${isAbout ? ' aria-current="page"' : ''}><span>About</span></a>
      <a class="project-tab project-tab-index" data-surface="project" href="/project/"${isAbout ? '' : ' aria-current="page"'}><span>Project</span></a>
    </nav>`;
  const countLabel = `01 / ${String(projects.length).padStart(2, '0')}`;
  const projectShell = `      <div class="project-stage"><canvas id="project-canvas" aria-label="Project carousel. Use the project index or arrow buttons to select a work."></canvas><a class="project-fallback" href="/project/about/?project=${escapeHtml(firstProject.id)}" hidden><img alt="" width="768" height="512"></a></div>
      <div id="project-loader" aria-hidden="true">000</div>
      <div class="project-caption"><div class="project-number project-meta" data-meta="number">
        <div class="project-meta-goo" aria-hidden="true"><div class="project-meta-layer"><div><span></span><span></span></div></div><div class="project-meta-layer"><div><span></span><span></span></div></div></div>
        <div class="project-meta-plain"><div><span id="project-number">01</span><span></span></div></div>
      </div><div class="project-copy project-meta" data-meta="left">
        <div class="project-meta-goo" aria-hidden="true"><div class="project-meta-layer"><div class="project-caption-row"><span class="project-caption-title"></span></div></div><div class="project-meta-layer"><div class="project-caption-row"><span class="project-caption-title"></span></div></div></div>
        <div class="project-meta-plain"><div class="project-caption-row"><h1 class="project-caption-title" id="project-name">${escapeHtml(firstProject.en.title)}</h1></div></div>
      <div class="project-context project-meta" data-meta="right">
        <div class="project-meta-goo" aria-hidden="true"><div class="project-meta-layer"><div class="project-context-row"><span class="project-caption-category"></span><span></span></div></div><div class="project-meta-layer"><div class="project-context-row"><span class="project-caption-category"></span><span></span></div></div></div>
        <div class="project-meta-plain"><div class="project-context-row"><p class="project-caption-category" id="project-category"></p><p id="project-year"></p></div></div>
      </div>
      </div></div>
      <button id="project-menu-toggle" class="vi-icon-control" type="button" aria-label="Choose a project" aria-controls="project-list" aria-expanded="false"><span class="vi-icon" data-icon="menu" aria-hidden="true"></span></button>
      <button id="project-menu-dismiss" type="button" aria-label="Close project navigation" tabindex="-1"></button>
      <nav class="project-list" id="project-list" aria-label="All projects">${buildProjectListNav(groups, projects)}</nav>
      <footer class="project-controls"><div><button class="vi-icon-control" data-step="-1" type="button" aria-label="Previous project"><span class="vi-icon" data-icon="chevron-left" aria-hidden="true"></span></button><span id="project-count">${countLabel}</span><button class="vi-icon-control" data-step="1" type="button" aria-label="Next project"><span class="vi-icon" data-icon="chevron-right" aria-hidden="true"></span></button></div></footer>`;

  for (const [relPath, isAbout] of [['project/index.html', false], ['project/about/index.html', true]]) {
    const filePath = resolve(distDir, relPath);
    let html = await readFile(filePath, 'utf8');
    html = html.replace(/<html lang="[^"]*">/, `<html lang="${htmlLang}">`);
    html = replaceMarker(html, 'PROJECT-HEAD', buildProjectHead(config, { isAbout }));
    html = replaceMarker(html, 'PROJECT-NAV', buildProjectNav(isAbout));
    html = replaceMarker(html, 'PROJECT-SHELL', projectShell);
    html = replaceMarker(html, 'PROJECT-NOSCRIPT', `  <noscript><p>Browse <a href="/project/">all projects</a> or <a href="/writing/">writing</a>.</p></noscript>`);
    await writeAtomic(filePath, html);
  }

  // 6. Sync /writing/ static pages
  await syncWritingPages(distDir, config, posts);

  // 7. Sync dist/sitemap.xml & dist/robots.txt
  const sitemapUrls = [
    site.origin,
    `${site.origin}project/`,
    `${site.origin}writing/`,
    ...posts.map(p => `${site.origin}writing/posts/${p.slug}/`),
  ];
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.map(u => `  <url><loc>${escapeHtml(u)}</loc></url>`).join('\n')}\n</urlset>\n`;
  await writeAtomic(resolve(distDir, 'sitemap.xml'), sitemapXml);
  await writeAtomic(resolve(distDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}sitemap.xml\n`);
  const notFoundHtml = `<!doctype html><html lang="${htmlLang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, follow"><title>${escapeHtml(defaultLang === 'zh' ? `页面未找到 — ${site.brand}` : `Page not found — ${site.brand}`)}</title><style>body{font:18px system-ui;max-width:640px;margin:15vh auto;padding:24px;color:#111}a{color:inherit}</style><h1>${defaultLang === 'zh' ? '页面未找到。' : 'Page not found.'}</h1><p>${defaultLang === 'zh' ? '你访问的路径不存在或尚未公开。' : 'This page does not exist.'}</p><a href="/">${defaultLang === 'zh' ? '返回首页' : 'Back to the homepage'}</a></html>\n`;
  await writeAtomic(resolve(distDir, '404.html'), notFoundHtml);

  return { projectCount: projects.length, postCount: posts.length, defaultLanguage: site.defaultLanguage };
}

const invoked = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (invoked) {
  const result = await syncSite();
  console.log(`Synced ${result.projectCount} projects and ${result.postCount} posts (defaultLanguage=${result.defaultLanguage}).`);
}
