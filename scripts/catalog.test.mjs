import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { projectIds, defaultProjectId, normalizeProjectId } from '../dist/assets/site.js';

const readJson = async rel => JSON.parse(await readFile(new URL(rel, import.meta.url), 'utf8'));

async function load(language, base = '/') {
  const [rows, display, details, siteMeta] = await Promise.all([
    readJson('../dist/content/projects.json'),
    readJson('../dist/content/display.json'),
    readJson('../dist/content/project-details.json'),
    readJson('../dist/content/site-meta.json'),
  ]);
  const context = vm.createContext({
    basePath: base,
    projectIds,
    siteURL: s => base + s,
    getLanguage: () => language,
    text: (en, zh) => (language === 'en' ? en : zh),
    fetch: async path => ({
      ok: true,
      json: async () => {
        if (path.endsWith('/projects.json')) return rows.map(r => ({ ...r, cover: base + r.cover.slice(1) }));
        if (path.endsWith('/display.json')) return display;
        if (path.endsWith('/project-details.json')) return details;
        if (path.endsWith('/site-meta.json')) return siteMeta;
        throw Error('Unexpected fetch: ' + path);
      },
    }),
  });
  const source = await readFile(new URL('../dist/project/data.js', import.meta.url), 'utf8');
  vm.runInContext(source.replace(/^import .*;\n/gm, '').replace(/export /g, ''), context);
  return JSON.parse(JSON.stringify(await context.loadProjects()));
}

test('catalog matches site.config.json dynamically and keeps numeric aliases', async () => {
  const config = await readJson('../content/site.config.json');
  assert.equal(projectIds.length, config.projects.length);
  assert.equal(defaultProjectId, config.projects[0].id);
  config.projects.forEach((p, idx) => {
    assert.equal(normalizeProjectId(p.id), p.id);
    assert.equal(normalizeProjectId('project-' + String(idx + 1).padStart(2, '0')), p.id);
  });
});

test('loadProjects works in both languages and base prefixes with primary live demo links', async () => {
  const config = await readJson('../content/site.config.json');
  for (const base of ['/', '/webdemo/']) {
    for (const lang of ['zh', 'en']) {
      const rows = await load(lang, base);
      assert.equal(rows.length, config.projects.length);
      assert(rows.every(p => p.cover.startsWith(base + 'media/')));
      const flagship = rows[0];
      assert.equal(flagship.id, config.projects[0].id);
      assert.equal(flagship.resources[0].href, config.projects[0].links.demo.url);
      assert.equal(flagship.resources[0].primary, true);
      assert.equal(flagship.resources[1].href, config.projects[0].links.repo.url);
      assert(flagship.facts.length > 0);
      assert(flagship.description.length > 0);
    }
  }
});

test('multi-image gallery frames resolve with base prefix', async () => {
  const [rows, display, details, siteMeta] = await Promise.all([
    readJson('../dist/content/projects.json'),
    readJson('../dist/content/display.json'),
    readJson('../dist/content/project-details.json'),
    readJson('../dist/content/site-meta.json'),
  ]);
  const withGallery = structuredClone(details);
  withGallery[rows[0].id].gallery = [
    { src: '/media/project-01.webp', width: 1440, height: 960, noteZh: '架构图', noteEn: 'Architecture' },
  ];
  const base = '/webdemo/';
  const context = vm.createContext({
    basePath: base,
    projectIds,
    siteURL: s => base + s,
    getLanguage: () => 'zh',
    text: (en, zh) => zh,
    fetch: async path => ({
      ok: true,
      json: async () => {
        if (path.endsWith('/projects.json')) return rows.map(r => ({ ...r, cover: base + r.cover.slice(1) }));
        if (path.endsWith('/display.json')) return display;
        if (path.endsWith('/project-details.json')) return withGallery;
        return siteMeta;
      },
    }),
  });
  const source = await readFile(new URL('../dist/project/data.js', import.meta.url), 'utf8');
  vm.runInContext(source.replace(/^import .*;\n/gm, '').replace(/export /g, ''), context);
  const loaded = JSON.parse(JSON.stringify(await context.loadProjects()));
  assert.deepEqual(loaded[0].gallery, [base + rows[0].cover.slice(1), base + 'media/project-01.webp']);
  assert.equal(loaded[0].media[base + 'media/project-01.webp'].note, '架构图');
});
