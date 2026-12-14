/**
 * templates/misc.js —— 交互演示类应用模板
 * chat / calculator —— 完整可交互 + localStorage 持久化
 */
import { esc, wrapHTML } from './base.js'

function topbar(title, sub, icon = '◆') {
  return `<header class="topbar"><div class="brand"><span class="mark">${icon}</span><span>${esc(title)}</span></div><span class="sub">${esc(sub)}</span></header>`
}

/* ============ CHAT ============ */
export function chatApp(spec) {
  const dark = spec.featureFlags.includes('darkmode') || true
  const body = `<div class="app" style="max-width:860px;padding-top:20px">
    ${topbar(spec.title, '多会话 · 自动回复演示', '💬')}
    <div class="card" style="padding:0;overflow:hidden;height:min(70vh,620px);display:flex;flex-direction:column">
      <div id="sessions" style="display:flex;gap:6px;padding:12px 14px;border-bottom:1px solid var(--line);overflow-x:auto;align-items:center"></div>
      <div id="msgs" style="flex:1;overflow-y:auto;padding:18px"></div>
      <div class="row" style="padding:12px 14px;border-top:1px solid var(--line)">
        <div id="emojis" style="display:flex;gap:4px"></div>
        <input id="input" placeholder="输入消息，回车发送…" style="flex:1">
        <button class="btn" id="send">发送</button>
      </div>
    </div>
  </div>`
  const css = `
    .sess{padding:6px 12px;border-radius:8px;background:var(--bg);cursor:pointer;font-size:12px;white-space:nowrap;border:1px solid transparent}
    .sess.on{background:var(--glow);color:var(--p);border-color:var(--p);font-weight:650}
    .sess.add{color:var(--p);font-weight:700}
    .msg{display:flex;gap:9px;margin-bottom:14px;align-items:flex-end}
    .msg.me{flex-direction:row-reverse}
    .msg .av{width:30px;height:30px;border-radius:9px;flex:none;display:grid;place-items:center;font-size:13px;background:var(--glow);color:var(--p)}
    .msg.me .av{background:linear-gradient(135deg,var(--p),var(--s));color:#fff}
    .msg .bub{max-width:70%;padding:9px 13px;border-radius:12px;background:var(--bg);font-size:13px;line-height:1.6}
    .msg.me .bub{background:linear-gradient(135deg,var(--p),var(--s));color:#fff}
    .msg .tm{font-size:10px;color:var(--muted);margin-top:3px}
    .emo{cursor:pointer;font-size:16px;padding:2px;border-radius:6px}.emo:hover{background:var(--bg)}
  `
  const script = `
    let db=store.load({sessions:[{id:'s1',name:'新对话'}],cur:'s1',msgs:{s1:[{me:false,t:'你好！我是演示助手 👋 试着发条消息给我吧。',tm:'刚刚'}]}});
    const $=id=>document.getElementById(id);
    function save(){store.save(db)}
    function sess(){return db.msgs[db.cur]||[]}
    function renderSessions(){$('sessions').innerHTML=db.sessions.map(s=>'<div class="sess '+(s.id===db.cur?'on':'')+'" data-id="'+s.id+'">💬 '+esc(s.name)+'</div>').join('')+'<div class="sess add" id="addSess">＋ 新会话</div>';
      document.querySelectorAll('.sess[data-id]').forEach(el=>el.onclick=()=>{db.cur=el.dataset.id;save();renderAll()});
      $('addSess').onclick=()=>{const id=uid();db.sessions.push({id,name:'对话 '+(db.sessions.length+1)});db.msgs[id]=[];db.cur=id;save();renderAll()};
    }
    function renderMsgs(){const box=$('msgs');box.innerHTML=sess().map(m=>'<div class="msg '+(m.me?'me':'')+'"><div class="av">'+(m.me?'我':'🤖')+'</div><div><div class="bub">'+esc(m.t)+'</div><div class="tm">'+m.tm+'</div></div></div>').join('')||'<div class="muted" style="text-align:center;padding:40px">开始一段新对话吧</div>';box.scrollTop=box.scrollHeight}
    function renderAll(){renderSessions();renderMsgs()}
    const replies=['收到你的消息了！这是演示自动回复 🤖','有意思，能再多说一点吗？','我是一个本地演示助手，数据都保存在你的浏览器里。','好的，我记下了 ✓','试试切换上方会话，或新建对话吧！'];
    function send(){const i=$('input');const t=i.value.trim();if(!t)return;
      if(!db.msgs[db.cur])db.msgs[db.cur]=[];
      const sid=db.cur;
      db.msgs[sid].push({me:true,t,tm:now()});i.value='';save();renderMsgs();
      setTimeout(()=>{if(!db.msgs[sid])return;db.msgs[sid].push({me:false,t:replies[Math.floor(Math.random()*replies.length)],tm:'刚刚'});save();if(db.cur===sid)renderMsgs()},600+Math.random()*500);
    }
    function now(){return new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}
    $('send').onclick=send;$('input').onkeydown=e=>{if(e.key==='Enter')send()};
    ['😀','👍','🎉','❤️','🚀'].forEach(e=>{const s=document.createElement('span');s.className='emo';s.textContent=e;s.onclick=()=>{$('input').value+=e;$('input').focus()};$('emojis').appendChild(s)});
    renderAll();
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_chat_' + hash(spec.title) })
}

/* ============ CALCULATOR ============ */
export function calcApp(spec) {
  const dark = spec.featureFlags.includes('darkmode')
  const body = `<div class="app" style="max-width:520px">
    ${topbar(spec.title, '支持键盘输入 · 历史记录', '⌗')}
    <div class="card">
      <input id="disp" value="0" readonly style="text-align:right;font-size:38px;font-weight:750;border:0;background:transparent;padding:18px 8px;letter-spacing:-1px">
      <div class="grid" id="keys" style="grid-template-columns:repeat(4,1fr);gap:9px;margin-top:8px"></div>
      <div style="margin-top:18px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><b style="font-size:13px">计算历史</b><button class="btn ghost sm" id="clearHis">清空</button></div><div id="his" style="font-size:12px;max-height:150px;overflow-y:auto"></div></div>
    </div>
  </div>`
  const css = `
    .key{padding:16px 0;border-radius:12px;border:1px solid var(--line);background:var(--bg);font-size:17px;font-weight:650;cursor:pointer;transition:.12s}
    .key:hover{background:var(--glow);border-color:var(--p)}.key.op{color:var(--p);font-weight:750}.key.eq{background:linear-gradient(135deg,var(--p),var(--s));color:#fff;border:0}
    .hi{padding:7px 0;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;cursor:pointer}.hi:hover{color:var(--p)}
  `
  const script = `
    let expr='',his=store.load([]);const $=id=>document.getElementById(id);
    const keys=['C','(',')','⌫','7','8','9','÷','4','5','6','×','1','2','3','−','0','.','=','+'];
    $('keys').innerHTML=keys.map(k=>'<button class="key '+(['÷','×','−','+','=','(',')'].includes(k)?'op':'')+' '+(k==='='?'eq':'')+'" data-k="'+k+'">'+k+'</button>').join('');
    function show(){$('disp').value=expr||'0'}
    function calc(s){try{let e=s.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');if(!/^[0-9+\\-*/().\\s]+$/.test(e))return null;const v=Function('"use strict";return('+e+')')();if(!isFinite(v))return null;return Math.round(v*1e10)/1e10}catch(x){return null}}
    function press(k){if(k==='C'){expr='';show();return}if(k==='⌫'){expr=expr.slice(0,-1);show();return}if(k==='='){const v=calc(expr);if(v===null){$('disp').value='错误';expr='';return}his.unshift({e:expr,r:v});his=his.slice(0,20);store.save(his);expr=String(v);renderHis();show();toast('结果已保存');return}expr+=k;show()}
    function renderHis(){$('his').innerHTML=his.length?his.map((h,i)=>'<div class="hi" data-i="'+i+'"><span>'+esc(h.e)+' =</span><b>'+h.r+'</b></div>').join(''):'<div class="muted" style="padding:12px 0">暂无历史</div>';
      document.querySelectorAll('.hi').forEach(el=>el.onclick=()=>{expr=String(his[+el.dataset.i].r);show()})}
    document.querySelectorAll('.key').forEach(b=>b.onclick=()=>press(b.dataset.k));
    $('clearHis').onclick=()=>{his=[];store.save(his);renderHis()};
    document.addEventListener('keydown',e=>{const map={'Enter':'=','Backspace':'⌫','Escape':'C','*':'×','/':'÷','-':'−'};const k=map[e.key]||(/[0-9.()+]/.test(e.key)?e.key:null);if(k){e.preventDefault();press(k)}});
    renderHis();
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_calc_' + hash(spec.title) })
}

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }
function hash(s) { let h = 0; for (let i = 0; i < String(s).length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h).toString(36).slice(0, 6) }
