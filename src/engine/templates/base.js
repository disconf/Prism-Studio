/**
 * templates/base.js —— 生成应用的共享基础设施
 * 输出自包含的 HTML 文档（内联 CSS + JS + localStorage 持久化），
 * 通过 iframe srcDoc 渲染，沙箱内可真实交互。
 */

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

/** 生成注入主题的公共 CSS */
export function baseCSS(theme, opts = {}) {
  const p = theme.primary, s = theme.secondary, glow = theme.glow
  const dark = opts.dark || false
  return `
  :root{--p:${p};--s:${s};--glow:${glow};--bg:${dark ? '#0b1020' : '#f6f7fb'};--card:${dark ? '#141a2e' : '#fff'};--ink:${dark ? '#e8ecf7' : '#1a1f36'};--muted:${dark ? '#8b93ab' : '#6b7280'};--line:${dark ? '#262e48' : '#e8eaf1'};--ok:#10b981;--warn:#f59e0b;--danger:#ef4444}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;background:var(--bg);color:var(--ink);min-height:100vh;font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased}
  .app{max-width:1100px;margin:0 auto;padding:28px 22px 60px}
  .topbar{display:flex;align-items:center;justify-content:space-between;margin-bottom:26px;gap:16px}
  .brand{display:flex;align-items:center;gap:11px;font-weight:800;font-size:19px;letter-spacing:-.3px}
  .brand .mark{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,var(--p),var(--s));display:grid;place-items:center;color:#fff;font-size:17px;box-shadow:0 6px 18px var(--glow)}
  .sub{font-size:12px;color:var(--muted);font-weight:500}
  .card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px;box-shadow:0 1px 3px rgba(16,24,40,.04)}
  .btn{border:0;background:linear-gradient(135deg,var(--p),var(--s));color:#fff;padding:10px 17px;border-radius:10px;font-size:13px;font-weight:650;cursor:pointer;transition:.18s;box-shadow:0 4px 12px var(--glow)}
  .btn:hover{transform:translateY(-1px);filter:brightness(1.06)}
  .btn.ghost{background:transparent;color:var(--muted);box-shadow:none;border:1px solid var(--line)}
  .btn.ghost:hover{color:var(--p);border-color:var(--p)}
  .btn.sm{padding:6px 11px;font-size:12px;border-radius:8px}
  input,textarea,select{font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px;outline:0;transition:.18s;width:100%}
  input:focus,textarea:focus,select:focus{border-color:var(--p);box-shadow:0 0 0 3px var(--glow)}
  .row{display:flex;gap:10px;align-items:center}
  .grid{display:grid;gap:16px}
  .muted{color:var(--muted)}
  .pill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:650;background:var(--glow);color:var(--p)}
  .toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(20px);background:#1a1f36;color:#fff;padding:11px 20px;border-radius:10px;font-size:13px;opacity:0;pointer-events:none;transition:.25s;z-index:99;box-shadow:0 10px 30px rgba(0,0,0,.25)}
  .toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
  ::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:var(--line);border-radius:8px}
  @media(max-width:640px){.app{padding:18px 14px 50px}.topbar{flex-wrap:wrap}}
  `
}

/** 持久化工具脚本（每应用独立命名空间） */
export function storageJS(key) {
  return `
  const NS='${key}';
  function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  const store={load(d){try{const v=localStorage.getItem(NS);return v?JSON.parse(v):d}catch(e){return d}},save(v){try{localStorage.setItem(NS,JSON.stringify(v))}catch(e){}},clear(){localStorage.removeItem(NS)}};
  function toast(msg){let t=document.getElementById('_toast');if(!t){t=document.createElement('div');t.id='_toast';t.className='toast';document.body.appendChild(t)}t.textContent=msg;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),1800)}
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
  function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  `
}

/** 组装完整 HTML 文档 */
export function wrapHTML({ title, theme, dark, css, body, script, storeKey }) {
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${baseCSS(theme, { dark })}${css || ''}</style></head><body>${body}<script>${storageJS(storeKey)}${script || ''}<\/script></body></html>`
}
