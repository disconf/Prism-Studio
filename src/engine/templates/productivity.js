/**
 * templates/productivity.js —— 效率类应用模板
 * todo / expense / notes / habit —— 均为完整可交互 + localStorage 持久化
 */
import { esc, wrapHTML } from './base.js'

function topbar(title, sub, icon = '◆') {
  return `<header class="topbar"><div class="brand"><span class="mark">${icon}</span><span>${esc(title)}</span></div><span class="sub">${esc(sub)}</span></header>`
}

/* ============ TODO ============ */
export function todoApp(spec) {
  const dark = spec.featureFlags.includes('darkmode')
  const body = `<div class="app">
    ${topbar(spec.title, '把想法变成任务，一步步完成')}
    <div class="card" style="margin-bottom:18px">
      <div class="row" style="margin-bottom:14px;flex-wrap:wrap">
        <input id="new" placeholder="添加一个新任务，回车即可…" style="flex:1;min-width:200px">
        <select id="pri" style="width:110px"><option value="high">高优先级</option><option value="mid" selected>中优先级</option><option value="low">低优先级</option></select>
        <button class="btn" id="add">＋ 添加</button>
      </div>
      <div class="row" id="filters" style="gap:6px;flex-wrap:wrap">
        <button class="btn ghost sm f active" data-f="all">全部</button>
        <button class="btn ghost sm f" data-f="active">进行中</button>
        <button class="btn ghost sm f" data-f="done">已完成</button>
        <span style="flex:1"></span><span class="muted" id="stat"></span>
        <button class="btn ghost sm" id="clearDone">清除已完成</button>
      </div>
    </div>
    <div class="grid" id="list" style="gap:9px"></div>
  </div>`
  const css = `
    .task{display:flex;align-items:center;gap:12px;padding:14px 16px;background:var(--card);border:1px solid var(--line);border-radius:13px;transition:.18s}
    .task:hover{border-color:var(--p);transform:translateX(2px)}
    .task.done{opacity:.55}.task.done .t{text-decoration:line-through}
    .chk{width:21px;height:21px;border:2px solid var(--line);border-radius:7px;cursor:pointer;flex:none;display:grid;place-items:center;transition:.18s}
    .chk.on{background:var(--ok);border-color:var(--ok);color:#fff}
    .t{flex:1;font-weight:550;cursor:pointer}
    .tag{font-size:10px;padding:3px 8px;border-radius:6px;font-weight:700}
    .tag.high{background:#fee2e2;color:#dc2626}.tag.mid{background:#fef3c7;color:#d97706}.tag.low{background:#dcfce7;color:#16a34a}
    .del{border:0;background:transparent;color:var(--muted);cursor:pointer;font-size:17px;padding:2px 6px}.del:hover{color:var(--danger)}
    .f.active{background:var(--glow);color:var(--p);border-color:var(--p)}
    .empty{text-align:center;color:var(--muted);padding:50px 0}
  `
  const script = `
    let tasks=store.load([{id:uid(),t:'体验 Prism Studio 生成的应用 ✨',p:'high',d:false},{id:uid(),t:'试着添加一个自己的任务',p:'mid',d:false},{id:uid(),t:'在下方切换筛选器看看',p:'low',d:true}]);
    let filter='all';
    const priName={high:'高',mid:'中',low:'低'};
    function save(){store.save(tasks);render()}
    function render(){
      const list=document.getElementById('list');
      const shown=tasks.filter(x=>filter==='all'||(filter==='done'?x.d:!x.d));
      const doneN=tasks.filter(x=>x.d).length;
      document.getElementById('stat').textContent=tasks.length+' 项 · 已完成 '+doneN;
      if(!shown.length){list.innerHTML='<div class="empty">这里空空的，添加一个任务吧 🎯</div>';return}
      list.innerHTML=shown.map(x=>'<div class="task '+(x.d?'done':'')+'"><div class="chk '+(x.d?'on':'')+'" data-id="'+x.id+'">'+(x.d?'✓':'')+'</div><span class="t" data-id="'+x.id+'">'+esc(x.t)+'</span><span class="tag '+x.p+'">'+priName[x.p]+'</span><button class="del" data-id="'+x.id+'">✕</button></div>').join('');
      list.querySelectorAll('.chk').forEach(el=>el.onclick=()=>{const t=tasks.find(a=>a.id===el.dataset.id);t.d=!t.d;save()});
      list.querySelectorAll('.t').forEach(el=>el.onclick=()=>{const t=tasks.find(a=>a.id===el.dataset.id);t.d=!t.d;save()});
      list.querySelectorAll('.del').forEach(el=>el.onclick=()=>{tasks=tasks.filter(a=>a.id!==el.dataset.id);save();toast('已删除任务')});
    }
    function add(){const i=document.getElementById('new');const v=i.value.trim();if(!v)return;tasks.unshift({id:uid(),t:v,p:document.getElementById('pri').value,d:false});i.value='';save();toast('任务已添加')}
    document.getElementById('add').onclick=add;
    document.getElementById('new').onkeydown=e=>{if(e.key==='Enter')add()};
    document.querySelectorAll('.f').forEach(b=>b.onclick=()=>{document.querySelectorAll('.f').forEach(x=>x.classList.remove('active'));b.classList.add('active');filter=b.dataset.f;render()});
    document.getElementById('clearDone').onclick=()=>{tasks=tasks.filter(x=>!x.d);save();toast('已清除完成任务')};
    render();
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_todo_' + hash(spec.title) })
}

/* ============ EXPENSE ============ */
export function expenseApp(spec) {
  const dark = spec.featureFlags.includes('darkmode')
  const body = `<div class="app">
    ${topbar(spec.title, '每一笔都清晰可见', '¥')}
    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:18px">
      <div class="card"><div class="muted" style="font-size:12px">本月支出</div><div id="total" style="font-size:28px;font-weight:800;margin-top:6px">¥0</div></div>
      <div class="card"><div class="muted" style="font-size:12px">预算</div><div style="font-size:28px;font-weight:800;margin-top:6px">¥<span id="budgetTxt">3000</span></div></div>
      <div class="card"><div class="muted" style="font-size:12px">剩余可用</div><div id="left" style="font-size:28px;font-weight:800;margin-top:6px;color:var(--ok)">¥0</div></div>
    </div>
    <div class="card" style="margin-bottom:18px"><div class="row" style="flex-wrap:wrap">
      <input id="amt" type="number" placeholder="金额" style="width:110px">
      <input id="note" placeholder="备注，如午餐" style="flex:1;min-width:140px">
      <select id="cat" style="width:120px"><option>餐饮</option><option>交通</option><option>购物</option><option>娱乐</option><option>其他</option></select>
      <button class="btn" id="add">＋ 记一笔</button>
    </div></div>
    <div class="grid" style="grid-template-columns:1.4fr 1fr">
      <div class="card"><h3 style="margin-bottom:14px;font-size:15px">最近记录</h3><div id="list"></div></div>
      <div class="card"><h3 style="margin-bottom:14px;font-size:15px">分类占比</h3><div id="bars"></div></div>
    </div>
  </div>`
  const css = `
    .rec{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--line)}
    .rec:last-child{border:0}.rec .ic{width:34px;height:34px;border-radius:10px;background:var(--glow);color:var(--p);display:grid;place-items:center;font-weight:700;flex:none}
    .rec .info{flex:1}.rec .info b{display:block;font-size:13px}.rec .info span{font-size:11px;color:var(--muted)}
    .rec .money{font-weight:750;color:var(--danger)}
    .bar{margin-bottom:12px}.bar .lbl{display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px}
    .bar .track{height:8px;background:var(--bg);border-radius:8px;overflow:hidden}.bar .fill{height:100%;border-radius:8px;transition:.4s}
    @media(max-width:760px){.grid[style*="1.4fr"]{grid-template-columns:1fr}.grid[style*="repeat(3"]{grid-template-columns:1fr}}
  `
  const script = `
    let data=store.load([]);let budget=3000;
    const cats={'餐饮':'#ef4444','交通':'#3b82f6','购物':'#8b5cf6','娱乐':'#f59e0b','其他':'#10b981'};
    function money(n){return '¥'+Number(n).toLocaleString('zh-CN',{maximumFractionDigits:1})}
    function render(){
      const now=new Date(),mon=now.getMonth(),yr=now.getFullYear();
      const monthly=data.filter(x=>{const d=new Date(x.date);return d.getMonth()===mon&&d.getFullYear()===yr});
      const total=monthly.reduce((s,x)=>s+x.amt,0);
      document.getElementById('total').textContent=money(total);
      const left=budget-total;const le=document.getElementById('left');le.textContent=money(left);le.style.color=left<0?'var(--danger)':'var(--ok)';
      document.getElementById('budgetTxt').textContent=budget;
      const list=document.getElementById('list');
      list.innerHTML=data.length?data.slice(0,8).map(x=>'<div class="rec"><div class="ic">'+esc(x.cat[0])+'</div><div class="info"><b>'+esc(x.note)+'</b><span>'+x.date+' · '+x.cat+'</span></div><div class="money">-'+money(x.amt)+'</div></div>').join(''):'<div class="muted" style="text-align:center;padding:24px">还没有记录，记下第一笔吧</div>';
      const sum={};monthly.forEach(x=>sum[x.cat]=(sum[x.cat]||0)+x.amt);
      const ks=Object.keys(sum);
      document.getElementById('bars').innerHTML=ks.length?ks.map(k=>{const f=total?Math.round(sum[k]/total*100):0;return '<div class="bar"><div class="lbl"><span>'+k+'</span><b>'+money(sum[k])+'</b></div><div class="track"><div class="fill" style="width:'+f+'%;background:'+(cats[k]||'var(--p)')+'"></div></div></div>'}).join(''):'<div class="muted" style="text-align:center;padding:24px">暂无数据</div>';
    }
    function add(){const a=parseFloat(document.getElementById('amt').value);const n=document.getElementById('note').value.trim();const c=document.getElementById('cat').value;
      if(!a||a<=0){toast('请输入有效金额');return}
      data.unshift({amt:a,note:n||c,cat:c,date:today()});store.save(data);document.getElementById('amt').value='';document.getElementById('note').value='';render();toast('已记录 '+money(a));
    }
    document.getElementById('add').onclick=add;
    document.getElementById('amt').onkeydown=e=>{if(e.key==='Enter')add()};
    render();
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_expense_' + hash(spec.title) })
}

