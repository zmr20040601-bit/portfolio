const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

const safeLinkUrl = raw => {
  const url = raw.trim();
  return /^(?:https:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>]*)$/.test(url) ? url : '';
};

const safeMediaUrl = raw => {
  const url = raw.trim();
  if (!/^\/media\/[A-Za-z0-9._/-]+$/.test(url) || url.includes('..')) return '';
  return url;
};

export function parseFrontmatter(source) {
  const normalized = String(source ?? '').replace(/\r\n?/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: normalized.trim() };
  const data = {};
  for (const line of match[1].split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colon = trimmed.indexOf(':');
    if (colon <= 0) continue;
    const key = trimmed.slice(0, colon).trim();
    let value = trimmed.slice(colon + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key === 'tags') {
      data[key] = value ? value.split(/[,，]/).map(t => t.trim()).filter(Boolean) : [];
    } else if (key === 'draft') {
      data[key] = value.toLowerCase() === 'true';
    } else {
      data[key] = value;
    }
  }
  return { data, body: match[2].trim() };
}

function renderInline(raw) {
  const codeSlots = [];
  const withCodePlaceholders = String(raw).replace(/`([^`\n]+)`/g, (_, code) => {
    const id = codeSlots.push(`<code>${escapeHtml(code)}</code>`) - 1;
    return `\u0000CODE${id}\u0000`;
  });
  let out = escapeHtml(withCodePlaceholders);
  // Images first so ![alt](src) is not caught by link regex.
  out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
    const safe = safeMediaUrl(url);
    return safe ? `<img src="${escapeHtml(safe)}" alt="${alt}" loading="lazy" decoding="async">` : alt;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const safe = safeLinkUrl(url);
    if (!safe) return label;
    const extra = safe.startsWith('https://') ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${escapeHtml(safe)}"${extra}>${label}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSlots[Number(idx)]);
}

export function renderMarkdown(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fence = line.match(/^```([A-Za-z0-9_-]*)\s*$/);
    if (fence) {
      const lang = fence[1];
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      blocks.push(`<pre><code${cls}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    if (/^(?:---|\*\*\*|___)\s*$/.test(line.trim())) {
      blocks.push('<hr>');
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = Math.min(4, Math.max(2, heading[1].length));
      blocks.push(`<h${level}>${renderInline(heading[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(`<blockquote>${renderMarkdown(quoteLines.join('\n'))}</blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^[-*]\s+/, '').trim())}</li>`);
        i++;
      }
      blocks.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\d+\.\s+/, '').trim())}</li>`);
        i++;
      }
      blocks.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(?:```|#{1,4}\s+|>\s?|[-*]\s+|\d+\.\s+|(?:---|\*\*\*|___)\s*$)/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(`<p>${renderInline(paraLines.join(' '))}</p>`);
  }
  return blocks.join('\n');
}

export function compilePost(source, filename = 'post.md') {
  const { data, body } = parseFrontmatter(source);
  const slug = String(data.slug ?? '').trim();
  const date = String(data.date ?? '').trim();
  const title = String(data.title ?? '').trim();
  const summary = String(data.summary ?? '').trim();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw Error(`Invalid post slug in ${filename}: ${slug}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error(`Invalid post date in ${filename}: ${date}`);
  if (!title) throw Error(`Missing post title in ${filename}`);
  if (!summary) throw Error(`Missing post summary in ${filename}`);
  const titleEn = String(data.titleEn ?? '').trim() || title;
  const summaryEn = String(data.summaryEn ?? '').trim() || summary;
  const tags = Array.isArray(data.tags) ? data.tags : [];
  const draft = Boolean(data.draft);
  const cjkChars = (body.match(/[\u3400-\u9fff]/gu) || []).length;
  const latinWords = (body.replace(/[\u3400-\u9fff]/gu, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
  const readingMinutes = Math.max(1, Math.ceil(cjkChars / 300 + latinWords / 200));
  return { slug, date, title, titleEn, summary, summaryEn, tags, draft, readingMinutes, html: renderMarkdown(body) };
}
