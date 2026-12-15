/* 한판 오락실 공용 연출 엔진: 소리·배경음악·일시정지·스프라이트·파티클 (window.JU) */
(()=>{
const TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ================= 소리 ================= */
let AC=null,MASTER=null,MUS=null,NB=null,muted=false;
try{muted=localStorage.getItem('arcadeMute')==='1'}catch(e){}
function init(){
  if(AC){try{if(!JU.paused)AC.resume()}catch(e){}return AC}
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    const comp=AC.createDynamicsCompressor();comp.connect(AC.destination);
    MASTER=AC.createGain();MASTER.gain.value=muted?0:.9;MASTER.connect(comp);
    MUS=AC.createGain();MUS.gain.value=.5;MUS.connect(MASTER);
    const n=AC.sampleRate*2|0;NB=AC.createBuffer(1,n,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    AC.resume&&AC.resume();
  }catch(e){AC=null}
  return AC;
}
function tone(f,d,type='square',v=.04,f2=0,delay=0){if(!AC||muted)return;try{const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(MASTER);o.start(t);o.stop(t+d+.03)}catch(e){}}
function hiss(t,d,v,ft,fq,dest){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;f.type=ft;f.frequency.value=fq;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f).connect(g).connect(dest);s.start(t,Math.random()*.6);s.stop(t+d+.03)}
function noise(d,v=.2,ft='lowpass',fq=1200,delay=0){if(!AC||muted)return;try{hiss(AC.currentTime+delay,d,v,ft,fq,MASTER)}catch(e){}}
const last={};
const thr=(k,ms)=>{const n=performance.now();if(n-(last[k]||-1e9)<ms)return true;last[k]=n;return false};
const beep=(f,d,t='square',v=.035)=>tone(f,d,t,v);
const boom=(v=.2)=>{noise(.5,v*1.3,'lowpass',900);tone(120,.4,'sine',v*.7,36)};
const bigboom=(v=.36)=>{noise(1.2,v,'lowpass',520);tone(88,.9,'sine',v*.6,25)};
const chime=(fs,gap=.08,type='triangle',v=.05)=>fs.forEach((f,i)=>tone(f,.18,type,v,0,i*gap));

/* ---------- 배경음악 시퀀서 (16스텝/마디) ----------
   song={bpm,key,root:[마디별 베이스 음],chords:[[음..]..],k,s,h:'x...'패턴,bass:'0..7'(16진 반음),arp:'0.1.2.1'(코드음 번호),lead:['16칸 문자열'..],...} */
const MZ={song:null,next:0,step:0,iv:0,rate:1};
const mf=n=>440*2**((n-69)/12);
function voice(t,f,d,type,v,lp,det){const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.setValueAtTime(v*.8,t+d*.5);g.gain.exponentialRampToValueAtTime(.0008,t+d);let out=g;if(lp){const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=lp;g.connect(fl);out=fl}out.connect(MUS);for(const c of det?[-det,det]:[0]){const o=AC.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=c;o.connect(g);o.start(t);o.stop(t+d+.03)}}
const ch=(p,i)=>p&&p[i%p.length]!=='.'?p[i%p.length]:null;
function stepPlay(g,s,t,sp){
  const bar=Math.floor(s/16),b=s%16,cb=bar%g.chords.length,C=g.chords[cb];
  if(ch(g.k,b)){const o=AC.createOscillator(),q=AC.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);q.gain.setValueAtTime(g.kv||.4,t);q.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(q).connect(MUS);o.start(t);o.stop(t+.2)}
  if(ch(g.s,b)){hiss(t,.14,g.sv||.17,'bandpass',1900,MUS);voice(t,190,.08,'triangle',.07)}
  if(ch(g.h,b))hiss(t,b%4===2?.06:.03,g.hv||.05,'highpass',7500,MUS);
  const ba=ch(g.bass,b);if(ba)voice(t,mf(g.root[cb]+parseInt(ba,16)),sp*1.7,g.bt||'sawtooth',g.bv||.13,g.blp||520);
  const ar=ch(g.arp,b);if(ar!=null&&g.arp)voice(t,mf(C[+ar%C.length]+(g.ao??12)+(+ar>=C.length?12:0)),sp*1.3,g.at||'square',g.av||.018,g.alp||3200);
  if(g.pad!==0&&b===0)for(const n of C)voice(t,mf(n),sp*15.5,g.pt||'triangle',g.pad||.028,1400,6);
  if(g.lead){const L=g.lead[bar%g.lead.length],c=L&&L[b];if(c&&c!=='.'&&c!=='-'){let len=1;while(L[b+len]==='-')len++;voice(t,mf(g.key+parseInt(c,36)),sp*(len+.6),g.lt||'square',g.lv||.032,g.llp||2600,5)}}
}
function sched(){
  if(!AC||!MZ.song||JU.paused||AC.state==='suspended')return;
  const g=MZ.song;if(MZ.next<AC.currentTime)MZ.next=AC.currentTime+.03;
  while(MZ.next<AC.currentTime+.16){const sp=60/(g.bpm*MZ.rate)/4,sw=g.swing&&MZ.step%2?sp*g.swing:0;if(!muted)try{stepPlay(g,MZ.step,MZ.next+sw,sp)}catch(e){}MZ.next+=sp;MZ.step++}
}
function music(song,rate=1){if(!AC)return;MZ.rate=rate;if(MZ.song===song)return;MZ.song=song;MZ.step=0;MZ.next=AC.currentTime+.06;MUS.gain.value=song?(song.vol||.5):.5;clearInterval(MZ.iv);if(song)MZ.iv=setInterval(sched,30)}
const musicStop=()=>{MZ.song=null;clearInterval(MZ.iv)};
function setMute(m){muted=m;try{localStorage.setItem('arcadeMute',m?'1':'0')}catch(e){}if(MASTER)MASTER.gain.value=m?0:.9;if(ui.mu){ui.mu.textContent=m?'🔇':'🔊';ui.mu.setAttribute('aria-label',m?'소리 켜기':'소리 끄기')}if(ui.o&&ui.o.onMute)ui.o.onMute(m)}