/* ============ NOTES ============ */
export function notesApp(spec) {
  const dark = spec.featureFlags.includes('darkmode')
  const body = `<div class="app">
    ${topbar(spec.title, '灵感随时记录', '✎')}
    <div class="grid" style="grid-template-columns:260px 1fr">
      <div class="card" style="min-height:480px">
        <button class="btn" id="new" style="width:100%;margin-bottom:12px">＋ 新建笔记</button>
        <input id="search" placeholder="搜索笔记…" style="margin-bottom:12px">
        <div id="list"></div>
      </div>
      <div class="card">
        <input id="title" placeholder="笔记标题" style="font-size:20px;font-weight:750;border:0;background:transparent;padding:6px 0;margin-bottom:10px">
        <div class="row" style="margin-bottom:10px"><input id="tags" placeholder="标签，用逗号分隔" style="flex:1"><span class="muted" id="saved" style="font-size:11px"></span></div>
        <textarea id="content" placeholder="开始书写你的想法…（支持 # 标题、- 列表 等 Markdown 简写预览）" style="min-height:320px;resize:vertical;line-height:1.7"></textarea>
        <div class="row" style="margin-top:12px"><button class="btn sm" id="preview">切换预览</button><button class="btn ghost sm" id="del">删除</button></div>
        <div id="md" class="muted" style="display:none;margin-top:14px;padding:14px;background:var(--bg);border-radius:10px;line-height:1.8"></div>
      </div>
    </div>
  </div>`
  const css = `
    .note{padding:11px 12px;border-radius:10px;cursor:pointer;margin-bottom:6px;border:1px solid transparent;transition:.15s}
    .note:hover{background:var(--bg)}.note.active{background:var(--glow);border-color:var(--p)}
    .note b{display:block;font-size:13px;margin-bottom:3px}.note span{font-size:11px;color:var(--muted)}
    .md h1{font-size:22px;margin:8px 0}.md h2{font-size:18px;margin:8px 0}.md li{margin-left:20px}
    @media(max-width:720px){.grid[style*="260px"]{grid-template-columns:1fr}}
  `
  const script = `
    let notes=store.load([{id:uid(),title:'欢迎使用笔记空间',tags:'入门,示例',content:'# 你好！\\n\\n这是一个可交互的笔记应用。\\n\\n- 左侧新建和搜索笔记\\n- 右侧编辑内容\\n- 点击「切换预览」查看 Markdown\\n\\n所有内容自动保存在本地。',date:today()}]);
    let cur=notes[0]?notes[0].id:null,preview=false;
    const $=id=>document.getElementById(id);
    function save(){store.save(notes)}
    function renderList(){
      const q=$('search').value.toLowerCase();
      $('list').innerHTML=notes.filter(n=>(n.title+n.content+n.tags).toLowerCase().includes(q)).map(n=>'<div class="note '+(n.id===cur?'active':'')+'" data-id="'+n.id+'"><b>'+esc(n.title||'无标题')+'</b><span>'+esc(n.tags||'无标签')+' · '+n.date+'</span></div>').join('')||'<div class="muted" style="padding:12px;font-size:12px">没有匹配的笔记</div>';
      document.querySelectorAll('.note').forEach(el=>el.onclick=()=>open(el.dataset.id));
    }
    function open(id){cur=id;const n=notes.find(x=>x.id===id);if(!n)return;$('title').value=n.title;$('tags').value=n.tags;$('content').value=n.content;renderList();renderMd()}
    function current(){return notes.find(x=>x.id===cur)}
    function sync(){const n=current();if(!n)return;n.title=$('title').value;n.tags=$('tags').value;n.content=$('content').value;n.date=today();save();renderList();renderMd();$('saved').textContent='已保存 ✓';clearTimeout(window._st);window._st=setTimeout(()=>$('saved').textContent='',1500)}
    function md(t){let h=esc(t);h=h.replace(/^# (.*)$/gm,'<h1>$1</h1>').replace(/^## (.*)$/gm,'<h2>$1</h2>').replace(/^- (.*)$/gm,'<li>$1</li>').replace(/\\*\\*(.*?)\\*\\*/g,'<b>$1</b>');return h}
    function renderMd(){$('md').innerHTML='<div class="md">'+md(current()?current().content:'')+'</div>'}
    $('new').onclick=()=>{const n={id:uid(),title:'无标题笔记',tags:'',content:'',date:today()};notes.unshift(n);cur=n.id;save();open(n.id);$('title').focus();toast('已新建笔记')};
    $('search').oninput=renderList;
    ['title','tags','content'].forEach(id=>$(id).oninput=sync);
    $('preview').onclick=()=>{preview=!preview;$('content').style.display=preview?'none':'block';$('md').style.display=preview?'block':'none';$('preview').textContent=preview?'编辑':'切换预览';renderMd()};
    $('del').onclick=()=>{if(!cur)return;notes=notes.filter(x=>x.id!==cur);cur=notes[0]?notes[0].id:null;save();if(cur)open(cur);else{$('title').value='';$('content').value='';$('tags').value='';renderList()}toast('已删除')};
    renderList();if(cur)open(cur);
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_notes_' + hash(spec.title) })
}

/* ============ HABIT ============ */
export function habitApp(spec) {
  const dark = spec.featureFlags.includes('darkmode')
  const body = `<div class="app">
    ${topbar(spec.title, '坚持，从今天开始', '✦')}
    <div class="card" style="margin-bottom:18px"><div class="row" style="flex-wrap:wrap">
      <input id="newh" placeholder="添加一个新习惯，如「每天阅读 20 分钟」" style="flex:1;min-width:220px">
      <button class="btn" id="add">＋ 添加习惯</button>
    </div></div>
    <div class="grid" id="list" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))"></div>
  </div>`
  const css = `
    .habit{padding:18px}
    .habit .h-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
    .habit .h-top b{font-size:15px}.habit .streak{font-size:11px;color:var(--p);font-weight:700}
    .days{display:flex;gap:6px;margin:12px 0}
    .day{flex:1;aspect-ratio:1;border-radius:8px;background:var(--bg);border:1px solid var(--line);display:grid;place-items:center;font-size:10px;color:var(--muted);cursor:pointer;transition:.15s}
    .day.on{background:linear-gradient(135deg,var(--p),var(--s));color:#fff;border-color:transparent;box-shadow:0 3px 8px var(--glow)}
    .day:hover{transform:scale(1.08)}
    .habit .foot{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--muted)}
    .habit .del{border:0;background:transparent;color:var(--muted);cursor:pointer}.habit .del:hover{color:var(--danger)}
    .bigcheck{width:44px;height:44px;border-radius:50%;border:2px solid var(--line);background:transparent;color:var(--muted);font-size:19px;cursor:pointer;transition:.2s}
    .bigcheck.on{background:var(--ok);border-color:var(--ok);color:#fff}
  `
  const script = `
    let habits=store.load([{id:uid(),name:'每天阅读 20 分钟',days:[true,true,true,false,true,false,false]},{id:uid(),name:'喝水 8 杯',days:[true,true,true,true,true,true,false]}]);
    const labels=['一','二','三','四','五','六','日'];
    function streak(d){let n=0;for(let i=d.length-1;i>=0;i--){if(d[i])n++;else break}return n}
    function save(){store.save(habits);render()}
    function render(){
      document.getElementById('list').innerHTML=habits.map(h=>{
        const done=h.days.filter(Boolean).length;const st=streak(h.days);
        return '<div class="card habit"><div class="h-top"><b>✦ '+esc(h.name)+'</b><button class="del" data-id="'+h.id+'">✕</button></div>'+
        '<div class="days">'+h.days.map((d,i)=>'<div class="day '+(d?'on':'')+'" data-id="'+h.id+'" data-i="'+i+'">'+labels[i]+'</div>').join('')+'</div>'+
        '<div class="foot"><span>本周完成 '+done+'/7 · 连续 '+st+' 天</span><button class="bigcheck '+(h.days[6]?'on':'')+'" data-id="'+h.id+'">'+(h.days[6]?'✓':'○')+'</button></div></div>'
      }).join('')||'<div class="muted" style="text-align:center;padding:40px">添加一个习惯，开始坚持吧</div>';
      document.querySelectorAll('.day').forEach(el=>el.onclick=()=>{const h=habits.find(x=>x.id===el.dataset.id);const i=+el.dataset.i;h.days[i]=!h.days[i];save()});
      document.querySelectorAll('.bigcheck').forEach(el=>el.onclick=()=>{const h=habits.find(x=>x.id===el.dataset.id);h.days[6]=!h.days[6];save();toast(h.days[6]?'今日打卡完成 🎉':'已取消今日打卡')});
      document.querySelectorAll('.del').forEach(el=>el.onclick=()=>{habits=habits.filter(x=>x.id!==el.dataset.id);save();toast('已删除习惯')});
    }
    document.getElementById('add').onclick=()=>{const i=document.getElementById('newh');if(!i.value.trim())return;habits.push({id:uid(),name:i.value.trim(),days:[false,false,false,false,false,false,false]});i.value='';save();toast('已添加习惯')};
    document.getElementById('newh').onkeydown=e=>{if(e.key==='Enter')document.getElementById('add').click()};
    render();
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_habit_' + hash(spec.title) })
}

function hash(s) { let h = 0; for (let i = 0; i < String(s).length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h).toString(36).slice(0, 6) }
