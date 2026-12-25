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
  assert(home1.includes('I&#39;m Ray') || home1.includes("I'm Ray") || home1.includes('我是 Ray'));
  assert(home1.includes('/writing/'));
});