/* ================= 일시정지 · 음소거 버튼 ================= */
const ui={};
const CSS=`.ju-tools{position:absolute;top:8px;right:8px;display:flex;gap:6px;z-index:3}
.ju-tools button{width:36px;height:36px;padding:0;border-radius:11px;border:1px solid #ffffff3a;background:#0006;color:#fff;font-size:16px;line-height:1;cursor:pointer;transition:all .22s cubic-bezier(.4,0,.2,1)}
.stage:has(#ov:not([hidden])) .ju-tools button:first-child{display:none}
.ju-tools button:hover{transform:scale(1.08);background:#0009}.ju-tools button:focus-visible{outline:3px solid #fff;outline-offset:2px}
.ju-pause{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:#0009;backdrop-filter:blur(5px);padding:14px}
.ju-pause[hidden]{display:none}.ju-pause .card{animation:juIn .25s both}
.ju-cnt{font:400 120px/1 "Black Han Sans",sans-serif;color:#fff;text-shadow:0 6px 0 #0006,0 0 40px #fff8}
@keyframes juIn{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
@keyframes juBump{40%{transform:scale(1.22)}}.ju-bump{animation:juBump .22s}
#ov:not([hidden]) .card{animation:juIn .3s both}
@media(max-width:420px){.ju-tools{gap:4px}.ju-tools button{width:32px;height:32px;font-size:14px}}
@media (prefers-reduced-motion:reduce){.ju-pause .card,#ov .card,.ju-bump{animation:none!important}}`;
function setup(o){
  ui.o=o;const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const stage=document.querySelector('.stage'),box=document.createElement('div');box.className='ju-tools';
  const mkb=(t,l,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',l);b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',()=>{b.blur();fn()});box.appendChild(b);return b};
  ui.pz=mkb('⏸','일시정지',()=>pause());ui.mu=mkb(muted?'🔇':'🔊',muted?'소리 켜기':'소리 끄기',()=>{init();setMute(!muted)});
  stage.appendChild(box);
  const pv=document.createElement('div');pv.className='ju-pause';pv.hidden=true;stage.appendChild(pv);ui.pv=pv;
  /* 일시정지 중에는 게임이 키를 받지 못하게 가장 먼저 가로챈다 */
  addEventListener('keydown',e=>{
    const typing=e.target&&e.target.tagName==='INPUT';
    if(JU.paused){e.stopImmediatePropagation();if(e.repeat)return;if(['KeyP','Escape','Enter','Space'].includes(e.code)){if(document.activeElement&&document.activeElement.tagName==='A'&&e.code==='Enter')return;e.preventDefault();resume()}else if(e.code==='KeyM')setMute(!muted);else if(e.code!=='Tab')e.preventDefault();return}
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Escape'&&o.run()||e.code==='KeyP'&&!typing&&o.run()){e.preventDefault();e.stopImmediatePropagation();pause()}
    else if(e.code==='KeyM'&&!typing)setMute(!muted);
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&o.run())pause()});
}
function pause(){
  const o=ui.o;if(JU.paused||!o||!o.run())return;
  JU.paused=true;ui.cd=0;if(!o.keepKeys)dispatchEvent(new Event('blur'));
  try{AC&&AC.suspend()}catch(e){}o.onPause&&o.onPause();
  ui.pv.innerHTML=`<div class="card"><h2>일시정지</h2><p>숨 한번 고르고 가요.</p><div class="btns"><button class="go" type="button" id="juGo">계속하기</button>${o.quit?`<button class="home" type="button" id="juQuit" style="background:none;cursor:pointer">${o.quit.t}</button>`:''}<a class="home" href="index.html">처음으로</a></div><p class="note">${o.keys||'P 또는 Esc로 계속 · M 소리'}</p></div>`;
  ui.pv.hidden=false;const g=document.querySelector('#juGo');g.addEventListener('click',resume);g.focus({preventScroll:true});
  if(o.quit)document.querySelector('#juQuit').addEventListener('click',()=>{unpause();o.quit.fn()});
}
function unpause(){JU.paused=false;ui.pv.hidden=true;try{AC&&AC.resume()}catch(e){}ui.o.onResume&&ui.o.onResume()}
function resume(){
  if(!JU.paused||ui.cd)return;ui.cd=3;
  const tick=()=>{if(!JU.paused)return;if(ui.cd<=0||document.hidden){if(document.hidden){JU.paused=false;pause();return}unpause();return}ui.pv.innerHTML=`<div class="ju-cnt">${ui.cd}</div>`;ui.cd--;setTimeout(tick,420)};
  tick();
}
const bump=el=>{if(!el||RM)return;el.classList.remove('ju-bump');void el.offsetWidth;el.classList.add('ju-bump')};

