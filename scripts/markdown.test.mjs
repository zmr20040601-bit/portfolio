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
    '[bad-quote](https://example.com/"onclick=alert(1))',
    '[query](https://example.com/app?a=1&b=2)',
    '[wiki](https://en.wikipedia.org/wiki/Foo_(bar))',
    '[ok-rel](/project/)',
    '![bad-ext](https://evil.example/a.png)',
    '![bad-double](/media//a.png)',
    '![bad-pdf](/media/resume.pdf)',
    '![ok-local](/media/project-01.webp)',
  ].join('\n\n');
  const html = renderMarkdown(md);
  assert(!html.includes('javascript:'));
  assert(!html.includes('http://insecure.example'));
  assert(!html.includes('onclick='));
  assert(html.includes('href="https://example.com/app?a=1&amp;b=2"'));
  assert(html.includes('href="https://en.wikipedia.org/wiki/Foo_(bar)"'));
  assert(!html.includes('&amp;amp;'));
  assert(html.includes('<a href="/project/">ok-rel</a>'));
  assert(!html.includes('https://evil.example/a.png'));
  assert(!html.includes('/media//a.png'));
  assert(!html.includes('/media/resume.pdf'));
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
