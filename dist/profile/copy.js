import { bindTranslations } from '../assets/language.js';
bindTranslations([
  {
    "selector": "#profile",
    "attribute": "aria-label",
    "zh": "关于 Ray"
  },
  {
    "selector": "#connect-title .profile-heading-label",
    "attribute": "text",
    "zh": "联系与入口"
  },
  {
    "selector": "#background-title .profile-heading-label",
    "attribute": "text",
    "zh": "个人背景"
  },
  {
    "selector": "#recognition-title .profile-heading-label",
    "attribute": "text",
    "zh": "作品与写作"
  },
  {
    "selector": ".profile-role",
    "attribute": "text",
    "zh": "AI Agent & 后端开发 · 校招作品集"
  },
  {
    "selector": ".profile-timezone",
    "zh": "欢迎浏览我的项目与文章。<br>如需交流校招机会或技术细节，<br>随时通过邮件或 GitHub 联系我。"
  },
  {
    "selector": ".profile-year a",
    "attribute": "text",
    "zh": "持续打磨可上线的工程项目"
  },
  {
    "selector": "#beijing-time",
    "attribute": "aria-label",
    "zh": "当前北京时间"
  },
  {
    "selector": ".profile-education p:nth-child(1)",
    "zh": "聚焦方向：AI Agent 工程化与高并发后端服务<span>热衷把想法做成可在线体验的完整系统。</span>"
  },
  {
    "selector": ".profile-education p:nth-child(2)",
    "zh": "核心技术栈：Python / Go / Java · LLM · Distributed Systems<span>在 content/site.config.json 中可随时更新学校与履历。</span>"
  },
  {
    "selector": ".profile-links [data-connect-index=\"0\"] a",
    "attribute": "text",
    "zh": "文章与想法"
  },
  {
    "selector": ".profile-links [data-connect-index=\"1\"] a",
    "attribute": "text",
    "zh": "全部作品"
  },
  {
    "selector": ".profile-links [data-connect-index=\"2\"] a",
    "attribute": "text",
    "zh": "GitHub"
  },
  {
    "selector": ".profile-links [data-connect-index=\"3\"] a",
    "attribute": "text",
    "zh": "发送邮件"
  },
  {
    "selector": "#open-wechat",
    "attribute": "text",
    "zh": "联系方式与直达"
  },
  {
    "selector": "#wechat-title",
    "attribute": "text",
    "zh": "联系 Ray"
  },
  {
    "selector": ".wechat-close",
    "attribute": "aria-label",
    "zh": "关闭联系 Ray"
  },
  {
    "selector": ".wechat-handle",
    "attribute": "text",
    "zh": "你可以在 content/site.config.json 里替换成自己的真实邮箱、GitHub 和简历链接。"
  },
  {
    "selector": ".profile-repositories [data-dialog-index=\"0\"] a",
    "attribute": "text",
    "zh": "文章与想法 ↗"
  },
  {
    "selector": ".profile-repositories [data-dialog-index=\"1\"] a",
    "attribute": "text",
    "zh": "全部项目画廊 ↗"
  },
  {
    "selector": ".profile-repositories [data-dialog-index=\"2\"] a",
    "attribute": "text",
    "zh": "GitHub 主页 ↗"
  },
  {
    "selector": ".profile-repositories [data-dialog-index=\"3\"] a",
    "attribute": "text",
    "zh": "邮箱：ray@example.com ↗"
  },
  {
    "selector": ".profile-awards [data-highlight-index=\"0\"] strong",
    "attribute": "text",
    "zh": "AI Agent 项目 01"
  },
  {
    "selector": ".profile-awards [data-highlight-index=\"0\"] span",
    "attribute": "text",
    "zh": "核心 AI Agent 项目，支持在线体验与源码查看。"
  },
  {
    "selector": ".profile-awards [data-highlight-index=\"1\"] strong",
    "attribute": "text",
    "zh": "高并发后端服务 02"
  },
  {
    "selector": ".profile-awards [data-highlight-index=\"1\"] span",
    "attribute": "text",
    "zh": "后端架构、稳定性与并发实践。"
  },
  {
    "selector": ".profile-awards [data-highlight-index=\"2\"] strong",
    "attribute": "text",
    "zh": "文章与技术想法"
  },
  {
    "selector": ".profile-awards [data-highlight-index=\"2\"] span",
    "attribute": "text",
    "zh": "记录 AI Agent 架构思考与后端工程复盘。"
  },
  {
    "selector": ".profile-awards [data-highlight-index=\"3\"] strong",
    "attribute": "text",
    "zh": "全部项目画廊"
  },
  {
    "selector": ".profile-awards [data-highlight-index=\"3\"] span",
    "attribute": "text",
    "zh": "在 3D 环形画廊里浏览全部项目与实验。"
  },
  {
    "selector": ".profile-statements",
    "attribute": "aria-label",
    "zh": "关于 Ray"
  }
]);
export const chineseStatements = [
  "<strong>好的工程作品应当能被直接点开、真实运行。</strong>这份个人网站用来集中呈现我在 AI Agent 与后端系统上的实践，把架构设计、关键取舍与可在线体验的入口放在同一个地方。",
  "<strong>比起纸面上的技术名词，我更在意系统在真实边界条件下的表现。</strong>从工具调用的稳定性、并发请求的一致性，到一次失败后的优雅降级，每一个项目都是一次完整的工程闭环训练。",
  "<strong>这里也会持续记录我的思考与踩坑复盘。</strong>欢迎顺着项目链接亲自体验，或去文章区读一读背后的设计记录。如果你正在寻找踏实能落地的校招工程师，<strong>很高兴认识你。</strong>"
];
