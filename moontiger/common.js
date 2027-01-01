// 두 샘플이 같이 쓰는 부분: 테마, 소리, 그림, 대화창, 캐릭터 그리기
const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const lsGet=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let FAST=false; // 자동 시험용
const wait=ms=>FAST?Promise.resolve():new Promise(r=>setTimeout(r,ms));
document.documentElement.classList.toggle('dark',lsGet('sg_dark',true));
let MUTE=lsGet('sg_mute',false),AC=null;
addEventListener('DOMContentLoaded',()=>{
  const t=$('#themeBtn'),m=$('#muteBtn'),sync=()=>{if(t)t.textContent=document.documentElement.classList.contains('dark')?'☀️':'🌙';if(m)m.textContent=MUTE?'🔇':'🔊'};sync();
  if(t)t.onclick=()=>{lsSet('sg_dark',document.documentElement.classList.toggle('dark'));sync();t.blur()};
  if(m)m.onclick=()=>{MUTE=!MUTE;lsSet('sg_mute',MUTE);sync();m.blur()};
});
function snd(f,d=.08,type='square',v=.04,slide=0,delay=0){
  if(MUTE||FAST)return;
  try{AC=AC||new AudioContext();if(AC.state==='suspended')AC.resume();const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}
}
// 잡음을 걸러 만든 타격음: 전자음보다 묵직하다
let NB=null;
function noise(d,f0,f1,v,type='bandpass',delay=0){if(MUTE||FAST)return;try{AC=AC||new AudioContext();if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const q=NB.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1}
  const t=AC.currentTime+delay,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;s.loop=true;f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(AC.destination);s.start(t);s.stop(t+d+.02)}catch(e){}}
const SFX={coin(){[2093,2637,3136].forEach((f,i)=>snd(f,.16,'triangle',.035,0,i*.045))},sel(){snd(560,.045,'triangle',.05)},ok(){snd(523,.09,'triangle',.06);snd(784,.14,'triangle',.05,0,.07)},no(){snd(150,.12,'triangle',.07)},
 hit(){noise(.13,1800,300,.22,'lowpass');snd(130,.16,'sine',.2,-80);noise(.06,4200,2500,.08)},crit(){noise(.26,3200,200,.32,'lowpass');snd(110,.32,'sine',.28,-70);[2100,2900,3700].forEach(f=>snd(f,.3,'sine',.025))},
 whoosh(){noise(.17,500,2400,.13)},shoot(){noise(.14,2600,700,.13);snd(210,.1,'triangle',.08,-90)},magic(){[523,659,880,1175].forEach((f,i)=>snd(f,.25,'sine',.04,120,i*.04));noise(.3,900,3500,.05)},
 boom(){noise(.6,900,60,.4,'lowpass');snd(75,.5,'sine',.3,-40)},heal(){[659,784,988,1319].forEach((f,i)=>snd(f,.35,'sine',.05,0,i*.07))},guard(){noise(.05,5000,3000,.12);[1250,1890].forEach(f=>snd(f,.22,'triangle',.04))},
 splash(){noise(.5,2400,350,.25);noise(.35,900,200,.18,'lowpass',.08)},kill(){noise(.4,1300,150,.14);snd(200,.3,'triangle',.06,-130)},ult(){noise(.45,300,3800,.16);[196,294,392].forEach(f=>snd(f,.5,'sawtooth',.03,f*.5))},
 win(){[392,523,659,784,1047].forEach((f,i)=>snd(f,.35,'triangle',.08,0,i*.12))},lose(){[392,330,262,196].forEach((f,i)=>snd(f,.4,'triangle',.07,0,i*.2))},horn(){[98,147,196].forEach(f=>snd(f,.75,'sawtooth',.03,4))}};
// 배경 음악: 단조 화음 네 개를 도는 짧은 반복곡
const BGM={on:lsGet('sg_bgm',true),id:0,n:0,next:0,m:0,mood(m){this.m=m},toggle(){this.on=!this.on;lsSet('sg_bgm',this.on);this.on?this.start():this.stop()},stop(){clearInterval(this.id);this.id=0},
 start(){if(!this.on||this.id||FAST)return;try{AC=AC||new AudioContext()}catch(e){return}this.next=AC.currentTime+.1;this.id=setInterval(()=>{if(document.hidden||AC.state!=='running'||MUTE){this.next=AC.currentTime+.1;return}
  const C=[[146.8,174.6,220],[116.5,146.8,174.6],[174.6,220,261.6],[130.8,164.8,196]],B=[73.4,58.3,87.3,65.4],M=[[0,293.7],[3,349.2],[6,440],[10,392],[12,349.2],[16,349.2],[20,293.7],[26,261.6],[32,440],[35,523.3],[38,440],[42,392],[48,392],[52,329.6],[56,293.7],[60,329.6]];
  while(this.next<AC.currentTime+.3){const s=this.n%64,b=s>>4,d=this.next-AC.currentTime,L=this.m?.17:.2;if(s%16===0){snd(B[b],L*15,'triangle',.07,0,d);C[b].forEach(f=>snd(f,L*16,'sine',.022,0,d))}if(s%2===0)snd(C[b][(s>>1)%3]*2,L*3,'triangle',.017,0,d);const e=M.find(q=>q[0]===s);if(e&&(this.n>>6)%2)snd(e[1],L*4.5,'sine',.04,0,d);if(this.m&&s%4===0){snd(62,.16,'sine',.13,-25,d);if(s%8===4)noise(.06,2400,1500,.03,'bandpass',d)}this.next+=L;this.n++}},90)}};
