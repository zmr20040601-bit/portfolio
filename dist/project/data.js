import { getLanguage, text } from './language.js';
import { basePath, siteURL, projectIds } from '../assets/site.js';

/* SYNC:GROUPS-START */
export const groups = [{"id":"agent","label":"AI Agent","labelZh":"AI Agent"},{"id":"backend","label":"Backend & Systems","labelZh":"后端与系统"},{"id":"labs","label":"Tools & Labs","labelZh":"工程实验"}];
/* SYNC:GROUPS-END */

let catalog;
const safeUrl = value => typeof value === 'string' && /^(?:https:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>]*)$/.test(value.trim()) ? value.trim() : '';
const mediaPathPattern = /^\/media\/[A-Za-z0-9._-]+\.(?:webp|png|svg|jpe?g)$/i;

function resolveLocalHref(url) {
  if (!url) return '';
  if (url.startsWith('https://')) return url;
  if (typeof basePath === 'string' && url.startsWith(basePath)) return url;
  return siteURL(url.replace(/^\/+/, ''));
}

function validateCatalog({ rows, display, details, siteMeta }) {
  const keys = ['id', 'group', 'cover', 'width', 'height', 'monochrome'].sort().join(',');
  if (!Array.isArray(rows) || rows.length !== projectIds.length) throw Error('Invalid cover catalog');
  const activeGroups = Array.isArray(siteMeta?.groups) && siteMeta.groups.length ? siteMeta.groups : groups;
  const groupIds = new Set(activeGroups.map(g => g.id));
  for (const language of ['en', 'zh']) {
    if (!Array.isArray(display[language]) || display[language].length !== projectIds.length) {
      throw Error('Invalid display copy');
    }
    display[language].forEach((item, index) => {
      if (
        item.id !== projectIds[index] ||
        !['cover', 'contain'].includes(item.carouselFit) ||
        !['title', 'category', 'year'].every(key => typeof item[key] === 'string' && item[key].length < 200)
      ) {
        throw Error('Invalid project display metadata');
      }
    });
  }
  const normalizedRows = rows.map((row, index) => {
    if (!row || typeof row !== 'object' || Object.keys(row).sort().join(',') !== keys) {
      throw Error('Unexpected catalog fields');
    }
    if (
      row.id !== projectIds[index] ||
      !groupIds.has(row.group) ||
      !row.cover.startsWith(siteURL('media/')) ||
      !mediaPathPattern.test('/' + row.cover.slice(siteURL('').length)) ||
      typeof row.monochrome !== 'boolean' ||
      ![row.width, row.height].every(value => Number.isInteger(value) && value > 0 && value <= 4096)
    ) {
      throw Error('Invalid cover record');
    }
    return { ...row };
  });
  return { rows: normalizedRows, display, details: details || {}, siteMeta: siteMeta || {} };
}

async function json(path) {
  const response = await fetch(siteURL(path), { cache: 'no-cache' });
  if (!response.ok) throw Error('Project catalog unavailable');
  return response.json();
}

export async function loadProjects() {
  const { rows, display, details, siteMeta } = await (catalog ??= Promise.all([
    json('content/projects.json'),
    json('content/display.json'),
    json('content/project-details.json'),
    json('content/site-meta.json'),
  ])
    .then(([rows, display, details, siteMeta]) => validateCatalog({ rows, display, details, siteMeta }))
    .catch(error => { catalog = undefined; throw error; }));

  const language = getLanguage();
  return rows.map((item, index) => {
    const metadata = display[language][index];
    const detail = details[item.id] || {};
    const copy = detail[language] || detail.zh || detail.en || {};
    const links = detail.links || {};

    const resources = [];
    if (safeUrl(links.demo?.url)) {
      resources.push({
        href: resolveLocalHref(links.demo.url),
        label: text(links.demo.labelEn || 'Live Demo', links.demo.labelZh || '在线体验'),
        primary: true,
      });
    }
    if (safeUrl(links.repo?.url)) {
      resources.push({
        href: resolveLocalHref(links.repo.url),
        label: text(links.repo.labelEn || 'GitHub', links.repo.labelZh || 'GitHub 源码'),
      });
    }
    for (const extra of links.extra || []) {
      if (!safeUrl(extra?.url)) continue;
      resources.push({
        href: resolveLocalHref(extra.url),
        label: text(extra.labelEn || extra.labelZh || 'Link', extra.labelZh || extra.labelEn || '相关链接'),
      });
    }

    const gallery = [item.cover];
    const media = { [item.cover]: { width: item.width, height: item.height, note: metadata.title } };
    for (const frame of detail.gallery || []) {
      if (typeof frame?.src !== 'string') continue;
      const rel = frame.src.startsWith(siteURL('media/')) ? '/' + frame.src.slice(siteURL('').length) : frame.src;
      if (!mediaPathPattern.test(rel)) continue;
      const src = siteURL(rel.replace(/^\/+/, ''));
      if (gallery.includes(src)) continue;
      gallery.push(src);
      media[src] = {
        width: frame.width || item.width,
        height: frame.height || item.height,
        note: text(frame.noteEn || frame.noteZh || metadata.title, frame.noteZh || frame.noteEn || metadata.title),
      };
    }

    return {
      ...item,
      ...metadata,
      name: metadata.title,
      brand: siteMeta.brand || 'Portfolio',
      overviewCover: item.cover,
      overviewMonochrome: item.monochrome,
      gallery,
      media,
      summary: copy.summary || '',
      description: Array.isArray(copy.description) ? copy.description : [],
      facts: Array.isArray(copy.facts) ? copy.facts : [],
      resources,
    };
  });
}
