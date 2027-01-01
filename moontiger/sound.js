// 달무리 소리: 구운 국악 배경 음악과 효과음, 음악·게임 소리를 따로 켜고 끈다 (common.js 다음에 읽는다)
const SET=Object.assign({mu:lsGet('sg_bgm',true)&&!lsGet('sg_mute',false),mv:70,so:!lsGet('sg_mute',false),sv:80},lsGet('moon_set',{}));
const LOOP={calm:55.44,inn:38.97598639455782,war:47.80798185941043,boss:43.391995464852606},SB={};
let GM=null,GS=null,duck=1,live=null;
function ac(){if(!AC)try{AC=new AudioContext()}catch(e){return null}
  if(!GM){GM=AC.createGain();GS=AC.createGain();GM.connect(AC.destination);GS.connect(AC.destination);vol(0)}return AC}
function vol(t=.08){if(!GM)return;const n=AC.currentTime;GM.gain.setTargetAtTime(SET.mu?(SET.mv/100)**1.6*.75*duck:0,n,t||.001);GS.gain.setTargetAtTime(SET.so?(SET.sv/100)**1.6*1.5:0,n,t||.001)}
function saveSet(){lsSet('moon_set',SET);MUTE=!SET.so;vol();SET.mu?BGM.start():BGM.stop()}
MUTE=!SET.so;
const load=k=>SB[k]=SB[k]||fetch('snd/'+k+'.mp3').then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()}).then(b=>AC.decodeAudioData(b)).catch(()=>{delete SB[k];return null});
Object.assign(BGM,{on:SET.mu,want:'calm',mood(){},
  play(k){this.want=k;this.start()},
  stop(s=.25){if(live){const q=live;live=null;q.g.gain.setTargetAtTime(0,AC.currentTime,s/3);q.s.stop(AC.currentTime+s*2)}},
  async start(){if(!SET.mu||FAST||!AC||!ac()||AC.state!=='running'||live?.k===this.want)return;const k=this.want,b=await load(k);
    if(!b||!SET.mu||k!==this.want||live?.k===k)return;this.stop(1.2);
    const s=AC.createBufferSource(),g=AC.createGain(),t=AC.currentTime;s.buffer=b;s.loop=true;s.loopStart=.2;s.loopEnd=.2+LOOP[k];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.9);s.connect(g).connect(GM);s.start(t,.2);live={k,s,g};
    for(const q in SB)if(q!==k&&q!=='calm'&&LOOP[q])delete SB[q]}}); // 휴대폰 메모리를 아끼려고 안 쓰는 곡은 비운다
// 이겼을 때·졌을 때 가락: 나오는 동안 배경 음악을 낮춘다
async function jingle(k){if(!SET.so||FAST||!ac())return;const b=await load(k);if(!b)return;const s=AC.createBufferSource();s.buffer=b;s.connect(GS);s.start();duck=.18;vol(.1);clearTimeout(jingle.t);jingle.t=setTimeout(()=>{duck=1;vol(.6)},b.duration*850)}
// 효과음도 전용 음량을 거치게 다시 잇는다
function snd(f,d=.08,type='square',v=.04,slide=0,delay=0){if(MUTE||FAST||document.hidden||!ac())return;try{const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(GS);o.start(t);o.stop(t+d+.02)}catch(e){}}
function noise(d,f0,f1,v,type='bandpass',delay=0){if(MUTE||FAST||document.hidden||!ac())return;try{if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const q=NB.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1}
  const t=AC.currentTime+delay,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;s.loop=true;f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(GS);s.start(t);s.stop(t+d+.02)}catch(e){}}
SFX.win=()=>{jingle('win');BGM.play('calm')};SFX.lose=()=>{jingle('lose');BGM.play('calm')};
// 브라우저는 처음 누른 뒤에야 소리를 허락한다. 화면을 벗어나면 모두 멈춘다.
const wake=()=>{if(!document.hidden&&ac()&&AC.state!=='running')AC.resume().then(()=>BGM.start(),()=>{});else if(!live)BGM.start()};
for(const e of['pointerup','touchend','keydown'])addEventListener(e,wake,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!AC)return;document.hidden?AC.suspend():AC.resume().then(()=>BGM.start(),()=>{})});
