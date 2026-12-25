// This module's location defines the deployment root, including a subdirectory.
export const basePath = new URL('../', import.meta.url).pathname;
export const siteURL = path => basePath + String(path || '').replace(/^\/+/, '');
export function routePath(value = location) {
 const url = new URL(value.href || value, location.href);
 if (url.origin !== location.origin || !url.pathname.startsWith(basePath)) return null;
 return url.pathname.slice(basePath.length);
}
export const projectIds = Object.freeze(["agent-workspace","backend-gateway","rag-knowledge-engine","distributed-scheduler","multi-agent-planner","agent-eval-harness","mcp-tool-hub","agent-memory-store","backend-cache-layer","backend-auth-service","backend-event-bus","backend-kv-engine","backend-observability","backend-rate-limiter","lab-cli-toolkit","lab-prompt-workbench","lab-benchmark-suite","lab-sandbox-runner","lab-portfolio-site"]);
export const defaultProjectId = "agent-workspace";
const aliases = Object.fromEntries(projectIds.map((id, index) => ['project-' + String(index + 1).padStart(2, '0'), id]));
export const normalizeProjectId = id => typeof id !== 'string' ? null : projectIds.includes(id) ? id : Object.hasOwn(aliases, id) ? aliases[id] : null;
export const isProjectId = id => normalizeProjectId(id) !== null;
