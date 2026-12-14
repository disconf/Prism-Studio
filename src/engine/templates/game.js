/**
 * templates/game.js —— 趣味类应用模板
 * game (2048 小游戏) / timer (番茄钟)
 */
import { esc, wrapHTML } from './base.js'

function topbar(title, sub, icon = '◆') {
  return `<header class="topbar"><div class="brand"><span class="mark">${icon}</span><span>${esc(title)}</span></div><span class="sub">${esc(sub)}</span></header>`
}

/* ============ GAME: 2048 ============ */
export function gameApp(spec) {
  const dark = true
  const body = `<div class="app" style="max-width:520px">
    ${topbar(spec.title, '方向键 / WASD 移动方块', '🎮')}
    <div class="card" style="text-align:center">
      <div class="row" style="justify-content:space-between;margin-bottom:14px">
        <div><div class="muted" style="font-size:11px">得分</div><div id="score" style="font-size:24px;font-weight:800">0</div></div>
        <div><div class="muted" style="font-size:11px">最高分</div><div id="best" style="font-size:24px;font-weight:800;color:var(--p)">0</div></div>
        <button class="btn" id="restart">↻ 重开</button>
      </div>
      <div id="board" style="display:grid;grid-template-columns:repeat(4,1fr);gap:9px;background:var(--bg);padding:11px;border-radius:14px"></div>
      <p class="muted" style="font-size:12px;margin-top:14px">合并相同数字，达到 2048 即获胜 · 数据自动保存</p>
    </div>
  </div>`
  const css = `
    .cell{aspect-ratio:1;border-radius:10px;display:grid;place-items:center;font-weight:800;font-size:clamp(18px,5vw,30px);background:var(--card);color:var(--ink);transition:.12s}
    @media(max-width:480px){.app{padding:14px 10px}}
  `
  const script = `
    let g=store.load(null)||{b:newboard(),s:0,best:0};if(!g.b)g.b=newboard();
    const $=id=>document.getElementById(id);
    const colors={2:'#e8eaf1',4:'#dbeafe',8:'#bfdbfe',16:'#93c5fd',32:'#60a5fa',64:'#3b82f6',128:'#818cf8',256:'#7c5cff',512:'#a855f7',1024:'#c026d3',2048:'#e11d48'};
    function newboard(){const b=Array(16).fill(0);b[Math.floor(Math.random()*16)]=2;b[Math.floor(Math.random()*16)]=2;return b}
    function save(){store.save(g)}
    function render(){const cellV=[...g.b];$('#board').innerHTML=cellV.map(v=>'<div class="cell" style="background:'+(colors[v]||'#1e293b')+';color:'+([2,4,8].includes(v)?'#1a1f36':'#fff')+'">'+(v||'')+'</div>').join('');$('#score').textContent=g.s;$('#best').textContent=g.best}
    function spawn(){const e=[];g.b.forEach((v,i)=>{if(!v)e.push(i)});if(e.length)g.b[e[Math.floor(Math.random()*e.length)]]=Math.random()<.9?2:4}
    function move(dir){
      let moved=false;const b=g.b;
      for(let i=0;i<4;i++){
        let line=[];for(let j=0;j<4;j++){const idx=dir==='left'?i*4+j:dir==='right'?i*4+3-j:dir==='up'?j*4+i:j===3?i*4+3:12+(3-j)*4+i;line.push(idx)}
        let vals=line.map(k=>b[k]).filter(v=>v);
        if(dir==='right'||dir==='down')vals.reverse();
        const merged=[];for(let k=0;k<vals.length;k++){if(k+1<vals.length&&vals[k]===vals[k+1]){merged.push(vals[k]*2);g.s+=vals[k]*2;k++}else merged.push(vals[k])}
        if(dir==='right'||dir==='down')merged.reverse();
        while(merged.length<4)merged.push(0);
        line.forEach((idx,k)=>{if(b[idx]!==merged[k])moved=true;b[idx]=merged[k]});
      }
      if(moved){if(g.s>g.best)g.best=g.s;spawn();save();render();if(g.b.includes(2048))toast('🎉 恭喜达到 2048！')}
    }
    document.addEventListener('keydown',e=>{const m={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down'};if(m[e.key]){e.preventDefault();move(m[e.key])}});
    $('#restart').onclick=()=>{if(confirm('重新开始游戏？')){g={b:newboard(),s:0,best:g.best};save();render();toast('已重新开始')}};
    render();
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_game_' + hash(spec.title) })
}

/* ============ TIMER: 番茄钟 ============ */
export function timerApp(spec) {
  const dark = true
  const body = `<div class="app" style="max-width:560px">
    ${topbar(spec.title, '专注当下，一次只做一件事', '⏱')}
    <div class="card" style="text-align:center;padding:36px 24px">
      <div class="row" style="justify-content:center;margin-bottom:24px">
        ${[['专注',25],['短休',5],['长休',15]].map((p,i)=>`<button class="btn ghost sm preset ${i === 0 ? 'active' : ''}" data-m="${p[1]}">${p[0]} ${p[1]}min</button>`).join('')}
      </div>
      <div style="position:relative;width:220px;height:220px;margin:0 auto 24px">
        <svg viewBox="0 0 220 220" style="width:100%;height:100%;transform:rotate(-90deg)">
          <circle cx="110" cy="110" r="96" fill="none" stroke="var(--line)" stroke-width="10"/>
          <circle id="ring" cx="110" cy="110" r="96" fill="none" stroke="url(#tg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="603" stroke-dashoffset="0"/>
          <defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--p)"/><stop offset="1" stop-color="var(--s)"/></linearGradient></defs>
        </svg>
        <div style="position:absolute;inset:0;display:grid;place-content:center"><div id="time" style="font-size:48px;font-weight:800;letter-spacing:-2px">25:00</div><div class="muted" id="phase" style="font-size:12px">专注时间</div></div>
      </div>
      <div class="row" style="justify-content:center"><button class="btn" id="toggle" style="font-size:15px;padding:13px 30px">▶ 开始专注</button><button class="btn ghost" id="reset">↻ 重置</button></div>
      <div style="margin-top:28px;padding-top:20px;border-top:1px solid var(--line)"><span class="muted" style="font-size:12px">今日已完成 </span><b id="count" style="font-size:20px;color:var(--p)">0</b><span class="muted" style="font-size:12px"> 个番茄</span></div>
    </div>
  </div>`
  const css = `.preset.active{background:var(--glow);color:var(--p);border-color:var(--p)}`
  const script = `
    let total=25*60,left=total,running=false,timer=null,stats=store.load({date:today(),n:0});
    if(stats.date!==today()){stats={date:today(),n:0};store.save(stats)}
    const $=id=>document.getElementById(id);
    function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
    function draw(){$('time').textContent=fmt(left);const c=603; $('ring').style.strokeDashoffset=(c*(1-left/total)).toFixed(1)}
    function start(){if(running)return;running=true;$('toggle').textContent='⏸ 暂停';$('phase').textContent='专注中…';timer=setInterval(()=>{left--;if(left<=0){clearInterval(timer);running=false;stats.n++;store.save(stats);$('count').textContent=stats.n;left=0;draw();$('toggle').textContent='▶ 开始专注';$('phase').textContent='完成！休息一下';toast('🎉 番茄完成，休息一下吧');return}draw()},1000)}
    function pause(){running=false;clearInterval(timer);$('toggle').textContent='▶ 继续';$('phase').textContent='已暂停'}
    function reset(){clearInterval(timer);running=false;left=total;$('toggle').textContent='▶ 开始专注';$('phase').textContent='专注时间';draw()}
    $('toggle').onclick=()=>running?pause():start();$('reset').onclick=reset;
    document.querySelectorAll('.preset').forEach(b=>b.onclick=()=>{document.querySelectorAll('.preset').forEach(x=>x.classList.remove('active'));b.classList.add('active');total=+b.dataset.m*60;reset()});
    $('count').textContent=stats.n;draw();
  `
  return wrapHTML({ title: spec.title, theme: spec.theme, dark, css, body, script, storeKey: 'prism_timer_' + hash(spec.title) })
}

function hash(s) { let h = 0; for (let i = 0; i < String(s).length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h).toString(36).slice(0, 6) }