/* ================= 스프라이트 ================= */
function mk(w,h,f,sc=2){const c=document.createElement('canvas');c.width=Math.ceil(w*sc);c.height=Math.ceil(h*sc);const g=c.getContext('2d');g.scale(sc,sc);g.translate(w/2,h/2);g.lineJoin='round';f(g,w,h);return{c,w,h}}
function white(s,col='#ffffff'){const c=document.createElement('canvas');c.width=s.c.width;c.height=s.c.height;const g=c.getContext('2d');g.drawImage(s.c,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return{c,w:s.w,h:s.h}}
const put=(g,s,x,y,sc=1)=>g.drawImage(s.c,x-s.w*sc/2,y-s.h*sc/2,s.w*sc,s.h*sc);
const stops=(r,st)=>{st.forEach((c,i)=>r.addColorStop(i/(st.length-1),c));return r};
const lg=(g,x0,y0,x1,y1,st)=>stops(g.createLinearGradient(x0,y0,x1,y1),st);
const rg=(g,x,y,r0,r1,st,fx,fy)=>stops(g.createRadialGradient(fx??x,fy??y,r0,x,y,r1),st);
const poly=(g,p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath()};
const star=(g,n,ro,ri,x=0,y=0,rot=0)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2+rot,r=i%2?ri:ro;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath()};
const rr=(g,x,y,w,h,r)=>{g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)};
const GL={};
const glow=c=>GL[c]||(GL[c]=mk(64,64,g=>{g.fillStyle=rg(g,0,0,0,32,[c+'ff',c+'99',c+'30',c+'00']);g.fillRect(-32,-32,64,64)},1).c);
/* 빛 번짐: 어두운 배경에서 가산 합성 */
const light=(g,c,x,y,r,a=1)=>{const o=g.globalCompositeOperation,al=g.globalAlpha;g.globalCompositeOperation='lighter';g.globalAlpha=al*a;g.drawImage(glow(c),x-r,y-r,r*2,r*2);g.globalCompositeOperation=o;g.globalAlpha=al};
const label=(g,t,x,y,s,col='#fff',out='#000',w=4)=>{g.font=`${s}px "Black Han Sans",sans-serif`;g.lineWidth=w;g.lineJoin='round';g.strokeStyle=out;g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)};

