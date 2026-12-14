/**
 * templates/business.js —— 展示与管理类应用模板
 * dashboard / landing / crud —— 完整可交互 + 持久化
 */
import { esc, wrapHTML } from './base.js'

function topbar(title, sub, icon = '◆') {
  return `<header class="topbar"><div class="brand"><span class="mark">${icon}</span><span>${esc(title)}</span></div><span class="sub">${esc(sub)}</span></header>`
}

/* ============ DASHBOARD ============ */
export function dashboardApp(spec) {
  const dark = spec.featureFlags.includes('darkmode') || spec.type === 'dashboard'
  const body = `<div class="app" style="${dark ? 'background:#0b1020' : ''}">
    ${topbar(spec.title, '实时数据 · 每 3 秒刷新', '▥')}
    <div class="row" style="margin-bottom:18px;flex-wrap:wrap">
      <button class="btn ghost sm range active" data-r="24h">24 小时</button>
      <button class="btn ghost sm range" data-r="7d">7 天</button>
      <button class="btn ghost sm range" data-r="30d">30 天</button>
      <span style="flex:1"></span><span class="muted" id="clock"></span>
    </div>
    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:18px">
      <div class="card kpi"><div class="muted">总收入</div><div class="val" id="k1">¥0</div><div class="delta up" id="d1">+0%</div></div>
      <div class="card kpi"><div class="muted">活跃用户</div><div class="val" id="k2">0</div><div class="delta up" id="d2">+0%</div></div>
      <div class="card kpi"><div class="muted">转化率</div><div class="val" id="k3">0%</div><div class="delta" id="d3">+0%</div></div>
      <div class="card kpi"><div class="muted">订单数</div><div class="val" id="k4">0</div><div class="delta up" id="d4">+0%</div></div>
    </div>
    <div class="grid" style="grid-template-columns:1.6fr 1fr;margin-bottom:18px">
      <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:16px"><h3 style="font-size:15px">收入趋势</h3><span class="pill">● 实时</span></div>
        <svg id="line" viewBox="0 0 600 200" style="width:100%;height:200px"></svg></div>
      <div class="card"><h3 style="font-size:15px;margin-bottom:16px">流量来源</h3><div id="donutWrap" style="display:flex;align-items:center;gap:16px"><svg id="donut" viewBox="0 0 120 120" style="width:120px;height:120px;flex:none"></svg><div id="legend" style="flex:1;font-size:12px"></div></div></div>
    </div>
    <div class="card"><h3 style="font-size:15px;margin-bottom:14px">实时事件流</h3><div id="feed"></div></div>
  </div>`
  const css = `
    .kpi .val{font-size:27px;font-weight:800;margin:8px 0 4px;letter-spacing:-.5px}
    .delta{font-size:11px;font-weight:700;color:var(--muted)}.delta.up{color:var(--ok)}
    .range.active{background:var(--glow);color:var(--p);border-color:var(--p)}
    .ev{display:flex;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line);font-size:12px}
    .ev:last-child{border:0}.ev .dot{width:8px;height:8px;border-radius:50%;flex:none}
    .ev .who{flex:1}.ev .time{color:var(--muted)}
    @media(max-width:860px){.grid[style*="repeat(4"]{grid-template-columns:repeat(2,1fr)}.grid[style*="1.6fr"]{grid-template-columns:1fr}}
  `
  const script = `
    let range='24h',data=[],events=[];
    const colors=['#7c5cff','#38bdf8','#10b981','#f59e0b'];
    const src=['自然搜索','直接访问','社交媒体','推荐引流'];
    function gen(){const n=range==='24h'?24:range==='7d'?7:30;data=Array.from({length:n},(_,i)=>Math.round(200+Math.sin(i/2)*80+Math.random()*120));}
    function linePath(){const w=600,h=200,pad=10,max=Math.max(...data)*1.1,min=0;
      const pts=data.map((v,i)=>[pad+i*(w-2*pad)/(data.length-1),h-pad-(v-min)/(max-min)*(h-2*pad)]);
      const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
      const area=d+' L'+(w-pad)+','+(h-pad)+' L'+pad+','+(h-pad)+' Z';
      return {d,area,pts,max,min};
    }
    function renderLine(){const {d,area}=linePath();const id='g_'+Math.random().toString(36).slice(2,6);
      document.getElementById('line').innerHTML='<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--p)" stop-opacity=".35"/><stop offset="1" stop-color="var(--p)" stop-opacity="0"/></linearGradient></defs>'+
      '<path d="'+area+'" fill="url(#'+id+')"/><path d="'+d+'" fill="none" stroke="var(--p)" stroke-width="2.5" stroke-linejoin="round"/>'+
      data.map((v,i)=>{const p=linePath().pts[i];return i%Math.ceil(data.length/12)===0?'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3" fill="var(--card)" stroke="var(--p)" stroke-width="2"/>':''}).join('');
    }
    function renderDonut(){const vals=[42,28,18,12];let a=-Math.PI/2;const cx=60,cy=60,r=44,C=2*Math.PI*r;let html='';
      vals.forEach((v,i)=>{const len=C*v/100;html+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="'+colors[i]+'" stroke-width="14" stroke-dasharray="'+len+' '+(C-len)+'" stroke-dashoffset="'+(-a*r)+'" transform="rotate(-90 60 60)"/>';a+=2*Math.PI*v/100;document.getElementById('legend')&&0});
      document.getElementById('donut').innerHTML=html;
      document.getElementById('legend').innerHTML=vals.map((v,i)=>'<div class="row" style="justify-content:space-between;margin-bottom:7px"><span class="row" style="gap:6px"><i style="width:8px;height:8px;border-radius:2px;background:'+colors[i]+';display:inline-block"></i>'+src[i]+'</span><b>'+v+'%</b></div>').join('');
    }
    function renderKPI(){const sum=data.reduce((a,b)=>a+b,0);
      document.getElementById('k1').textContent='¥'+(sum*3.2).toLocaleString('zh-CN',{maximumFractionDigits:0});
      document.getElementById('k2').textContent=(sum/2|0).toLocaleString();
      document.getElementById('k3').textContent=(2.4+Math.random()*1.2).toFixed(1)+'%';
      document.getElementById('k4').textContent=(sum/12|0);
      ['d1','d2','d3','d4'].forEach((id,i)=>{const el=document.getElementById(id);const v=(Math.random()*18-4).toFixed(1);el.textContent=(v>=0?'+':'')+v+'%';el.className='delta '+(v>=0?'up':'')});
    }
    function pushEvent(){const acts=['完成了一笔订单','注册了新账号','浏览了定价页','提交了反馈','加入了购物车'];
      events.unshift({who:'用户 #'+Math.floor(Math.random()*9000+1000),act:acts[Math.floor(Math.random()*acts.length)],time:'刚刚',c:colors[Math.floor(Math.random()*4)]});
      events=events.slice(0,6);
      document.getElementById('feed').innerHTML=events.map(e=>'<div class="ev"><span class="dot" style="background:'+e.c+'"></span><span class="who"><b>'+esc(e.who)+'</b> '+e.act+'</span><span class="time">'+e.time+'</span></div>').join('');
    }
    function tick(){document.getElementById('clock').textContent='上次更新 '+new Date().toLocaleTimeString('zh-CN');renderKPI();renderLine();pushEvent()}
    document.querySelectorAll('.range').forEach(b=>b.onclick=()=>{document.querySelectorAll('.range').forEach(x=>x.classList.remove('active'));b.classList.add('active');range=b.dataset.r;gen();tick();toast('已切换至 '+b.textContent)});
    gen();renderDonut();tick();setInterval(tick,3000);
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_dash_' + hash(spec.title) })
}

/* ============ LANDING ============ */
export function landingApp(spec) {
  const dark = spec.featureFlags.includes('darkmode')
  const body = `<div class="app" style="max-width:100%;padding:0">
    <div style="background:linear-gradient(135deg,var(--p),var(--s));color:#fff;padding:16px 32px;display:flex;justify-content:space-between;align-items:center">
      <div class="brand" style="color:#fff"><span class="mark" style="background:rgba(255,255,255,.2);box-shadow:none">◆</span>${esc(spec.title)}</div>
      <div class="row"><a href="#features" style="color:#fff;text-decoration:none;font-size:13px">功能</a><a href="#pricing" style="color:#fff;text-decoration:none;font-size:13px">定价</a><button class="btn" id="heroCta" style="background:#fff;color:var(--p);box-shadow:none">免费开始</button></div>
    </div>
    <section style="text-align:center;padding:76px 24px 60px;background:radial-gradient(ellipse at top,var(--glow),transparent 65%)">
      <span class="pill" style="background:rgba(255,255,255,.08)">✦ 全新发布 · 限时优惠</span>
      <h1 style="font-size:clamp(32px,5vw,56px);line-height:1.15;font-weight:850;letter-spacing:-1.5px;margin:20px auto 16px;max-width:800px">让每一个想法<br><span style="background:linear-gradient(90deg,var(--p),var(--s));-webkit-background-clip:text;-webkit-text-fill-color:transparent">都值得被实现</span></h1>
      <p style="font-size:17px;color:var(--muted);max-width:560px;margin:0 auto 28px">用更简单的方式，把你的创意变成真正的作品。无需复杂配置，几分钟即可上线。</p>
      <div class="row" style="justify-content:center"><button class="btn" id="cta1" style="font-size:15px;padding:14px 26px">立即开始 →</button><button class="btn ghost" id="cta2" style="font-size:15px;padding:14px 26px">查看演示</button></div>
      <div class="muted" style="margin-top:18px;font-size:12px">★ 4.9 / 5 · 已有 10,000+ 用户在使用</div>
    </section>
    <section id="features" style="padding:20px 32px 60px;max-width:1100px;margin:0 auto">
      <h2 style="text-align:center;font-size:30px;margin-bottom:36px">为你准备的一切</h2>
      <div class="grid" style="grid-template-columns:repeat(3,1fr)">
        ${[['⚡','极速上手','无需复杂配置，注册即用，几分钟完成部署'],['🔒','安全可靠','企业级数据保护，你的数据始终属于你'],['📈','持续增长','内置分析工具，帮你做出更明智的决策'],['🎨','精美设计','精心打磨的界面，每一处细节都恰到好处'],['🤝','团队协作','与团队无缝协作，效率提升看得见'],['🔌','开放集成','连接你常用的工具，工作流更顺畅']].map(f=>`<div class="card"><div style="font-size:28px;margin-bottom:12px">${f[0]}</div><h3 style="font-size:16px;margin-bottom:8px">${f[1]}</h3><p class="muted" style="font-size:13px">${f[2]}</p></div>`).join('')}
      </div>
    </section>
    <section id="pricing" style="padding:50px 32px;background:var(--bg);text-align:center">
      <h2 style="font-size:30px;margin-bottom:10px">简单透明的定价</h2><p class="muted" style="margin-bottom:32px">选择适合你的方案，随时升级或取消</p>
      <div class="grid" style="grid-template-columns:repeat(2,1fr);max-width:760px;margin:0 auto">
        <div class="card"><h3 style="font-size:17px">免费版</h3><div style="font-size:36px;font-weight:800;margin:12px 0">¥0<span class="muted" style="font-size:14px">/月</span></div><p class="muted" style="font-size:13px">适合个人探索和小型项目</p><button class="btn ghost" style="width:100%;margin-top:18px" data-plan="免费版">开始使用</button></div>
        <div class="card" style="border:2px solid var(--p);position:relative"><span class="pill" style="position:absolute;top:-12px;left:50%;transform:translateX(-50%)">最受欢迎</span><h3 style="font-size:17px">专业版</h3><div style="font-size:36px;font-weight:800;margin:12px 0">¥99<span class="muted" style="font-size:14px">/月</span></div><p class="muted" style="font-size:13px">适合成长中的团队</p><button class="btn" style="width:100%;margin-top:18px" data-plan="专业版">立即升级</button></div>
      </div>
    </section>
    <section style="padding:60px 32px;text-align:center;max-width:700px;margin:0 auto">
      <h2 style="font-size:28px;margin-bottom:12px">订阅产品更新</h2><p class="muted" style="margin-bottom:22px">第一时间获取新功能和独家内容</p>
      <div class="row"><input id="email" type="email" placeholder="输入你的邮箱" style="flex:1"><button class="btn" id="sub">订阅</button></div>
      <p class="muted" id="subMsg" style="font-size:12px;margin-top:10px"></p>
    </section>
    <footer style="text-align:center;padding:28px;border-top:1px solid var(--line);color:var(--muted);font-size:12px">© ${new Date().getFullYear()} ${esc(spec.title)} · 由 Prism Studio 生成</footer>
  </div>`
  const css = `@media(max-width:760px){.grid[style*="repeat(3"]{grid-template-columns:1fr}.grid[style*="repeat(2"]{grid-template-columns:1fr}header .row a{display:none}}`
  const script = `
    const subs=store.load([]);
    function notify(msg){document.getElementById('subMsg').textContent=msg;toast(msg)}
    document.getElementById('sub').onclick=()=>{const e=document.getElementById('email').value.trim();if(!/^[^@]+@[^@]+\\.[^@]+$/.test(e)){notify('请输入有效的邮箱地址');return}if(subs.includes(e)){notify('该邮箱已订阅 ✓');return}subs.push(e);store.save(subs);document.getElementById('email').value='';notify('订阅成功！感谢你的关注 🎉')};
    document.getElementById('email').onkeydown=ev=>{if(ev.key==='Enter')document.getElementById('sub').click()};
    [['heroCta','免费开始'],['cta1','立即开始'],['cta2','查看演示']].forEach(([id,label])=>document.getElementById(id).onclick=()=>{document.getElementById('pricing').scrollIntoView({behavior:'smooth'});toast('已跳转至定价方案')});
    document.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>toast('已选择「'+b.dataset.plan+'」，这是演示应用 😊'));
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_landing_' + hash(spec.title) })
}

