import { bindTranslations, onLanguageChange, text } from '../assets/language.js';
bindTranslations([
  {selector: 'title', en: "Ray — AI Agent & Backend Engineering Portfolio", zh: "Ray — AI Agent 与后端开发作品集"},
  {selector: '.journey-skip', en: 'Skip to selected work', zh: '跳到精选项目'},
  {selector: '.homepage', attribute: 'aria-label', en: "Ray homepage", zh: "Ray 首页"},
  {selector: '.languages', attribute: 'aria-label', en: 'Language', zh: '语言'},
  {selector: '#device-story', attribute: 'aria-label', en: 'Work to About', zh: '从项目到个人简介'},
  {selector: '#home-loader', attribute: 'aria-label', en: 'Loading homepage', zh: '正在加载首页'},
  {selector: '.loader-error p', en: 'Unable to finish loading. Please try again.', zh: '加载未完成，请重试。'},
  {selector: '.loader-error button', en: 'Retry', zh: '重新加载'},
  {selector: 'meta[name="description"]', attribute: 'content', en: "Ray's personal portfolio and engineering notes: AI Agent applications, backend systems, live interactive demos, and technical writing.", zh: "Ray 的个人网站与校招作品集：聚焦 AI Agent 应用、后端系统架构、可在线体验的工程项目与技术写作。"},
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
