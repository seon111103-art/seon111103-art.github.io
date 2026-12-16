/* 한판 오락실 공통: 닉네임 · 배지 · 온라인 랭킹
   - 게임 끝날 때: ARC.record(게임id, 결과) → 카드에 ARC.cardHTML(게임id, 점수) → ARC.mount(카드)
   - 허브: ARC.badgeGridHTML(), ARC.openRank(게임id) */
(()=>{
/* Firebase Realtime Database 주소. 비어 있으면 온라인 랭킹은 '준비 중'으로 표시돼요.
   예: 'https://hanpan-arcade-default-rtdb.asia-southeast1.firebasedatabase.app' */
const FB_URL='';

const GAMES={
  'pizza-rush':{t:'피자 러시',unit:'점'},
  'zombie-rush':{t:'좀비 러시',unit:'웨이브',pre:true},
  'star-shooter':{t:'별빛 요격대',unit:'점'},
  'cat-runner':{t:'냥냥 러너',unit:'점'},
  'gem-chain':{t:'보석 연쇄',unit:'점'},
  'ant-trader':{t:'개미 트레이더',unit:'원'},
  'beat-tap':{t:'박자 탭탭',unit:'점'},
  'typing-defense':{t:'타자 방어대',unit:'점'},
  'brick-break':{t:'통통 벽돌깨기',unit:'점'},
  'spot-diff':{t:'틀린그림찾기',unit:'점'}
};
const fmt=(id,v)=>{const g=GAMES[id]||{unit:'점'};v=Number(v)||0;return g.pre?`${g.unit} ${v.toLocaleString()}`:`${v.toLocaleString()}${g.unit}`};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- 저장소 ---------- */
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

/* ---------- 닉네임: 정해진 단어 조합만 (자유 입력 없음) ---------- */
const NICK_A=['용감한','졸린','신나는','똑똑한','반짝이는','씩씩한','귀여운','날쌘','행복한','수줍은','배고픈','엉뚱한','느긋한','상냥한','빛나는','깜찍한'];
const NICK_B=['판다','구름','토끼','고래','펭귄','다람쥐','별님','강아지','고양이','햄스터','여우','부엉이','수달','돌고래','병아리','로켓'];
const isSafe=n=>{const m=/^(\S+) (\S+)$/.exec(String(n||''));return !!m&&NICK_A.includes(m[1])&&NICK_B.includes(m[2])};
const randomNick=()=>NICK_A[Math.random()*NICK_A.length|0]+' '+NICK_B[Math.random()*NICK_B.length|0];
function myNick(){let n=ls.get('arcadeNick','');if(!isSafe(n)){n=randomNick();ls.set('arcadeNick',n)}return n}
const shown=n=>isSafe(n)?n:'오락실 친구';

/* ---------- 배지 ---------- */
const BADGES=[
  {id:'first',ico:'🎮',name:'첫 판',desc:'아무 게임이나 한 판 끝내기',test:(r,s)=>s.total>=1},
  {id:'p10',ico:'🕹️',name:'단골손님',desc:'모두 합쳐 10판 하기',test:(r,s)=>s.total>=10},
  {id:'p50',ico:'🏆',name:'오락실 주인',desc:'모두 합쳐 50판 하기',test:(r,s)=>s.total>=50},
  {id:'explorer',ico:'🧭',name:'오락실 탐험가',desc:'모든 게임을 한 판씩',test:(r,s)=>Object.keys(GAMES).every(k=>s.plays[k])},
  {id:'day3',ico:'📅',name:'3일 연속',desc:'3일 연속으로 놀러 오기',test:(r,s)=>s.streak>=3},
  {id:'day7',ico:'🗓️',name:'개근상',desc:'7일 연속으로 놀러 오기',test:(r,s)=>s.streak>=7},
  {id:'pizza10',ico:'🍕',name:'배달의 달인',desc:'피자 러시 한 판에 10건 배달',test:r=>r.game==='pizza-rush'&&r.del>=10},
  {id:'zombie10',ico:'🧟',name:'생존 전문가',desc:'좀비 러시 웨이브 10 도달',test:r=>r.game==='zombie-rush'&&r.wave>=10},
  {id:'boss',ico:'🚀',name:'보스 사냥꾼',desc:'별빛 요격대 보스 격추',test:r=>r.game==='star-shooter'&&r.lvl>=2},
  {id:'graze',ico:'✨',name:'아슬아슬',desc:'별빛 요격대 한 판에 탄 100번 스치기',test:r=>r.game==='star-shooter'&&r.graze>=100},
  {id:'run1k',ico:'🐈',name:'마라톤 고양이',desc:'냥냥 러너 1,000m 달리기',test:r=>r.game==='cat-runner'&&r.m>=1000},
  {id:'fish100',ico:'🐟',name:'생선 부자',desc:'냥냥 러너 한 판에 생선 100마리',test:r=>r.game==='cat-runner'&&r.fish>=100},
  {id:'chain5',ico:'💎',name:'연쇄 마법사',desc:'보석 연쇄에서 5연쇄',test:r=>r.game==='gem-chain'&&r.combo>=5},
  {id:'gem5k',ico:'👑',name:'보석 왕',desc:'보석 연쇄 5,000점',test:r=>r.game==='gem-chain'&&r.score>=5000},
  {id:'profit20',ico:'📈',name:'고수 개미',desc:'개미 트레이더 수익률 +20%',test:r=>r.game==='ant-trader'&&r.score>=1200000},
  {id:'oracle',ico:'🔮',name:'예언자',desc:'개미 트레이더 예측 미션 5번 적중',test:r=>r.game==='ant-trader'&&r.hits>=5},
  {id:'rankS',ico:'🎵',name:'절대 음감',desc:'박자 탭탭 S 랭크',test:r=>r.game==='beat-tap'&&r.rank==='S'},
  {id:'fullcombo',ico:'🎧',name:'풀 콤보',desc:'박자 탭탭 한 곡을 실수 없이',test:r=>r.game==='beat-tap'&&r.fc},
  {id:'type50',ico:'⌨️',name:'타자 방어왕',desc:'타자 방어대 한 판에 단어 50개',test:r=>r.game==='typing-defense'&&r.words>=50},
  {id:'cpm200',ico:'⚡',name:'번개 손가락',desc:'타자 방어대 분당 200타 (단어 20개 이상)',test:r=>r.game==='typing-defense'&&r.cpm>=200&&r.words>=20},
  {id:'brick5',ico:'🧱',name:'벽돌 파괴자',desc:'통통 벽돌깨기 스테이지 5 도달',test:r=>r.game==='brick-break'&&r.stage>=5},
  {id:'brick15',ico:'💥',name:'연쇄 폭발',desc:'통통 벽돌깨기 15콤보',test:r=>r.game==='brick-break'&&r.maxc>=15},
  {id:'spot5',ico:'🔍',name:'매의 눈',desc:'틀린그림찾기 스테이지 5 도달',test:r=>r.game==='spot-diff'&&r.stage>=5},
  {id:'spotperfect',ico:'🕵️',name:'완벽한 탐정',desc:'틀린그림찾기 한 판에 실수 없이 3번 통과',test:r=>r.game==='spot-diff'&&r.perfect>=3}
];
let fresh=[];
function record(game,r){
  r={...r,game};
  const s=ls.get('arcadeStats',{total:0,plays:{},last:'',streak:0});
  s.total++;s.plays[game]=(s.plays[game]||0)+1;
  const now=new Date(),today=ymd(now),y=new Date(now);y.setDate(y.getDate()-1);
  if(s.last!==today){s.streak=s.last===ymd(y)?s.streak+1:1;s.last=today}
  ls.set('arcadeStats',s);
  const got=ls.get('arcadeBadges',{});
  fresh=BADGES.filter(b=>!got[b.id]&&b.test(r,s));
  for(const b of fresh)got[b.id]=today;
  ls.set('arcadeBadges',got);
  fresh.forEach((b,i)=>setTimeout(()=>pop(b),900+i*2600));
  return fresh;
}

/* ---------- 스타일 & 공통 UI ---------- */
const css=`
.arc-pop{position:fixed;left:50%;top:16px;z-index:9999;transform:translate(-50%,-140%);display:flex;align-items:center;gap:12px;background:#2a1a22;color:#fff;padding:10px 18px 10px 12px;border-radius:16px;box-shadow:0 10px 30px #0006;border:2px solid #ffc93c;font:15px/1.3 "Noto Sans KR",sans-serif;transition:transform .35s cubic-bezier(.4,0,.2,1);max-width:calc(100% - 24px)}
.arc-pop.show{transform:translate(-50%,0)}.arc-pop i{font-style:normal;font-size:30px}.arc-pop small{display:block;color:#ffc93c;font-weight:700;font-size:12px}
.arc-rank{margin:12px 0 2px;padding:12px;border-radius:14px;background:#8881;border:2px dashed #8885;font-size:14px}
.arc-rank .arc-row{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap}
.arc-nick{font-weight:700;padding:6px 10px;border-radius:10px;background:#8882}
.arc-btn{font:700 14px "Noto Sans KR",sans-serif;min-height:38px;padding:0 14px;border-radius:10px;border:2px solid currentColor;background:transparent;color:inherit;cursor:pointer;transition:all .22s cubic-bezier(.4,0,.2,1)}
.arc-btn:hover{transform:translateY(-1px)}.arc-btn:disabled{opacity:.5;cursor:default;transform:none}
.arc-btn.pri{background:#ff4f6d;border-color:#ff4f6d;color:#fff;box-shadow:0 4px 10px #ff4f6d55}
.arc-re{width:38px;padding:0;font-size:17px}.arc-re:hover{transform:scale(1.08)}
.arc-new{margin-top:8px;font-weight:700}
.arc-msg{margin-top:6px;font-size:13px;opacity:.8}
.arc-ov{position:fixed;inset:0;z-index:9998;background:#0009;display:grid;place-items:center;padding:14px;opacity:0;pointer-events:none;transition:opacity .2s}
.arc-ov.open{opacity:1;pointer-events:auto}
.arc-md{--c:#fff;--t:#2a1a22;--m:#7a6670;--b:#f1e2d8;background:var(--c);color:var(--t);width:100%;max-width:420px;max-height:min(640px,calc(100svh - 28px));display:flex;flex-direction:column;border-radius:20px;box-shadow:0 20px 50px #0007;font:15px/1.5 "Noto Sans KR",sans-serif;overflow:hidden}
@media (prefers-color-scheme:dark){.arc-md{--c:#221c27;--t:#f3e9ee;--m:#a898a2;--b:#342a39}}
html.dark .arc-md{--c:#221c27;--t:#f3e9ee;--m:#a898a2;--b:#342a39}
.arc-md h3{margin:0;padding:18px 18px 8px;font:400 24px "Black Han Sans",sans-serif;text-align:center}
.arc-tabs{display:flex;gap:6px;overflow-x:auto;padding:4px 14px 10px;scrollbar-width:none}
.arc-tab{flex:none;font:700 13px "Noto Sans KR",sans-serif;padding:6px 12px;border-radius:999px;border:2px solid var(--b);background:transparent;color:var(--t);cursor:pointer;transition:all .22s}
.arc-tab:hover{border-color:#ff4f6d;color:#ff4f6d}.arc-tab.on{background:#ff4f6d;border-color:#ff4f6d;color:#fff}
.arc-list{overflow:auto;padding:0 14px;flex:1;min-height:160px}
.arc-it{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;border:2px solid var(--b);margin-bottom:6px;transition:background .2s}
.arc-it:hover{background:#ff4f6d14}.arc-it.me{border-color:#ff4f6d;background:#ff4f6d14}
.arc-it.r1{border-color:#fbbf24}.arc-it.r2{border-color:#cbd5e1}.arc-it.r3{border-color:#e7a76b}
.arc-no{width:28px;text-align:center;font-weight:700;color:var(--m);flex:none}
.arc-nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.arc-sc{font-weight:700;color:#ff4f6d;font-variant-numeric:tabular-nums}
.arc-dt{font-size:11px;color:var(--m);flex:none}
.arc-empty{text-align:center;color:var(--m);padding:40px 0}
.arc-foot{padding:12px 14px 16px;display:flex;justify-content:center}
.arc-foot .arc-btn{border-color:var(--b)}
.arc-tab:focus-visible,.arc-btn:focus-visible{outline:3px solid #ff4f6d;outline-offset:2px}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

let popEl=null;
function pop(b){
  if(!popEl){popEl=document.createElement('div');popEl.className='arc-pop';popEl.setAttribute('role','status');document.body.appendChild(popEl)}
  popEl.innerHTML=`<i>${b.ico}</i><span><small>새 배지 획득!</small>${esc(b.name)}</span>`;
  popEl.classList.add('show');clearTimeout(pop.t);pop.t=setTimeout(()=>popEl.classList.remove('show'),2300);
}

/* ---------- 게임오버 카드용 ---------- */
function cardHTML(game,score){
  let h='';
  if(fresh.length)h+=`<p class="arc-new">새 배지: ${fresh.map(b=>`${b.ico} ${esc(b.name)}`).join(' · ')}</p>`;
  if(!(score>0))return h;
  if(!FB_URL)return h+`<div class="arc-rank"><div class="arc-msg">🏆 온라인 랭킹은 곧 열려요</div></div>`;
  return h+`<div class="arc-rank" data-g="${esc(game)}" data-s="${Number(score)}">
    <div class="arc-row"><span class="arc-nick">${esc(myNick())}</span><button type="button" class="arc-btn arc-re" aria-label="닉네임 다시 뽑기">🎲</button><button type="button" class="arc-btn pri arc-sub">랭킹 등록</button><button type="button" class="arc-btn arc-view">랭킹 보기</button></div>
    <div class="arc-msg">닉네임은 🎲로 바꿀 수 있어요</div></div>`;
}
function mount(root){
  const box=root&&root.querySelector('.arc-rank[data-g]');if(!box)return;
  const g=box.dataset.g,sc=+box.dataset.s,nick=box.querySelector('.arc-nick'),msg=box.querySelector('.arc-msg'),sub=box.querySelector('.arc-sub'),re=box.querySelector('.arc-re');
  re.addEventListener('click',()=>{const n=randomNick();ls.set('arcadeNick',n);nick.textContent=n});
  box.querySelector('.arc-view').addEventListener('click',()=>openRank(g));
  sub.addEventListener('click',async()=>{
    sub.disabled=true;re.disabled=true;sub.textContent='등록 중...';
    try{
      const res=await fetch(`${FB_URL}/scores/${g}.json`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:myNick(),score:sc,date:ymd(new Date())})});
      if(!res.ok)throw 0;
      sub.textContent='등록 완료!';msg.textContent='랭킹 보기에서 내 순위를 확인해요';
    }catch(e){sub.disabled=false;re.disabled=false;sub.textContent='다시 시도';msg.textContent='등록에 실패했어요. 인터넷 연결을 확인해 주세요'}
  });
}

/* ---------- 랭킹 창 ---------- */
let ov=null,cur=null,lastFocus=null;
function openRank(game){
  lastFocus=document.activeElement;
  if(!ov){
    ov=document.createElement('div');ov.className='arc-ov';
    ov.innerHTML=`<div class="arc-md" role="dialog" aria-modal="true" aria-label="랭킹"><h3>🏆 랭킹</h3><div class="arc-tabs" role="tablist">${Object.entries(GAMES).map(([k,v])=>`<button type="button" class="arc-tab" role="tab" data-g="${k}">${v.t}</button>`).join('')}</div><div class="arc-list"></div><div class="arc-foot"><button type="button" class="arc-btn arc-close">닫기</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click',e=>{if(e.target===ov)closeRank();const t=e.target.closest('.arc-tab');if(t)load(t.dataset.g)});
    ov.querySelector('.arc-close').addEventListener('click',closeRank);
    addEventListener('keydown',e=>{if(e.code==='Escape'&&ov.classList.contains('open'))closeRank()});
  }
  ov.classList.add('open');ov.querySelector('.arc-close').focus({preventScroll:true});
  load(GAMES[game]?game:Object.keys(GAMES)[0]);
}
function closeRank(){ov.classList.remove('open');if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true})}
async function load(g){
  cur=g;
  ov.querySelectorAll('.arc-tab').forEach(t=>{const on=t.dataset.g===g;t.classList.toggle('on',on);t.setAttribute('aria-selected',on);if(on)t.scrollIntoView({block:'nearest',inline:'center'})});
  const L=ov.querySelector('.arc-list');
  if(!FB_URL){L.innerHTML='<p class="arc-empty">온라인 랭킹은 곧 열려요!<br>그때까지 배지를 모아 보세요 🏅</p>';return}
  L.innerHTML='<p class="arc-empty">불러오는 중...</p>';
  try{
    const res=await fetch(`${FB_URL}/scores/${g}.json?orderBy=${encodeURIComponent('"score"')}&limitToLast=50`);
    if(!res.ok)throw 0;
    const data=await res.json();if(cur!==g)return;
    const me=myNick(),rows=Object.values(data||{}).filter(s=>s&&typeof s.score==='number').sort((a,b)=>b.score-a.score).slice(0,30);
    L.innerHTML=rows.length?rows.map((s,i)=>`<div class="arc-it${i<3?' r'+(i+1):''}${s.name===me?' me':''}"><span class="arc-no">${['🥇','🥈','🥉'][i]||i+1}</span><span class="arc-nm">${esc(shown(s.name))}</span><span class="arc-sc">${fmt(g,s.score)}</span><span class="arc-dt">${esc(String(s.date||'').slice(5).replace('-','/'))}</span></div>`).join(''):'<p class="arc-empty">아직 기록이 없어요.<br>첫 번째 주인공이 되어 보세요!</p>';
  }catch(e){if(cur===g)L.innerHTML='<p class="arc-empty">랭킹을 불러올 수 없어요.<br>인터넷 연결을 확인해 주세요</p>'}
}

/* ---------- 허브용 배지 도감 ---------- */
function badgeGridHTML(){
  const got=ls.get('arcadeBadges',{});
  return BADGES.map(b=>{const d=got[b.id];return `<div class="bdg${d?' on':''}" title="${esc(b.desc)}"><span class="bi">${d?b.ico:'🔒'}</span><b>${esc(b.name)}</b><small>${d?d.slice(5).replace('-','/')+' 획득':esc(b.desc)}</small></div>`}).join('');
}
const badgeCount=()=>{const got=ls.get('arcadeBadges',{});return [BADGES.filter(b=>got[b.id]).length,BADGES.length]};

const rerollNick=()=>{const n=randomNick();ls.set('arcadeNick',n);return n};
const stats=()=>ls.get('arcadeStats',{total:0,plays:{},last:'',streak:0});
window.ARC={GAMES,record,cardHTML,mount,openRank,badgeGridHTML,badgeCount,myNick,rerollNick,stats,online:!!FB_URL};
})();