/* ================= 파티클 ================= */
function fx(opt={}){
  const L=[],T=[],add=opt.add!==false,MAX=opt.max||700,grav=opt.g||0;
  const P=o=>{if(L.length<MAX){o.max=o.life;L.push(o)}};
  const F={list:L,texts:T,add:P,
    clear(){L.length=0;T.length=0},
    spark(x,y,col,n=8,sp=180,life=.45){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=sp*rnd(.3,1);P({k:'s',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:life*rnd(.5,1.2),col:i%4?col:'#ffffff'})}},
    dot(x,y,vx,vy,r,life,col,gr=0){P({k:'p',x,y,vx,vy,r,life,col,gr})},
    glow(x,y,col,r=40,life=.3){P({k:'g',x,y,r,life,col})},
    ring(x,y,col,r=8,gr=260,life=.4,w=4){P({k:'o',x,y,r,gr,life,col,w})},
    smoke(x,y,n=3,r=8,col='#565c80',a=.35,life=.8){for(let i=0;i<n;i++)P({k:'m',x:x+rnd(-r,r)*.7,y:y+rnd(-r,r)*.7,vx:rnd(-24,24),vy:rnd(-34,8),r:r*rnd(.6,1.2),life:life*rnd(.6,1.2),col,a})},
    shard(x,y,col,n=6,sp=200,g=600,sz=4){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=sp*rnd(.3,1);P({k:'d',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-sp*.25,rot:Math.random()*TAU,vr:rnd(-12,12),sz:sz*rnd(.6,1.4),life:rnd(.45,.95),col:Array.isArray(col)?col[i%col.length]:col,gv:g})}},
    confetti(x,y,n=24,sp=260){F.shard(x,y,['#ff5f6d','#ffc93c','#3ddc84','#5ad1ff','#c69bff','#ffffff'],n,sp,420,5)},
    explode(x,y,s=1,col='#ff9f5a'){F.glow(x,y,'#fff3c4',26*s,.2+.04*s);F.glow(x,y,col,46*s,.32+.06*s);F.ring(x,y,col,5*s,230*s,.32+.05*s,2+s);F.spark(x,y,col,6+6*s|0,230*Math.sqrt(s),.5);if(s>=1.3)F.smoke(x,y,s*3|0,9*Math.pow(s,.6));F.shard(x,y,col,3*s|0,180*Math.sqrt(s),0,3*Math.min(2,Math.sqrt(s)))},
    text(t,x,y,col='#fff',s=16,life=.9){T.push({t,x,y,col,s,life,max:life})},
    shift(dx,dy=0){for(const q of L){q.x+=dx;q.y+=dy}for(const q of T){q.x+=dx;q.y+=dy}},
    update(dt){
      const dm=Math.exp(-dt*3);
      for(const q of L){q.life-=dt;
        if(q.k==='s'){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=dm;q.vy=q.vy*dm+grav*dt}
        else if(q.k==='d'){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=q.gv*dt;q.vx*=1-dt;q.rot+=q.vr*dt;if(!q.gv){q.vx*=dm;q.vy*=dm}}
        else if(q.k==='p'){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=q.gr*dt}
        else if(q.k==='m'){q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=14*dt}
        else if(q.k==='o'){q.r+=q.gr*dt;q.gr*=Math.exp(-dt*4)}}
      let j=0;for(const q of L)if(q.life>0)L[j++]=q;L.length=j;
      for(const q of T){q.y-=(q.life>q.max*.75?110:26)*dt;q.life-=dt}j=0;for(const q of T)if(q.life>0)T[j++]=q;T.length=j;
    },
    draw(g){
      for(const q of L){const a=Math.max(0,q.life/q.max);
        if(q.k==='m'){g.globalAlpha=a*q.a;g.fillStyle=q.col;g.beginPath();g.arc(q.x,q.y,q.r,0,TAU);g.fill()}
        else if(q.k==='d'){g.globalAlpha=Math.min(1,a*2);const c=Math.cos(q.rot),s=Math.sin(q.rot),z=q.sz;g.fillStyle=q.col;g.beginPath();g.moveTo(q.x+c*z,q.y+s*z);g.lineTo(q.x-s*z*.6,q.y+c*z*.6);g.lineTo(q.x-c*z,q.y-s*z);g.lineTo(q.x+s*z*.6,q.y-c*z*.6);g.fill()}}
      if(add)g.globalCompositeOperation='lighter';
      for(const q of L){const a=Math.max(0,q.life/q.max);
        if(q.k==='g'){g.globalAlpha=a*(add?1:.8);const r=q.r*(1.15-a*.15);g.drawImage(glow(q.col),q.x-r,q.y-r,r*2,r*2)}
        else if(q.k==='s'){g.globalAlpha=a;g.strokeStyle=q.col;g.lineWidth=2;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx*.045,q.y-q.vy*.045);g.stroke()}
        else if(q.k==='p'){g.globalAlpha=a;g.fillStyle=q.col;g.beginPath();g.arc(q.x,q.y,q.r,0,TAU);g.fill()}
        else if(q.k==='o'){g.globalAlpha=a;g.strokeStyle=q.col;g.lineWidth=Math.max(.5,q.w*a);g.beginPath();g.arc(q.x,q.y,q.r,0,TAU);g.stroke()}}
      g.globalCompositeOperation='source-over';g.globalAlpha=1;
    },
    drawText(g,out='#000'){g.textAlign='center';g.textBaseline='middle';for(const q of T){const k=1-q.life/q.max,s=q.s*(k<.12?.6+k/.12*.6:k<.22?1.2-(k-.12)*2:1);g.globalAlpha=Math.min(1,q.life/q.max*2.5);label(g,q.t,q.x,q.y,Math.round(s),q.col,out,Math.max(3,q.s*.2))}g.globalAlpha=1}
  };
  return F;
}
const JU=window.JU={paused:false,RM,TAU,rnd,clamp,init,tone,noise,thr,beep,boom,bigboom,chime,music,musicStop,setMute,setup,pause,bump,
  mk,white,put,lg,rg,poly,star,rr,glow,light,label,fx,
  get ac(){return AC},get master(){return MASTER},get muted(){return muted},
  shake:v=>RM?0:v,jit:v=>RM||!v?0:(Math.random()-.5)*v,
  buzz(ms){try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}};
})();
