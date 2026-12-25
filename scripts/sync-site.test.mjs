import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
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

  const missingEdu = structuredClone(valid);
  delete missingEdu.profile.education;
  assert.throws(() => validateConfig(missingEdu), /profile\.education/);
});

test('profile copy uses safe text attribute for plain strings and links primary CTA stylesheet', async () => {
  await syncSite();
  const profileCopy = await readFile(resolve('dist/profile/copy.js'), 'utf8');
  const entries = JSON.parse(profileCopy.match(/bindTranslations\((\[[\s\S]*?\])\);/)[1]);
  const roleEntry = entries.find(e => e.selector === '.profile-role');
  assert.equal(roleEntry.attribute, 'text');
  const connectEntry = entries.find(e => e.selector === '.profile-links [data-connect-index="0"] a');
  assert.equal(connectEntry.attribute, 'text');

  const homeHtml = await readFile(resolve('dist/index.html'), 'utf8');
  assert(homeHtml.includes('<html lang="zh-CN">'));
  assert(!homeHtml.includes('orocoa 首页'));
  const notFoundHtml = await readFile(resolve('dist/404.html'), 'utf8');
  assert(notFoundHtml.includes('Ray') && !notFoundHtml.includes('orocoa'));
  const projectHtml = await readFile(resolve('dist/project/index.html'), 'utf8');
  const aboutHtml = await readFile(resolve('dist/project/about/index.html'), 'utf8');
  assert(projectHtml.includes('/assets/project-cta.css'));
  assert(!projectHtml.includes('document-preview.css'));
  assert(aboutHtml.includes('data-surface="about"') && /data-surface="about"[^>]*aria-current="page"/.test(aboutHtml));
  assert(!/data-surface="project"[^>]*aria-current="page"/.test(aboutHtml));
  const writingHtml = await readFile(resolve('dist/writing/index.html'), 'utf8');
  assert(writingHtml.includes('property="og:title"'));
  assert(writingHtml.includes('data-tags="['));
  const ctaCss = await readFile(resolve('dist/assets/project-cta.css'), 'utf8');
  assert(ctaCss.includes('data-primary="true"'));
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

test('syncSite compiles published posts into /writing/ pages, removes stale posts, and enforces zero inline JS', async () => {
  const staleDir = resolve('dist/writing/posts/stale-deleted-post');
  await mkdir(staleDir, { recursive: true });
  await writeFile(resolve(staleDir, 'index.html'), '<html>stale</html>');

  await syncSite();
  await assert.rejects(() => stat(staleDir), { code: 'ENOENT' });

  const indexHtml = await readFile(resolve('dist/writing/index.html'), 'utf8');
  const posts = JSON.parse(await readFile(resolve('dist/content/posts.json'), 'utf8'));
  assert(posts.length >= 2);
  assert(indexHtml.includes('/writing/app.js'));
  assert(indexHtml.includes('/writing/writing.css'));
  assert(!/<script(?:\s[^>]*)?>(?!\s*<\/script>)[\s\S]*?<\/script>/i.test(indexHtml));
  assert(!/\son[a-z]+\s*=/i.test(indexHtml));
  for (const post of posts) {
    const postHtml = await readFile(resolve('dist/writing/posts', post.slug, 'index.html'), 'utf8');
    assert(postHtml.includes(post.title));
    assert(!/<script(?:\s[^>]*)?>(?!\s*<\/script>)[\s\S]*?<\/script>/i.test(postHtml));
    assert(!/\son[a-z]+\s*=/i.test(postHtml));
  }
});
