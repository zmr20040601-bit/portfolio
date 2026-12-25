import { onLanguageChange, setLanguage } from '../assets/language.js';

const langButtons = {
  zh: document.querySelector('#writing-lang-zh'),
  en: document.querySelector('#writing-lang-en'),
};

langButtons.zh?.addEventListener('click', () => setLanguage('zh'));
langButtons.en?.addEventListener('click', () => setLanguage('en'));

onLanguageChange(lang => {
  for (const [code, button] of Object.entries(langButtons)) {
    button?.setAttribute('aria-pressed', String(code === lang));
  }
  for (const el of document.querySelectorAll('[data-zh][data-en]')) {
    el.textContent = lang === 'zh' ? el.dataset.zh : el.dataset.en;
  }
  for (const el of document.querySelectorAll('[data-aria-zh][data-aria-en]')) {
    el.setAttribute('aria-label', lang === 'zh' ? el.dataset.ariaZh : el.dataset.ariaEn);
  }
  const titleEl = document.querySelector('title');
  if (titleEl?.dataset.zh && titleEl?.dataset.en) {
    titleEl.textContent = lang === 'zh' ? titleEl.dataset.zh : titleEl.dataset.en;
  }
  const langNote = document.querySelector('[data-lang-note]');
  if (langNote) langNote.hidden = lang === 'zh';
});

const filterButtons = [...document.querySelectorAll('[data-filter-tag]')];
const items = [...document.querySelectorAll('.writing-item')];
const emptyState = document.querySelector('.writing-empty');

function applyTag(tag) {
  let visible = 0;
  for (const btn of filterButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.filterTag === tag));
  }
  for (const item of items) {
    let tags = [];
    try { tags = JSON.parse(item.dataset.tags || '[]'); } catch {}
    const show = tag === 'all' || tags.includes(tag);
    item.hidden = !show;
    if (show) visible++;
  }
  if (emptyState) emptyState.hidden = visible > 0;
}

for (const btn of filterButtons) {
  btn.addEventListener('click', () => applyTag(btn.dataset.filterTag));
}