/* ============ CRUD / GENERIC ============ */
export function crudApp(spec) {
  const dark = spec.featureFlags.includes('darkmode')
  const E = spec.entity || '记录'
  const seed = [
    { id: uid(), name: '示例项目 Alpha', cat: '产品', status: '进行中', owner: '李明', date: today() },
    { id: uid(), name: '客户交付 Beta', cat: '客户', status: '已完成', owner: '张华', date: today() },
    { id: uid(), name: '内部工具优化', cat: '运营', status: '待开始', owner: '王芳', date: today() },
  ]
  const body = `<div class="app">
    ${topbar(spec.title, E + '管理 · 数据保存在本地', '▦')}
    <div class="card" style="margin-bottom:18px">
      <div class="row" style="flex-wrap:wrap">
        <input id="q" placeholder="搜索${E}…" style="flex:1;min-width:180px">
        <select id="cat" style="width:130px"><option value="">全部分类</option><option>产品</option><option>客户</option><option>运营</option></select>
        <select id="status" style="width:130px"><option value="">全部状态</option><option>待开始</option><option>进行中</option><option>已完成</option></select>
        <button class="btn" id="new">＋ 新建${E}</button>
      </div>
    </div>
    <div class="card" style="overflow-x:auto">
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr style="text-align:left;color:var(--muted);font-size:11px;border-bottom:1px solid var(--line)"><th style="padding:10px 8px">${E}名称</th><th>分类</th><th>状态</th><th>负责人</th><th>日期</th><th>操作</th></tr></thead>
        <tbody id="tbody"></tbody>
      </table>
      <div class="row" style="justify-content:space-between;margin-top:16px"><span class="muted" id="info"></span><div class="row" id="pager"></div></div>
    </div>
  </div>
  <div id="modal" style="display:none;position:fixed;inset:0;background:rgba(10,15,30,.5);z-index:50;place-items:center;padding:20px">
    <div class="card" style="width:100%;max-width:440px">
      <h3 id="mTitle" style="font-size:17px;margin-bottom:18px">新建${E}</h3>
      <input id="fName" placeholder="${E}名称" style="margin-bottom:12px">
      <div class="row" style="margin-bottom:12px"><select id="fCat"><option>产品</option><option>客户</option><option>运营</option></select><select id="fStatus"><option>待开始</option><option>进行中</option><option>已完成</option></select></div>
      <input id="fOwner" placeholder="负责人" style="margin-bottom:18px">
      <div class="row" style="justify-content:flex-end"><button class="btn ghost" id="cancel">取消</button><button class="btn" id="save">保存</button></div>
    </div>
  </div>`
  const css = `
    td{padding:12px 8px;border-bottom:1px solid var(--line)}
    tr:hover td{background:var(--bg)}
    .st{font-size:11px;padding:3px 9px;border-radius:6px;font-weight:650}
    .st.进行中{background:#dbeafe;color:#1d4ed8}.st.已完成{background:#dcfce7;color:#15803d}.st.待开始{background:#fef3c7;color:#b45309}
    .act{border:0;background:transparent;color:var(--p);cursor:pointer;font-size:12px;padding:3px 6px}.act.del{color:var(--muted)}.act.del:hover{color:var(--danger)}
    .pg{border:1px solid var(--line);background:var(--card);color:var(--ink);width:30px;height:30px;border-radius:7px;cursor:pointer;font-size:12px}.pg.on{background:var(--p);color:#fff;border-color:var(--p)}
  `
  const script = `
    let rows=store.load(${JSON.stringify(seed)});let page=1,per=5,editId=null;
    const $=id=>document.getElementById(id);
    function filtered(){const q=$('q').value.toLowerCase(),c=$('cat').value,s=$('status').value;
      return rows.filter(r=>(!q||r.name.toLowerCase().includes(q))&&(!c||r.cat===c)&&(!s||r.status===s));
    }
    function render(){const f=filtered();const pages=Math.max(1,Math.ceil(f.length/per));if(page>pages)page=pages;
      const slice=f.slice((page-1)*per,page*per);
      $('tbody').innerHTML=slice.length?slice.map(r=>'<tr><td><b>'+esc(r.name)+'</b></td><td>'+esc(r.cat)+'</td><td><span class="st '+r.status+'">'+r.status+'</span></td><td>'+esc(r.owner)+'</td><td class="muted">'+r.date+'</td><td><button class="act" data-id="'+r.id+'">编辑</button><button class="act del" data-id="'+r.id+'">删除</button></td></tr>').join(''):'<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:36px">没有匹配的${E}</td></tr>';
      $('info').textContent='共 '+f.length+' 条记录 · 第 '+page+'/'+pages+' 页';
      $('pager').innerHTML=Array.from({length:pages},(_,i)=>'<button class="pg '+(page===i+1?'on':'')+'" data-p="'+(i+1)+'">'+(i+1)+'</button>').join('');
      document.querySelectorAll('.act:not(.del)').forEach(b=>b.onclick=()=>openModal(b.dataset.id));
      document.querySelectorAll('.act.del').forEach(b=>b.onclick=()=>{if(confirm('确定删除这条记录吗？')){rows=rows.filter(x=>x.id!==b.dataset.id);store.save(rows);render();toast('已删除')}});
      document.querySelectorAll('.pg').forEach(b=>b.onclick=()=>{page=+b.dataset.p;render()});
    }
    function openModal(id){editId=id||null;const r=id?rows.find(x=>x.id===id):null;$('mTitle').textContent=(id?'编辑':'新建')+'${E}';$('fName').value=r?r.name:'';$('fCat').value=r?r.cat:'产品';$('fStatus').value=r?r.status:'待开始';$('fOwner').value=r?r.owner:'';$('modal').style.display='grid';$('fName').focus()}
    function close(){$('modal').style.display='none'}
    $('new').onclick=()=>openModal();$('cancel').onclick=close;
    $('modal').onclick=e=>{if(e.target===$('modal'))close()};
    $('save').onclick=()=>{const name=$('fName').value.trim();if(!name){toast('请输入名称');return}
      const o={name,cat:$('fCat').value,status:$('fStatus').value,owner:$('fOwner').value||'—',date:today()};
      if(editId){const i=rows.findIndex(x=>x.id===editId);rows[i]={...rows[i],...o};toast('已更新')}else{rows.unshift({id:uid(),...o});toast('已新建${E}')}
      store.save(rows);close();render()};
    ['q','cat','status'].forEach(id=>$(id).oninput=()=>{page=1;render()});
    render();
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_crud_' + hash(spec.title) })
}

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
function hash(s) { let h = 0; for (let i = 0; i < String(s).length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h).toString(36).slice(0, 6) }