const IMG={};
function loadArt(names,cb){let n=names.length;names.forEach(k=>{const i=new Image();i.onload=()=>{IMG[k]=i;if(!--n)cb&&cb()};i.onerror=()=>{if(!--n)cb&&cb()};i.src='art/'+k+'.webp'})}

// ---- 대화창 / 선택창 ----
let MODAL=null;
addEventListener('keydown',e=>{if(!MODAL)return;e.stopImmediatePropagation();MODAL(e)},true);
const host=()=>$('.stage');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function talk(lines,cast,bg){
  if(FAST||!lines.length)return Promise.resolve();
  return new Promise(res=>{let i=0;const m=document.createElement('div');m.className='modal';if(bg)m.style.backgroundImage=`url(art/${bg}.webp)`;host().append(m);
    const end=()=>{m.remove();MODAL=null;res()};
    const show=()=>{const [who,t]=lines[i],c=cast[who];m.innerHTML=`<button class="btn" style="position:absolute;top:10px;right:10px">건너뛰기 <kbd>Esc</kbd></button><div class="say">${c?`<img src="art/${c.img}.webp" alt="">`:''}<div>${c?`<b>${c.n}</b>`:''}${esc(t)}</div><span class="nx">다음 ▶</span></div>`;
      m.querySelector('button').onclick=e=>{e.stopPropagation();end()}};
    const next=()=>{SFX.sel();++i<lines.length?show():end()};
    m.onclick=next;MODAL=e=>{if(e.repeat)return;if(e.code==='Escape')end();else if(['Enter','Space','KeyZ'].includes(e.code)){e.preventDefault();next()}};show()});
}
// opts: [{t:'제목',d:'설명',off:true}]
function choose(title,text,opts,bg){
  if(FAST)return Promise.resolve(typeof FAST==='function'?FAST(title,opts):0);
  return new Promise(res=>{const m=document.createElement('div');m.className='modal mid';if(bg)m.style.backgroundImage=`linear-gradient(rgba(12,9,12,.35),rgba(12,9,12,.6)),url(art/${bg}.webp)`;
    m.innerHTML=`<div class="box" role="dialog"><h2>${esc(title)}</h2><p>${esc(text)}</p>${opts.map((o,i)=>`<button class="btn" ${o.off?'disabled':''}><kbd>${i+1}</kbd> ${esc(o.t)}${o.d?`<small>${esc(o.d)}</small>`:''}</button>`).join('')}</div>`;
    host().append(m);const bs=[...m.querySelectorAll('button')];
    const fin=i=>{if(opts[i].off)return;m.remove();MODAL=null;SFX.ok();res(i)};
    bs.forEach((b,i)=>b.onclick=()=>fin(i));const en=bs.filter(b=>!b.disabled);en[0].focus({preventScroll:true});
    MODAL=e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.code];
      if(d){e.preventDefault();en[(en.indexOf(document.activeElement)+d+en.length)%en.length].focus()}
      else if(/^Digit[1-9]$/.test(e.code)&&opts[+e.code[5]-1])fin(+e.code[5]-1);
      else if((e.code==='Enter'||e.code==='Space')&&!en.includes(document.activeElement)){e.preventDefault();en[0].focus()}
      else if(e.repeat)e.preventDefault()}});
}
function fitCanvas(cv,W,H){const c=cv.getContext('2d'),f=()=>{const w=cv.clientWidth||W,d=Math.min(3,devicePixelRatio||1);cv.width=Math.round(w*d);cv.height=Math.round(w*d*H/W);c.setTransform(cv.width/W,0,0,cv.height/H,0,0)};cv.style.aspectRatio=W+'/'+H;f();addEventListener('resize',f);return c}
const evPos=(cv,e,W,H)=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function txt(c,s,x,y,size,col,al='center'){c.font=`800 ${size}px 'Malgun Gothic',sans-serif`;c.textAlign=al;c.lineWidth=size/4.5;c.strokeStyle='rgba(15,10,14,.85)';c.lineJoin='round';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)}

