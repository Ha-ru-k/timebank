/* 時間の貯金 — データはこの端末の localStorage にだけ保存する */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dstr=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const parseD=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).getTime()};
const addDays=(t,n)=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n).getTime()};
const DAY=864e5,MIN=6e4;
const fmt=m=>{m=Math.round(m);const s=m<0?'-':'';m=Math.abs(m);const h=Math.floor(m/60),r=m%60;return s+(h?h+'時間'+(r?r+'分':''):r+'分')};
const fmtH=m=>{m=Math.round(m);const s=m<0?'-':'';m=Math.abs(m);const h=Math.floor(m/60),r=m%60;return (h?`<span class="n">${s}${h}</span><span class="u">時間</span>`+(r?`<span class="n">${r}</span><span class="u">分</span>`:''):`<span class="n">${s}${r}</span><span class="u">分</span>`)};
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60)};
const hm=t=>{const d=new Date(t);return d.getHours()+':'+pad(d.getMinutes())};
const uid=()=>'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const WD=['日','月','火','水','木','金','土'];
const PALETTE=['#2f5bd3','#13997a','#7a55e0','#f07a12','#d6127e','#0091b3','#b07d00'];
const SV=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICON={
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  play:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  game:'<path d="M7 8h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.2 2L14 13h-4l-1.8 2A3 3 0 0 1 3 13v-1a4 4 0 0 1 4-4z"/><path d="M8 10v4M6 12h4"/><circle cx="16" cy="11" r=".9" fill="currentColor"/><circle cx="17.6" cy="13.2" r=".9" fill="currentColor"/>',
  film:'<rect x="3" y="10" width="18" height="10" rx="2"/><path d="M3.4 10L19 5.8l1 3.4M8 8.6l2.2-2.6M13 7.3l2.2-2.6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  cup:'<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3.5v2.5M12 3.5v2.5"/>',
  gift:'<rect x="3.5" y="9" width="17" height="11.5" rx="2"/><path d="M12 9v11.5M3.5 13h17M12 9C10 5 6.5 5 6.5 7S9 9 12 9zm0 0c2-4 5.5-4 5.5-2S15 9 12 9z"/>',
  ticket:'<path d="M3 8.5V7a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 7v1.5a2.5 2.5 0 0 0 0 5V17a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17v-1.5a2.5 2.5 0 0 0 0-5z"/><path d="M14.5 6v12" stroke-dasharray="2 2"/><path d="M7 12h4"/>',
  tag:'<path d="M3 12V4.5A1.5 1.5 0 0 1 4.5 3H12l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3" fill="currentColor"/>',
  flame:'<path d="M12 3c1 4 5.5 5.2 5.5 10.2a5.5 5.5 0 0 1-11 0c0-3.2 2.1-4.4 2.3-6.6 1.6 1.1 2.2 2.6 2.2 4.1 1.1-1.6 1.2-4.6 1-7.7z"/>'
};
const iconFor=n=>/動画|SNS|YouTube|配信|スマホ/i.test(n)?'play':/昼寝|寝|睡眠/.test(n)?'moon':/ゲーム/.test(n)?'game':/映画|ドラマ|アニメ/.test(n)?'film':/オフ|休|一日/.test(n)?'sun':/カフェ|コーヒー|お茶|おやつ|スイーツ/.test(n)?'cup':'gift';

const DEF={
  cats:[{id:'res',name:'研究',rate:1,color:'#2f5bd3'},{id:'study',name:'勉強',rate:1,color:'#13997a'},{id:'look',name:'調べもの',rate:0.8,color:'#7a55e0'},{id:'job',name:'就活',rate:1.2,color:'#f07a12'}],
  bonus:30,longRunH:3,alarmOn:true,soundOn:true,endSound:'chest',repayPct:50,loanBase:30,loanPerLv:30,payoffBonus:10,saleOn:true,startDate:null,ticketCost:60,ticketMult:1.5,feverOn:true,feverMult:2,feverTicketCost:90,allowDebt:false,
  shop:[{id:'s1',name:'動画・SNS 30分',cost:30},{id:'s2',name:'昼寝',cost:30},{id:'s3',name:'ゲーム1時間',cost:60},{id:'s4',name:'映画1本',cost:120},{id:'s5',name:'まる一日オフ',cost:480}]
};

let S={settings:null,run:null,logs:[]};
const LS='timebank.v1',LS_BACKUP='timebank.v1.before-import',LS_META='timebank.v1.meta';
const cfg=()=>({...DEF,startDate:dstr(Date.now()),...(S.settings||{})});

/* ---------- 保存（この端末の localStorage だけ） ---------- */
const readJSON=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
function writeJSON(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){console.warn(e);return false}}
function save(){if(!writeJSON(LS,S))toast('保存できませんでした。ブラウザの設定や空き容量を確認してください')}
function load(){const c=readJSON(LS);if(c&&Array.isArray(c.logs)){S={settings:c.settings||null,run:c.run||null,logs:c.logs};return true}return false}
const meta=()=>readJSON(LS_META)||{};
const setMeta=o=>writeJSON(LS_META,{...meta(),...o});
function write(id,obj){
  if(id==='settings')S.settings=obj;else if(id==='run')S.run=obj;
  else{S.logs=S.logs.filter(l=>l.id!==id);if(obj)S.logs.push(obj)}
  save();render();
}
function ensureSettings(){if(!S.settings)write('settings',structuredClone(cfg()))}
function saveSet(fn){const s=structuredClone(cfg());fn(s);write('settings',s)}
function setMode(){$('mode').textContent='保存先：この端末'}
/* 別のタブで変更されたら読み直す */
addEventListener('storage',e=>{if(e.key===LS&&load())render();else if(e.key===LS_META||e.key===LS_BACKUP)renderData()});
/* ブラウザが勝手にデータを消さないようにお願いする（対応ブラウザのみ） */
function askPersist(){try{const st=navigator.storage;if(st&&st.persist)st.persisted().then(p=>p||st.persist()).catch(()=>{})}catch(e){}}

/* ---------- フィーバー ---------- */
function hash(s){let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function feverWins(day){
  if(!cfg().feverOn)return[];
  const r=rng(hash('fever-'+dstr(day)));const n=r()<0.5?1:2;const d=new Date(day);const out=[];
  for(let i=0;i<n;i++){const st=9*60+Math.floor(r()*(14*60-30));out.push([new Date(d.getFullYear(),d.getMonth(),d.getDate(),0,st).getTime(),new Date(d.getFullYear(),d.getMonth(),d.getDate(),0,st+30).getTime()])}
  return out;
}
function wins(a,b){
  const out=[];for(let d=parseD(dstr(a));d<=b;d=addDays(d,1))out.push(...feverWins(d));
  for(const l of S.logs)if(l.feverAt)out.push([l.feverAt,l.feverAt+30*MIN]);
  out.sort((x,y)=>x[0]-y[0]);const m=[];
  for(const w of out){const L=m[m.length-1];if(L&&w[0]<=L[1])L[1]=Math.max(L[1],w[1]);else m.push([w[0],w[1]])}
  return m;
}
function overlapMin(a,b){let t=0;for(const[s,e]of wins(a,b))t+=Math.max(0,Math.min(b,e)-Math.max(a,s));return t/MIN}
const feverNow=now=>wins(now,now).find(([s,e])=>s<=now&&now<e);

/* ---------- 計算 ---------- */
const catOf=id=>cfg().cats.find(c=>c.id===id);
function workPts(cat,a,b,ticket){const s=cfg();const c=catOf(cat);const rate=c?c.rate:1;const m=(b-a)/MIN;const f=overlapMin(a,b);return Math.round(rate*(m+f*(s.feverMult-1))*(ticket?s.ticketMult:1))}
/* ---------- 持ち物（ショップで買ったごほうび） ----------
 * 買ったときにお財布から値段を引き、持ち物に「値段（定価）の分だけ遊べる券」として入る。
 * 使うと、使った分だけ券が減る。券の時間を超えて続けた分は借入になる。 */
const isItemLog=l=>l.type==='buy'&&l.item==='shop'&&typeof l.dur==='number';
function inventory(){
  const used={};for(const l of S.logs)if(l.type==='free'&&l.use)used[l.use]=(used[l.use]||0)+(l.used||0);
  return S.logs.filter(isItemLog).map(l=>({id:l.id,name:l.name||'ごほうび',shopId:l.shopId,dur:l.dur,left:l.dur-(used[l.id]||0),at:l.end}))
    .filter(x=>x.left>=1&&!(S.run&&S.run.use===x.id)).sort((a,b)=>a.at-b.at);
}
const itemEnd=r=>r.start+r.left*MIN;
const overMin=(r,now)=>Math.max(0,(now-r.start)/MIN-r.left);
/* ---------- お財布と借入 ----------
 * 記録を古い順にたどって、お財布（wallet）と借入（loan）を出す。お財布はマイナスにならない。
 * ・作業で貯めた分：借入があれば repayPct% を返済に回し、残りをお財布へ
 * ・ごほうびの時間を超えた分（オーバー）：そのまま借入になる
 * ・買い物など：お財布から引き、足りない分は借入
 * ・返済（type:'repay'）：お財布から借入へ移す
 * どの記録も「お財布 − 借入」を pts だけ動かすので、pts の合計 ＝ お財布 − 借入 になる。
 * use の無い自由時間は、ごほうびの仕組みより前に始めたタイマー（お財布から直接引く）。 */
const repayOf=(pts,loan)=>Math.min(loan,Math.ceil(pts*Math.max(0,Math.min(100,+cfg().repayPct||0))/100));
function book(now){
  let w=0,L=0;const take=x=>{const t=Math.min(w,x);w-=t;L+=x-t};
  for(const l of [...S.logs].sort((a,b)=>(a.end||0)-(b.end||0))){
    const p=l.pts||0;
    if(l.type==='repay'){const a=Math.max(0,Math.min(l.amt||0,w,L));w-=a;L-=a}
    else if(l.type==='free'&&l.use){if(p<0)L-=p}
    else if(l.type==='work'&&p>0){const r=repayOf(p,L);L-=r;w+=p-r}
    else if(p>0)w+=p;
    else if(p<0)take(-p);
  }
  const base={wallet:w,loan:L},r=S.run;let legacy=0;
  if(r&&r.type==='free'&&now){if(r.use)L+=overMin(r,now);else{const m=(now-r.start)/MIN;legacy=Math.max(0,m-w);take(m)}}
  return {wallet:w,loan:L,base,legacy};
}
const balance=now=>book(now).wallet;
/* ---------- レベル ----------
 * これまでの作業時間（分）で決まる。Lv.n になるには 90×n×(n−1) 分（Lv2:3時間、Lv3:9時間、Lv4:18時間…）。
 * レベルが上がるほど借りられる上限が増える。 */
const workMin=()=>S.logs.reduce((t,l)=>t+(l.type==='work'?l.min||0:0),0);
const lvNeed=n=>90*n*(n-1);
function level(){const m=workMin();let n=1;while(lvNeed(n+1)<=m&&n<999)n++;return {n,m,from:lvNeed(n),to:lvNeed(n+1)}}
const LV_TITLES=['見習い','かけだし','がんばり屋','コツコツ名人','集中の達人','時間の職人','時間の名人','時間の賢者','伝説の貯金家'];
const lvTitle=n=>LV_TITLES[Math.min(n,LV_TITLES.length)-1];
const loanCap=n=>{const s=cfg();return Math.max(0,Math.round((+s.loanBase||0)+(+s.loanPerLv||0)*((n||level().n)-1)))};
const overCap=now=>book(now).loan>=0.5&&book(now).loan>loanCap()+0.5;
function tickets(){let n=0;for(const l of S.logs){if(l.item==='ticket')n++;if(l.ticket)n--}if(S.run&&S.run.ticket)n--;return Math.max(0,n)}

/* ---------- 操作 ---------- */
function startRun(type,cat,use){
  ensureSettings();
  const tk=type==='work'&&$('useTk').checked&&tickets()>0;
  const now=Date.now(),r={type,cat:cat||null,start:now,ticket:!!tk};
  if(type==='free'){const it=inventory().find(x=>x.id===use);if(!it){toast('そのごほうびは見つかりませんでした');return}
    r.use=it.id;r.name=it.name;r.left=it.left;prepAlarm(true)}
  write('run',r);
  $('useTk').checked=false;
  window.scrollTo({top:0});
}
function stopRun(endAt){
  const r=S.run;if(!r)return;const now=Math.min(Date.now(),endAt||Date.now());const m=(now-r.start)/MIN;
  if(m<1){write('run',null);toast('1分未満なので記録しませんでした');return}
  const id=uid(),prev=snap(),bk=book(0).base;let e;
  if(r.type==='work'){const c=catOf(r.cat),pts=workPts(r.cat,r.start,now,r.ticket),rp=pts>0?repayOf(pts,bk.loan):0;
    e={kind:'log',id,type:'work',cat:r.cat,catName:c?c.name:'作業',color:c?c.color:'#888',start:r.start,end:now,min:Math.round(m),fever:Math.round(overlapMin(r.start,now)),ticket:!!r.ticket,pts,...(rp>0?{repay:rp}:{})}}
  else if(r.use){const over=Math.round(overMin(r,now)),used=Math.round(Math.min(m,r.left));
    e={kind:'log',id,type:'free',use:r.use,name:r.name,start:r.start,end:now,min:Math.round(m),used,pts:-over,...(over>0?{over}:{})}}
  else{const debt=Math.round(Math.min(m,Math.max(0,m-bk.wallet)));e={kind:'log',id,type:'free',start:r.start,end:now,min:Math.round(m),pts:-Math.round(m),...(debt>0?{debt}:{})}}
  write(id,e);write('run',null);
  if(e.use){const rest=Math.round(r.left)-e.used,L=book(0).loan;
    toast(e.over?r.name+'：'+fmt(e.over)+'オーバー。借入になりました（借入 '+fmt(L)+(L>loanCap()?'・上限超え':'')+'）':rest>=1?r.name+'を'+fmt(e.used)+'使いました。のこり'+fmt(rest)+'は持ち物に戻しました':r.name+'を使い切りました');return}
  if(e.type==='work'){endSound(e.pts);afterEarn(prev,true);
    toast('+'+fmt(e.pts)+' 貯まりました'+(e.repay?'（うち'+fmt(e.repay)+'は返済）':''),3600);return}
  toast(fmt(e.pts)+' 使いました'+(e.debt?'（うち'+fmt(e.debt)+'は借入）':''));
}
/* 作業を記録したり返済したあとに、完済とレベルアップを確かめてお祝いする */
const snap=()=>({lv:level().n,loan:book(0).base.loan});
function afterEarn(prev,quiet){
  const now=Date.now(),lv=level().n,lines=[];
  if(prev.loan>=0.5&&book(0).base.loan<0.5){const bp=Math.max(0,Math.round(+cfg().payoffBonus||0));
    if(bp>0){const id='payoff-'+uid();write(id,{kind:'log',id,type:'bonus',name:'完済ボーナス',payoff:true,start:now+1,end:now+1,min:0,pts:bp})}
    lines.push(['借入を完済しました！',bp>0?'完済ボーナス +'+fmt(bp)+' をお財布に入れました':'おつかれさまでした'])}
  if(lv>prev.lv)lines.push(['レベルアップ！ Lv.'+lv+'「'+lvTitle(lv)+'」','借りられる上限が '+fmt(loanCap(prev.lv))+' → '+fmt(loanCap(lv))+' になりました']);
  if(lines.length)celebrate(lines,quiet);
  return lines.length>0;
}
function repayNow(){
  const b=book(0).base,a=Math.floor(Math.min(b.wallet,b.loan));
  if(a<1){toast(b.loan<0.5?'借入はありません':'お財布に返せる時間がありません');return}
  const prev=snap(),now=Date.now(),id=uid();
  write(id,{kind:'log',id,type:'repay',name:'返済',start:now,end:now,min:0,pts:0,amt:a});
  if(!afterEarn(prev)){sfx('coin');toast(fmt(a)+' 返しました（のこりの借入 '+fmt(book(0).base.loan)+'）')}
}
function celebrate(lines,quiet){
  if(!quiet)sfx('big');
  const d=$('yay');$('yayT').textContent=lines.length>1?'おめでとう！':lines[0][0];
  $('yayB').innerHTML=lines.map(([t,s])=>`<div>${lines.length>1?`<b>${esc(t)}</b>`:''}<span>${esc(s)}</span></div>`).join('');
  if(!d.open)d.showModal();
}
function saleOf(ds){
  const s=cfg();if(!s.saleOn)return null;const r=rng(hash('sale-'+ds));
  if(r()>=0.45)return null;
  const keys=[...s.shop.map(i=>i.id),'ticket','fever'];const key=keys[Math.floor(r()*keys.length)];
  const pct=[20,30,30,40,50][Math.floor(r()*5)];return{key,pct};
}
function itemInfo(key){
  const s=cfg();let o;
  if(key==='ticket')o={name:'割増チケット',orig:s.ticketCost,extra:{item:'ticket'}};
  else if(key==='fever')o={name:'フィーバーチケット',orig:s.feverTicketCost,extra:{item:'fever'}};
  else{const it=s.shop.find(x=>x.id===key);if(!it)return null;o={name:it.name,orig:it.cost,extra:{item:'shop'}}}
  const sale=saleOf(dstr(Date.now()));o.pct=sale&&sale.key===key?sale.pct:0;
  o.cost=o.pct?Math.max(1,Math.round(o.orig*(100-o.pct)/100)):o.orig;return o;
}
const bonusId=ds=>'bonus-'+ds;
const hasBonus=ds=>S.logs.some(l=>l.id===bonusId(ds));
function streakFrom(ds){let n=0,d=parseD(ds);while(hasBonus(dstr(d))&&n<9999){n++;d=addDays(d,-1)}return n}
function claimBonus(){
  const now=Date.now(),today=dstr(now);if(hasBonus(today))return;
  ensureSettings();const s=cfg();const st=streakFrom(dstr(addDays(parseD(today),-1)))+1;const gift=st%7===0;
  write(bonusId(today),{kind:'log',id:bonusId(today),type:'bonus',name:'ログインボーナス',streak:st,start:now,end:now,min:0,pts:s.bonus,...(gift?{item:'ticket'}:{})});
  toast(gift?'+'+fmt(s.bonus)+'と割増チケット1枚！ '+st+'日連続です':'ログインボーナス +'+fmt(s.bonus)+'（'+st+'日連続）');
}
/* 買えるかどうか：借入が上限を超えていたら買えない。お財布が足りないときは、設定で許していれば上限まで借りて買える */
function canBuy(cost,now){
  const b=book(now),cap=loanCap(),short=Math.max(0,cost-b.wallet);
  if(b.loan>=0.5&&b.loan>cap+0.5)return {ok:false,why:'loan',b,cap,short};
  if(short<=0)return {ok:true,b,cap,short};
  if(!cfg().allowDebt)return {ok:false,why:'short',b,cap,short};
  if(b.loan+short>cap+0.5)return {ok:false,why:'cap',b,cap,short};
  return {ok:true,b,cap,short};
}
function buy(key){
  const s=cfg(),info=itemInfo(key);if(!info)return;const now=Date.now();
  const cb=canBuy(info.cost,now);if(!cb.ok){toast(cb.why==='loan'?'借入が上限を超えています。返すまで買えません':cb.why==='cap'?'借りられる上限を超えてしまいます':'お財布が足りません');return}
  ensureSettings();if(Date.now()-coinAt>1500)sfx('coin');coinAt=0;const id=uid();const extra={...info.extra};if(key==='fever')extra.feverAt=now;
  if(extra.item==='shop'){extra.shopId=key;extra.dur=info.orig}
  write(id,{kind:'log',id,type:'buy',name:info.name,start:now,end:now,min:0,pts:-info.cost,...(info.pct?{sale:info.pct}:{}),...extra});
  toast(key==='fever'?'フィーバー開始！ 30分間です':extra.item==='shop'?'持ち物に入りました。ホームの「ごほうびを使う」から使えます':'お買い上げありがとうございます');
}
let sheetKey=null;
function openSheet(key){
  const info=itemInfo(key);if(!info)return;sheetKey=key;const now=Date.now(),cb=canBuy(info.cost,now),b=cb.b.wallet;const d=new Date(now);
  $('rcD').textContent=d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日 '+hm(now);
  $('rcName').textContent=info.name+(info.pct?'（'+info.pct+'%OFF）':'');$('rcPrice').textContent=fmt(info.cost);
  $('rcBefore').textContent=fmt(b);$('rcAfter').textContent=fmt(Math.max(0,b-info.cost));
  $('rcOk').disabled=!cb.ok;
  $('rcNote').textContent=cb.why==='loan'?'借入（'+fmt(cb.b.loan)+'）が上限の'+fmt(cb.cap)+'を超えています。作業で返すか、お財布から返すと買えます':
    cb.why==='short'?'あと'+fmt(cb.short)+'足りません':
    cb.why==='cap'?'足りない'+fmt(cb.short)+'を借りると、上限の'+fmt(cb.cap)+'を超えてしまいます':
    cb.short>0?'足りない'+fmt(cb.short)+'は借入になります（借入 '+fmt(cb.b.loan)+' → '+fmt(cb.b.loan+cb.short)+'、上限 '+fmt(cb.cap)+'）':'';
  document.body.classList.add('on-sheet');$('rcOk').disabled?$('rcCancel').focus():$('rcOk').focus();
}
function closeSheet(){document.body.classList.remove('on-sheet');sheetKey=null}
function twoTap(b,fn,label){
  if(b.dataset.sure){fn();return}
  b.dataset.orig=b.textContent;b.dataset.sure='1';b.classList.add('sure');b.textContent=label||'本当に？';
  setTimeout(()=>{if(b.isConnected&&b.dataset.sure){delete b.dataset.sure;b.classList.remove('sure');b.textContent=b.dataset.orig}},3500);
}
let tt;function toast(t,ms){const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),ms||Math.max(2600,t.length*90))}

/* ---------- スライダー ---------- */
function renderRuler(now,b){
  const t0=parseD(dstr(now)),pc=t=>Math.max(0,Math.min(100,(t-t0)/DAY*100));
  const r=S.run,fill=$('rFill'),knob=$('rKnob'),bub=$('rBub');
  $('rPast').style.width=pc(now)+'%';$('rNow').style.left=pc(now)+'%';
  let a,e,color,label,leg;
  if(r&&r.type==='work'){const c=catOf(r.cat);a=Math.max(r.start,t0);e=now;color=c?c.color:'#888';label='+'+fmt(workPts(r.cat,r.start,now,r.ticket));leg=(c?c.name:'作業')+'した時間'}
  else if(r&&r.use){const end=itemEnd(r);if(end>now){a=now;e=end;color=end-now<10*MIN?'var(--red)':'var(--avail)';label=(end>=t0+DAY?'翌':'')+hm(end)+'まで';leg=r.name}}
  else if(b>0){a=now;e=now+b*MIN;color=r&&b<10?'var(--red)':'var(--avail)';const nx=e>=t0+DAY;label=(nx?'翌':'')+hm(e)+'まで';leg=r?'遊べる時間':'お財布の時間を全部使うと'}
  if(a===undefined){fill.style.width='0';knob.style.display='none';$('lgFill').style.background='var(--avail)';$('lgText').textContent='遊べる時間';return}
  fill.style.left=pc(a)+'%';fill.style.width=Math.max(0,pc(e)-pc(a))+'%';fill.style.background=color;
  knob.style.display='';knob.style.left=pc(e)+'%';knob.style.borderColor=color;bub.textContent=label;
  bub.style.left=pc(e)>85?'auto':pc(e)<15?'0':'50%';bub.style.right=pc(e)>85?'0':'auto';bub.style.transform=pc(e)>85||pc(e)<15?'none':'translateX(-50%)';
  $('lgFill').style.background=color;$('lgText').textContent=leg;
}
function renderBonus(){
  const s=cfg(),today=dstr(Date.now()),got=hasBonus(today);
  const cur=got?streakFrom(today):streakFrom(dstr(addDays(parseD(today),-1)));
  let k=cur===0?0:((cur-1)%7)+1;if(!got&&k===7)k=0;
  $('bonusTitle').textContent=got?'今日のログインボーナス 受け取り済み':'ログインボーナス +'+fmt(s.bonus);
  $('bonusSub').textContent=(cur?cur+'日連続':'今日から連続記録スタート')+'・7日目は割増チケットも付きます';
  const btn=$('bonusBtn');btn.disabled=got;btn.textContent=got?'また明日':'受け取る';
  $('streak').innerHTML=Array.from({length:7},(_,i)=>`<i class="${i<k?'on':(!got&&i===k?'next':'')}" title="${i+1}日目"></i>`).join('');
}
/* ---------- 表示 ---------- */
/* レベルと借入のカード（ホーム）と、ショップのお財布の下の借入 */
function renderAcct(now,bk){
  const lv=level(),cap=loanCap(lv.n),L=Math.round(bk.loan),rp=Math.max(0,Math.min(100,+cfg().repayPct||0));
  $('lvNum').textContent='Lv.'+lv.n;$('lvTitle').textContent=lvTitle(lv.n);
  $('lvNext').textContent='あと'+fmt(lv.to-lv.m)+'の作業で Lv.'+(lv.n+1)+'・借りられる上限 '+fmt(cap);
  $('lvFill').style.width=((lv.m-lv.from)/(lv.to-lv.from)*100).toFixed(1)+'%';
  const box=$('loanBox');box.hidden=L<1;
  if(L>=1){const over=L>cap;
    $('loanAmt').textContent=fmt(L);$('loanCap').textContent=fmt(cap);
    $('loanFill').style.width=Math.min(100,cap?L/cap*100:100).toFixed(1)+'%';box.classList.toggle('over',over);
    $('loanNote').textContent=(over?'上限を超えているので、返すまでショップで買えません。':'')+'作業で貯めた分の'+rp+'%が返済に回ります。完済すると +'+fmt(Math.max(0,+cfg().payoffBonus||0))+' のボーナス！';
    const a=Math.floor(Math.min(bk.base.wallet,bk.base.loan));const btn=$('repayBtn');btn.hidden=a<1||!!(S.run&&S.run.type==='free');btn.textContent='お財布から'+fmt(a)+'返す'}
  const sl=$('shopLoan');sl.hidden=L<1;if(L>=1)sl.textContent='借入 '+fmt(L)+' / 上限 '+fmt(cap);
}
function renderHead(){
  const now=Date.now(),s=cfg(),bk=book(now),b=bk.wallet,r=S.run;
  $('bal').innerHTML=fmtH(b);
  renderRuler(now,b);
  $('balLab').textContent=r&&r.type==='free'&&!r.use?'自由時間のこり':'お財布（貯めた時間）';
  $('cap').textContent=r&&r.type==='work'?hm(r.start)+'から作業中':r&&r.use?r.name+'：'+(itemEnd(r)>now?hm(itemEnd(r))+'まで':fmt(overMin(r,now))+'オーバー中（借入になります）'):r&&r.type==='free'?(b>0?hm(now+b*MIN)+'まで遊べます':'借入で遊んでいます'):b>=1?'ショップで'+fmt(b)+'ぶんのごほうびと交換できます':'作業をすると時間が貯まります';
  renderAcct(now,bk);
  const t0=parseD(dstr(now));let w=0,ea=0,sp=0;
  for(const l of S.logs){if((l.end||0)<t0)continue;if(l.type==='work')w+=l.min||0;if(l.pts>0)ea+=l.pts;else sp+=l.pts||0}
  $('tWork').textContent=fmt(w);$('tEarn').textContent='+'+fmt(ea);$('tSpend').textContent=fmt(sp);
  $('wallet').textContent=fmt(b);
  const fv=feverNow(now),f=$('fever');
  if(fv){f.style.display='block';f.textContent='フィーバータイム！ 作業の稼ぎが'+s.feverMult+'倍　あと'+Math.ceil((fv[1]-now)/MIN)+'分'}else f.style.display='none';
  const left=feverWins(t0).filter(x=>x[0]>now).length;
  $('fevhint').textContent=s.feverOn?(left?'今日のフィーバーはあと'+left+'回（いつ来るかはひみつ）':'今日のフィーバーはもう終わりました'):'';
}
function renderHome(){
  const s=cfg();
  $('catBtns').innerHTML=s.cats.map(c=>`<button class="cat" data-cat="${esc(c.id)}"><span class="ic" style="background:${esc(c.color)}">${SV(ICON.clock)}</span><span><b>${esc(c.name)}</b><small>1時間で ${esc(fmt(60*c.rate))}</small></span></button>`).join('');
  const n=tickets();$('tkRow').style.display=n>0?'flex':'none';$('tkText').textContent='割増チケットを使う（×'+s.ticketMult+'、残り'+n+'枚）';
  const groups=[];for(const x of inventory()){const g=groups.find(g=>g.name===x.name&&Math.round(g.left)===Math.round(x.left));if(g)g.n++;else groups.push({...x,n:1})}
  $('useItems').innerHTML=groups.length?groups.map(g=>`<button class="cat item" data-use="${esc(g.id)}"><span class="ic" style="background:var(--avail)">${SV(ICON[iconFor(g.name)])}</span><span><b>${esc(g.name)}</b><small>${g.left<g.dur?'のこり ':''}${esc(fmt(g.left))}${g.n>1?'・'+g.n+'個':''}</small></span></button>`).join(''):'<div class="inv-empty"><span>まだごほうびを持っていません。ショップで買うとここに入ります。</span><a href="#shop">ショップへ</a></div>';
  $('idle').style.display=S.run?'none':'block';
  $('running').style.display=S.run?'block':'none';
  if(S.run){const r=S.run,c=r.type==='work'?catOf(r.cat):null;
    $('rLabel').innerHTML=`<i style="background:${r.type==='work'?esc(c?c.color:'#888'):'var(--avail)'}"></i>`+esc(r.type==='work'?(c?c.name:'作業')+'中'+(r.ticket?'（割増チケット使用）':''):r.use?r.name+'を使用中'+(overMin(r,Date.now())>=0.5?'（オーバー）':''):'自由時間中'+(book(Date.now()).legacy>=0.5?'（借入）':''));
    $('rNote').textContent=r.type==='free'?(cfg().alarmOn?(r.use?'時間になると':'使い切ると')+'アラームが鳴ります。':'')+'アプリを閉じたり別のアプリに切り替えると、アラームや残り時間の表示は止まります。長く離れるときはスマホのアラームも使ってください。':'';}
  tickRun();renderWeek();
}
function tickRun(){
  const r=S.run;if(!r)return;const now=Date.now();$('rClock').textContent=clock(now-r.start);
  if(r.type==='work'){const p=workPts(r.cat,r.start,now,r.ticket),rp=p>0?repayOf(p,book(0).base.loan):0;$('rInfo').textContent='いまおわると +'+fmt(p)+(rp?'（うち'+fmt(rp)+'は返済）':'')+(feverNow(now)?'（フィーバー中）':'')}
  else if(r.use){const left=r.left-(now-r.start)/MIN;
    $('rInfo').textContent=left>=1?'のこり '+fmt(left)+'（'+hm(itemEnd(r))+'まで）':left>0?'のこり 1分未満':'オーバー '+(-left<1?'1分未満':fmt(-left))+'（借入になります）'}
  else{const bk=book(now),b=bk.wallet;$('rInfo').textContent=b>=1?'のこり '+fmt(b)+'（'+hm(now+b*MIN)+'まで）':b>0?'のこり 1分未満':'借入 '+(bk.legacy<1?'1分未満':fmt(bk.legacy))+'（作業で返します）'}
}
function renderWeek(){
  const s=cfg(),t0=parseD(dstr(Date.now()));const days=[];
  for(let i=6;i>=0;i--){const d=addDays(t0,-i),e=addDays(d,1);const per={};let tot=0;
    for(const l of S.logs)if(l.type==='work'&&l.end>=d&&l.end<e){per[l.cat]=(per[l.cat]||0)+(l.min||0);tot+=l.min||0}
    days.push({d,per,tot})}
  const max=Math.max(60,...days.map(x=>x.tot));
  const color=id=>{const c=catOf(id);if(c)return c.color;const l=S.logs.find(x=>x.cat===id);return l&&l.color||'#888'};
  const name=id=>{const c=catOf(id);if(c)return c.name;const l=S.logs.find(x=>x.cat===id);return l&&l.catName||'作業'};
  const rows=days.map(x=>{const dt=new Date(x.d);
    const segs=Object.entries(x.per).map(([id,m])=>`<i style="width:${(m/x.tot*100).toFixed(2)}%;background:${esc(color(id))}" title="${esc(name(id))} ${esc(fmt(m))}"></i>`).join('');
    return `<div class="row"><span>${dt.getMonth()+1}/${dt.getDate()}（${WD[dt.getDay()]}）</span><div class="track"><div class="fill" style="width:${(x.tot/max*100).toFixed(2)}%">${segs}</div></div><span class="num">${x.tot?esc(fmt(x.tot)):'—'}</span></div>`}).join('');
  const any=days.some(x=>x.tot);
  $('week').innerHTML=rows+(any?`<div class="keys">${s.cats.map(c=>`<span><i style="background:${esc(c.color)}"></i>${esc(c.name)}</span>`).join('')}</div>`:'<p class="note">まだ作業の記録がありません。上のボタンから始めてみてください。</p>');
}
function renderShop(){
  const s=cfg(),now=Date.now(),b=balance(now),sale=saleOf(dstr(now)),lock=overCap(now);
  document.querySelector('nav a[data-t=shop]').classList.toggle('sale',!!sale);
  const si=sale&&itemInfo(sale.key);
  $('sale').className=si?'yes':'no';
  $('sale').innerHTML=si?SV(ICON.tag)+`<span><b>本日のタイムセール：${esc(si.name)}が${si.pct}%OFF</b><small>${esc(fmt(si.orig))} → ${esc(fmt(si.cost))}。今日だけの値段です</small></span>`:'今日はセールなし。セールは不定期で、日によって品物と割引率が変わります。';
  const price=i=>i.pct?`<span class="was">${esc(fmt(i.orig))}</span>${esc(fmt(i.cost))}`:esc(fmt(i.cost));
  const have={};for(const x of inventory())if(x.shopId)have[x.shopId]=(have[x.shopId]||0)+1;
  $('shopLock').hidden=!lock;
  $('shopItems').innerHTML=s.shop.map((it,k)=>{const i=itemInfo(it.id),col=PALETTE[k%PALETTE.length],cb=canBuy(i.cost,now),short=!cb.ok;
    return `<div class="prod${short?' short':''}${i.pct?' onsale':''}">${i.pct?`<span class="off">${i.pct}%OFF</span>`:''}<span class="ic" style="background:color-mix(in srgb,${col} 16%,transparent);color:${col}">${SV(ICON[iconFor(it.name)])}</span><b>${esc(it.name)}</b><span class="tag num">${price(i)}</span>${have[it.id]?`<span class="have">持っている：${have[it.id]}</span>`:''}<button data-buy="${esc(it.id)}">${cb.why==='loan'?'返済が先':cb.why==='short'?'あと'+esc(fmt(i.cost-b)):cb.why==='cap'?'上限オーバー':cb.short>0?'借りて買う':'買う'}</button></div>`}).join('')||'<p class="note">設定から商品を追加できます。</p>';
  const n=tickets();
  const sp=[['ticket','次の作業1回の稼ぎが ×'+s.ticketMult,'ticket',n],['fever','買った瞬間から30分間、作業の稼ぎが ×'+s.feverMult,'flame',0]];
  $('specials').innerHTML=sp.map(([k,d,ic,own])=>{const i=itemInfo(k);return `<div class="t${i.pct?' onsale':''}"><div class="l">${SV(ICON[ic])}<span><b>${i.name}${own?`<span class="own">${own}枚</span>`:''}${i.pct?`<span class="own">${i.pct}%OFF</span>`:''}</b><small>${esc(d)}</small></span></div><div class="r"><span class="num">${price(i)}</span><button data-buy="${k}" ${canBuy(i.cost,now).ok?'':'disabled'}>買う</button></div></div>`}).join('');
}
function renderLog(){
  const s=cfg();
  if(!$('mForm').contains(document.activeElement)){
    const sel=$('mCat'),keep=sel.value;sel.innerHTML=s.cats.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    if(keep&&s.cats.some(c=>c.id===keep))sel.value=keep;sel.disabled=$('mType').value!=='work';
  }
  const list=[...S.logs].sort((a,b)=>(b.end||0)-(a.end||0)).slice(0,150);
  let html='',last='';
  for(const l of list){
    const ds=dstr(l.end);if(ds!==last){const d=new Date(l.end);html+=`<div class="day">${d.getMonth()+1}月${d.getDate()}日（${WD[d.getDay()]}）</div>`;last=ds}
    let dot,title;
    if(l.type==='work'){dot=l.color||'#888';title=esc(l.catName||'作業')+' '+esc(fmt(l.min))+(l.fever?`<span class="badge">フィーバー${esc(l.fever)}分</span>`:'')+(l.ticket?'<span class="badge t">割増</span>':'')+(l.repay?`<span class="badge r">返済${esc(fmt(l.repay))}</span>`:'')}
    else if(l.type==='free'){dot='var(--avail)';title=(l.use?esc(l.name||'ごほうび')+'を使用 ':'自由時間 ')+esc(fmt(l.min))+(l.over?`<span class="badge">オーバー${esc(fmt(l.over))}→借入</span>`:'')+(l.debt?`<span class="badge">借入${esc(fmt(l.debt))}</span>`:'')}
    else if(l.type==='repay'){dot='var(--avail)';title='お財布から借入を返済'}
    else if(l.type==='bonus'){dot='var(--ink)';title=l.payoff?'完済ボーナス':'ログインボーナス'+(l.streak?'（'+esc(l.streak)+'日連続）':'')+(l.item==='ticket'?'<span class="badge t">割増チケット</span>':'')}
    else{dot='var(--red)';title=esc(l.item==='fever'?'フィーバーチケット':l.name||'商品')+'を購入'+(l.sale?`<span class="badge">${esc(l.sale)}%OFF</span>`:'')}
    const sub=(l.type==='buy'||l.type==='bonus'||l.type==='repay'?hm(l.end):hm(l.start)+'〜'+hm(l.end))+(l.manual?'・手入力':'')+(l.memo?'・'+esc(l.memo):'');
    html+=`<div class="ent"><span class="dot" style="background:${esc(dot)}"></span><span class="what">${title}<small>${sub}</small></span>${l.type==='repay'?`<span class="p num">返済${esc(fmt(l.amt||0))}</span>`:`<span class="p num${l.pts>0?' plus':''}">${l.pts>0?'+':''}${esc(fmt(l.pts||0))}</span>`}<button class="x" data-del="${esc(l.id)}">削除</button></div>`;
  }
  $('logList').innerHTML=html||'<p class="note">まだ記録がありません。</p>';
}
function renderSettings(){
  const s=cfg();
  $('sCats').innerHTML=s.cats.map((c,i)=>`<div class="set"><input data-k="cat.${i}.name" value="${esc(c.name)}" aria-label="名前" style="border-color:${esc(c.color)}"><input data-k="cat.${i}.rate" type="number" step="0.1" min="0" max="5" value="${esc(c.rate)}" aria-label="レート"><button class="x" data-rmcat="${i}">削除</button></div>`).join('');
  const num=(k,l,v,a)=>`<label class="opt"><span>${l}</span><input data-k="${k}" type="number" ${a} value="${esc(v)}"></label>`;
  const chk=(k,l,v)=>`<label class="opt"><span>${l}</span><input data-k="${k}" type="checkbox" ${v?'checked':''}></label>`;
  $('sRules').innerHTML=[
    num('bonus','ログインボーナス（1日1回もらえる分）',s.bonus,'min="0" max="600"'),
    num('ticketCost','割増チケットの値段（分）',s.ticketCost,'min="0" max="1000"'),
    num('ticketMult','割増チケットの倍率',s.ticketMult,'step="0.1" min="1" max="5"'),
    chk('feverOn','毎日ランダムにフィーバータイムが来る（30分を1〜2回）',s.feverOn),
    num('feverMult','フィーバーの倍率',s.feverMult,'step="0.1" min="1" max="5"'),
    num('feverTicketCost','フィーバーチケットの値段（分）',s.feverTicketCost,'min="0" max="1000"'),
    chk('saleOn','ショップで不定期のタイムセールをする',s.saleOn),
    chk('allowDebt','お財布が足りなくても、借入の上限までは借りて買える',s.allowDebt),
    num('repayPct','作業で貯めた分のうち、借入の返済に回す割合（%）',s.repayPct,'min="10" max="100" step="10"'),
    num('loanBase','借りられる上限（Lv.1 のとき・分）',s.loanBase,'min="0" max="1000"'),
    num('loanPerLv','レベルが1上がるごとに増える上限（分）',s.loanPerLv,'min="0" max="600"'),
    num('payoffBonus','完済ボーナス（分）',s.payoffBonus,'min="0" max="600"'),
    chk('soundOn','作業のおわりや買い物で効果音を鳴らす',s.soundOn),
    `<label class="opt"><span>作業のおわりの音</span><span class="snd"><select data-k="endSound">${END_SOUNDS.map(([k,n])=>`<option value="${k}" ${k===s.endSound?'selected':''}>${esc(n)}</option>`).join('')}</select><button type="button" id="sndTry">試す</button></span></label><p id="sndState" class="sndst"></p>`,
    chk('alarmOn','自由時間が終わったら音とバイブで知らせる',s.alarmOn),
    num('longRunH','作業タイマーが何時間を超えたら確認するか（0で確認しない）',s.longRunH,'step="0.5" min="0" max="24"')
  ].join('')+'<p class="note">ログインボーナスはホームで1日1回受け取れます。7日連続で受け取ると割増チケットも1枚もらえます。</p>';
  $('sShop').innerHTML=s.shop.map((it,i)=>`<div class="set"><input data-k="shop.${i}.name" value="${esc(it.name)}" aria-label="商品の名前"><input data-k="shop.${i}.cost" type="number" min="1" max="2000" value="${esc(it.cost)}" aria-label="値段（分）"><button class="x" data-rmshop="${i}">削除</button></div>`).join('');
}
function render(){renderBonus();renderHead();renderHome();renderShop();renderLog();if(!$('settings').contains(document.activeElement))renderSettings();renderData();checkLong();checkFree()}

/* ---------- 作業タイマーが長く動いたときの確認 ---------- */
const HOUR=36e5;
const longH=()=>Math.max(0,+cfg().longRunH||0);
const longFrom=r=>r.ackAt||r.start;
const longDue=now=>{const r=S.run,h=longH();return !!(r&&r.type==='work'&&h>0&&now-longFrom(r)>=h*HOUR)};
const localDT=t=>{const d=new Date(t);return dstr(t)+'T'+pad(d.getHours())+':'+pad(d.getMinutes())};
const parseDT=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]).getTime():NaN};
const when=(t,now)=>{const d=new Date(t);return (dstr(t)===dstr(now)?'':(d.getMonth()+1)+'月'+d.getDate()+'日 ')+hm(t)};
function updateLong(){
  const r=S.run;if(!r)return;const now=Date.now(),c=catOf(r.cat);
  $('lrText').textContent=when(r.start,now)+'から「'+(c?c.name:'作業')+'」のタイマーが動いていて、'+fmt((now-r.start)/MIN)+'になりました。止め忘れていませんか？';
  const t=parseDT($('lrEnd').value);
  $('lrNote').textContent=t>r.start&&t<=now?'この時刻で記録すると '+fmt((t-r.start)/MIN)+'の作業で +'+fmt(workPts(r.cat,r.start,t,r.ticket)):'始めた時刻（'+when(r.start,now)+'）から今までの間で選んでください';
}
function checkLong(){
  const dlg=$('longRun'),now=Date.now();
  if(dlg.open){if(longDue(now))updateLong();else dlg.close();return}
  if(document.hidden||!longDue(now)||$('importDlg').open||$('guide').open||$('fixEnd').open||$('freeEnd').open)return;
  const r=S.run;closeSheet();
  const inp=$('lrEnd');inp.min=localDT(r.start+MIN);inp.max=localDT(now);
  inp.value=localDT(Math.min(now,longFrom(r)+longH()*HOUR));
  updateLong();dlg.showModal();
}
$('longRun').addEventListener('cancel',e=>e.preventDefault());
$('lrEnd').addEventListener('input',updateLong);
$('lrForm').addEventListener('submit',e=>{
  e.preventDefault();const r=S.run;if(!r)return;
  const t=parseDT($('lrEnd').value),now=Date.now();
  if(!(t>r.start)||t>now+MIN){toast('始めた時刻から今までの間で選んでください');return}
  $('longRun').close();stopRun(t);
});

/* ---------- 終わった時刻を直す（作業も自由時間も） ---------- */
/* 自由時間で使い切っていたら、使い切った時刻を最初の候補にする */
const zeroAt=now=>{const r=S.run;if(!r||r.type!=='free')return null;if(r.use){const end=itemEnd(r);return end<now?Math.max(r.start+MIN,end):null}const o=book(now).legacy;return o>0?Math.max(r.start+MIN,now-o*MIN):null};
/* 入力欄は分までしか持てないので、最初の候補のままなら秒まで正確な時刻を使う */
let feDef=null;
const fixTime=()=>{const v=$('feEnd').value;return feDef&&v===feDef.v?feDef.t:parseDT(v)};
function updateFix(){
  const r=S.run;if(!r)return;const now=Date.now(),t=fixTime();
  const c=r.type==='work'?catOf(r.cat):null,name=r.type==='work'?(c?c.name:'作業'):r.use?r.name:'自由時間';
  $('feText').textContent='「'+name+'」を '+when(r.start,now)+' に始めました（いまで'+fmt((now-r.start)/MIN)+'）。実際に終わった時刻を選んでください。';
  let note;
  if(!(t>r.start)||t>now+MIN)note='始めた時刻（'+when(r.start,now)+'）から今までの間で選んでください';
  else{const m=(Math.min(t,now)-r.start)/MIN;
    if(m<1)note='1分未満なので記録されません';
    else if(r.type==='work')note='この時刻で記録すると '+fmt(m)+'の作業で +'+fmt(workPts(r.cat,r.start,Math.min(t,now),r.ticket));
    else if(r.use){const over=Math.max(0,m-r.left);
      note='この時刻で記録すると '+fmt(m)+'使ったことになります'+(over>=1?'。超えた'+fmt(over)+'は借入になります':r.left-m>=1?'。のこり'+fmt(r.left-m)+'は持ち物に戻ります':'')}
    else{const debt=Math.min(m,Math.max(0,m-book(0).base.wallet));note='この時刻で記録すると '+fmt(m)+'の自由時間で -'+fmt(m)+(debt>=1?'（うち'+fmt(debt)+'は借入）':'')}}
  $('feNote').textContent=note;
}
function openFix(){
  const r=S.run;if(!r)return;const now=Date.now(),inp=$('feEnd');
  const def=zeroAt(now)||now;feDef={v:localDT(def),t:def};
  inp.min=localDT(r.start+MIN);inp.max=localDT(now);inp.value=feDef.v;
  updateFix();$('fixEnd').showModal();inp.focus();
}
$('feEnd').addEventListener('input',updateFix);
$('feForm').addEventListener('submit',e=>{
  e.preventDefault();const r=S.run;if(!r)return;
  const t=fixTime(),now=Date.now();
  if(!(t>r.start)||t>now+MIN){toast('始めた時刻から今までの間で選んでください');return}
  $('fixEnd').close();stopRun(t);
});

/* ---------- 自由時間が終わったときのアラーム ---------- */
let actx=null,ringT=null;
/* 音はユーザーが触ったときにしか準備できないので、自由時間を始めるときなどに準備しておく */
function prepAlarm(askNotify){
  try{const C=window.AudioContext||window.webkitAudioContext;
    if(C&&!actx){try{actx=new C({latencyHint:'interactive'})}catch(e){actx=new C()}}
    /* iPhone では、アプリを裏に回すと 'interrupted' になる。'suspended' 以外も起こし直す */
    if(actx&&actx.state!=='running')actx.resume().catch(()=>{});
  }catch(e){console.warn(e)}
  if(askNotify)try{if(cfg().alarmOn&&'Notification' in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{})}catch(e){}
}
/* iPhone の Safari は、指を「離した」とき（touchend / click）でないと音を解禁しない。
   効果音用の <audio> をそのときに一度だけ解禁しておく（Web Audio はここでは触らない：
   Web Audio と <audio> を同時に動かすと、iPhone ではどちらかが黙ることがある） */
function unlockAudio(){unlockSnd()}
addEventListener('touchend',unlockAudio,true);
addEventListener('click',unlockAudio,true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&actx&&actx.state!=='running')actx.resume().catch(()=>{})});
/* 「買う」は指が触れた瞬間に音を出す（離したときの click まで待つと遅く感じる）。
   まだ音が解禁されていないとき（開いて最初のタップなど）は、click のときに鳴らす */
let coinAt=0;
addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('#rcOk');if(b&&!b.disabled&&cfg().soundOn&&playerOK&&SRC.coin){coinAt=Date.now();sfx('coin')}},true);
function beep(t,f){const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.4,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+0.26);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+0.3)}
/* ---------- 効果音（Web Audio で合成。音源ファイルは使わない） ---------- */
let sfxBus=null;
function bus(){if(!sfxBus){const c=actx.createDynamicsCompressor(),g=actx.createGain();g.gain.value=.55;g.connect(c).connect(actx.destination);sfxBus=g}return sfxBus}
function tone(t,f,d,type,v,f2){const o=actx.createOscillator(),g=actx.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v||.2,t+.008);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g).connect(bus());o.start(t);o.stop(t+d+.05)}
/* ドン：低いキックと短いノイズ */
function don(t,v){v=v||1;tone(t,170,.32,'sine',.9*v,42);
  const n=actx.createBufferSource(),len=Math.floor(actx.sampleRate*.12),b=actx.createBuffer(1,len,actx.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);
  const f=actx.createBiquadFilter(),g=actx.createGain();f.type='lowpass';f.frequency.value=2200;g.gain.value=.5*v;n.buffer=b;n.connect(f).connect(g).connect(bus());n.start(t)}
/* パー：ラッパっぽい和音（ノコギリ波2本を少しずらして、こもらせた音） */
function pah(t,fs,d,v){for(const fq of fs)for(const dt of [-4,4]){const o=actx.createOscillator(),g=actx.createGain(),lp=actx.createBiquadFilter();
  o.type='sawtooth';o.frequency.value=fq;o.detune.value=dt;lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(3800,t+.08);lp.frequency.exponentialRampToValueAtTime(1400,t+d);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime((v||.07),t+.03);g.gain.setValueAtTime(v||.07,t+d*.7);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  o.connect(lp).connect(g).connect(bus());o.start(t);o.stop(t+d+.05)}}
/* キラキラ */
function sparkle(t,n){const ps=[2093,2349,2637,3136,3520,4186];for(let i=0;i<n;i++)tone(t+i*.06,ps[Math.floor(Math.random()*ps.length)],.18,'triangle',.08)}
const C5=523.25,E5=659.25,G5=783.99,C6=1046.5,E6=1318.5,G6=1568;
const SFX={
  coin:t=>{tone(t,2637,.5,'square',.13);tone(t,1976,.06,'square',.1);tone(t+.05,3951,.35,'triangle',.06)},
  small:t=>{don(t,.7);tone(t+.12,G5,.1,'square',.12);tone(t+.22,C6,.35,'square',.12)},
  win:t=>{don(t);don(t+.18,.8);[C5,E5,G5].forEach((f,i)=>tone(t+.36+i*.08,f*2,.12,'square',.1));pah(t+.6,[C5,E5,G5,C6],.9);sparkle(t+.7,6)},
  big:t=>{don(t);don(t+.12,.7);don(t+.24,.8);don(t+.42,1.1);
    [C5,E5,G5,C6,E6,G6].forEach((f,i)=>tone(t+.62+i*.06,f,.12,'square',.09));
    pah(t+1,[C5,E5,G5,C6],.45);pah(t+1.5,[698.46,880,C6],.22);pah(t+1.75,[C5,E5,G5,C6,E6],1.5,.06);sparkle(t+1.1,14)}
};
/* ---------- 効果音は <audio> 要素で鳴らす ----------
   iPhone では Web Audio だと「再生中」の表示だけ出て無音になることがあるため。
   <audio> ならマナーモードでも鳴る。合成音は最初に一度だけ WAV に書き出しておく */
const END_SOUNDS=[['chest','宝箱が開く音','sounds/chest.mp3'],['pachinko','パチンコの当たり','sounds/pachinko.mp3'],['kakutei','確定演出','sounds/kakutei.wav'],['synth','アプリの音（ドン＋ファンファーレ）',null]];
/* iPhone は <audio> を同時に1つしか鳴らせず、別の <audio> を鳴らすと前のが止まる。
   音ごとに要素を作ると、解禁のための無音再生が本物の音を止めてしまい「鳴ったり鳴らなかったり」になるので、
   再生する要素は1つだけにして、鳴らす音（src）を差し替える */
const SRC={};let sndMsg='',player=null,playerOK=false,played=0;
function getPlayer(){
  if(player)return player;
  const el=player=new Audio();el.preload='auto';el.setAttribute('playsinline','');
  el.addEventListener('playing',()=>{if(!el.muted){sndMsg='ok';sndState()}});
  el.addEventListener('error',()=>{if(el.dataset.k&&el.dataset.k!=='silent'){sndMsg='load';sndState()}});
  return el;
}
function unlockSnd(){
  if(playerOK)return;const el=getPlayer(),n=played;
  if(!el.dataset.k){el.src=SRC.silent;el.dataset.k='silent'}
  el.muted=true;const p=el.play();
  const done=()=>{playerOK=true;if(played===n){try{el.pause()}catch(e){}}el.muted=false};
  if(p&&p.then)p.then(done,()=>{el.muted=false});else done();
}
function playSnd(k){
  const url=SRC[k];if(!url)return false;const el=getPlayer();played++;el.muted=false;
  if(el.dataset.k!==k){el.src=url;el.dataset.k=k}else{try{el.pause();el.currentTime=0}catch(e){}}
  const p=el.play();if(p&&p.then)p.then(()=>{playerOK=true},e=>{sndMsg=e&&e.name||'error';sndState()});
  return true;
}
function wav(buf){const d=buf.getChannelData(0),n=d.length,ab=new ArrayBuffer(44+n*2),v=new DataView(ab),sr=buf.sampleRate;
  const w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const x=Math.max(-1,Math.min(1,d[i]));v.setInt16(44+i*2,x<0?x*0x8000:x*0x7fff,true)}
  return ab}
const SYN_LEN={coin:.7,small:.9,win:2,big:3.8};
function renderSynth(){
  const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!O)return;
  for(const k in SYN_LEN){if(SRC[k])continue;
    const sr=44100,oc=new O(1,Math.ceil(sr*SYN_LEN[k]),sr),keep=actx,kb=sfxBus;
    actx=oc;sfxBus=null;try{SFX[k](0)}catch(e){console.warn(e)}finally{actx=keep;sfxBus=kb}
    new Promise((ok,ng)=>{oc.oncomplete=e=>ok(e.renderedBuffer);try{const r=oc.startRendering();if(r&&r.then)r.then(ok,ng)}catch(e){ng(e)}})
      .then(b=>{SRC[k]=URL.createObjectURL(new Blob([wav(b)],{type:'audio/wav'}))})
      .catch(e=>console.warn(e));
  }
}
function loadSounds(){
  SRC.silent=URL.createObjectURL(new Blob([wav({getChannelData:()=>new Float32Array(2205),sampleRate:22050})],{type:'audio/wav'}));
  /* ファイルは先に取っておく（Service Worker のキャッシュにも入る） */
  for(const [k,,url] of END_SOUNDS)if(url){SRC[k]=url;fetch(url).catch(()=>{})}
  renderSynth();
}
/* 合成音の書き出しが間に合わないときだけ、Web Audio でその場で鳴らす */
function liveSfx(name){prepAlarm();if(!actx)return;const go=()=>{try{SFX[name](actx.currentTime)}catch(e){console.warn(e)}};
  if(actx.state==='running')go();else actx.resume().then(go).catch(()=>{})}
function sfx(name){if(!cfg().soundOn)return;if(!playSnd(name))liveSfx(name)}
/* 作業のおわり：選んだ音を鳴らす。「アプリの音」なら稼いだ量で派手さを変える */
function endSound(pts,k){
  const s=cfg();if(!s.soundOn&&!k)return;
  k=k||s.endSound;const f=END_SOUNDS.find(x=>x[0]===k);
  if(f&&f[2]&&playSnd(k))return;
  const name=pts>=60?'big':pts>=15?'win':'small';
  if(!playSnd(name))liveSfx(name);
}
/* 設定の「試す」の下に、音の状態を出す（鳴らないときの手がかり） */
function sndState(){const el=$('sndState');if(!el)return;const sel=document.querySelector('[data-k=endSound]'),k=sel?sel.value:cfg().endSound;
  el.textContent=sndMsg==='load'?'音のファイルを読み込めませんでした。電波のある所で開き直してください。'
    :sndMsg==='NotAllowedError'?'まだ音を出す許可がありません。画面をもう一度タップしてから「試す」を押してください。'
    :sndMsg==='ok'?'鳴らしました。聞こえないときは、本体の横のボタンで音量を上げてください。'
    :sndMsg?'音を鳴らせませんでした（'+sndMsg+'）':''}
loadSounds();
/* バイブは、ページを開いてから一度でも画面に触れていないと使えない */
const canVib=()=>!!navigator.vibrate&&(!navigator.userActivation||navigator.userActivation.hasBeenActive);
function ring(){
  stopRing();const until=Date.now()+60000;
  const once=()=>{
    if(Date.now()>until){stopRing();return}
    try{if(actx&&actx.state==='running'){const t=actx.currentTime+0.05;beep(t,880);beep(t+0.32,880);beep(t+0.64,1175)}}catch(e){}
    try{if(canVib())navigator.vibrate([300,150,300,150,600])}catch(e){}
  };
  once();ringT=setInterval(once,1800);
}
function stopRing(){clearInterval(ringT);ringT=null;try{if(canVib())navigator.vibrate(0)}catch(e){}}
async function notifyFreeEnd(r){
  try{if(!('Notification' in window)||Notification.permission!=='granted')return;
    const opt={body:(r&&r.use?r.name+'の時間です。続けると超えた分は借入になります。':'ここから先は借入になります。')+'アプリを開いて「おわり」を押してください。',tag:'timebank-free',renotify:true,icon:'icons/icon-192.png',badge:'icons/icon-192.png',vibrate:[300,150,300,150,600]};
    const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
    if(reg)await reg.showNotification('自由時間が終わりました',opt);else new Notification('自由時間が終わりました',opt);
  }catch(e){console.warn(e)}
}
function updateFreeEnd(){
  const r=S.run;if(!r)return;const now=Date.now(),bk=book(now),cap=loanCap();
  if(r.use){const over=overMin(r,now),d=$('fdDebt');
    $('fdText').textContent='「'+r.name+'」（'+fmt(r.left)+'）が '+when(itemEnd(r),now)+' に終わりました。続けると、超えた分は借入になります（借りられる上限 '+fmt(cap)+'）。';
    d.textContent='いまのオーバー：'+(over<1?'1分未満':fmt(over))+'・借入 '+fmt(bk.loan)+(bk.loan>cap?'（上限超え）':'');d.classList.toggle('neg',over>=1);
    $('fdKeep').textContent='借りて続ける';return}
  $('fdKeep').textContent='借りて続ける';
  $('fdText').textContent=when(r.start,now)+'から使っていた自由時間が、'+when(Math.max(r.start,now-bk.legacy*MIN),now)+'にお財布のぶんを使い切りました。続けると借入になり、あとで作業して返すことになります。';
  const d=$('fdDebt');d.textContent=bk.legacy>0?'いまの借入：'+fmt(bk.loan):'いまの残り：0分';d.classList.toggle('neg',bk.legacy>0);
}
function checkFree(){
  const r=S.run,dlg=$('freeEnd'),now=Date.now();
  if(dlg.open){if(r&&r.type==='free')updateFreeEnd();else dlg.close();return}
  if(!r||r.type!=='free'||r.alarmed)return;
  let over;if(r.use){if((now-r.start)/MIN<r.left)return;over=overMin(r,now)}else{const bk=book(now);if(bk.wallet>0)return;over=bk.legacy}
  write('run',{...r,alarmed:true});
  const late=over>3;/* 使い切ってから3分以上たって気づいた（アプリを閉じていた）ときは鳴らさない */
  if(!late){if(cfg().alarmOn)ring();if(document.hidden)notifyFreeEnd(r)}
  for(const id of ['guide','fixEnd','longRun'])if($(id).open)$(id).close();
  closeSheet();updateFreeEnd();dlg.showModal();
}
$('freeEnd').addEventListener('close',stopRing);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ringT&&!$('freeEnd').open)stopRing()});

/* ---------- 書き出し・読み込み ---------- */
const isNum=v=>typeof v==='number'&&isFinite(v);
const isColor=v=>typeof v==='string'&&/^#[0-9a-f]{3,8}$/i.test(v);
function cleanSettings(st){
  if(!st||typeof st!=='object'||Array.isArray(st))return null;
  const o={};
  for(const k of Object.keys(DEF)){
    const v=st[k],d=DEF[k];
    if(k==='cats'){if(Array.isArray(v)){const a=v.filter(c=>c&&typeof c.id==='string'&&typeof c.name==='string'&&isNum(c.rate)).map(c=>({id:c.id,name:c.name.slice(0,20),rate:Math.max(0,Math.min(5,c.rate)),color:isColor(c.color)?c.color:'#888'}));if(a.length)o.cats=a}}
    else if(k==='shop'){if(Array.isArray(v))o.shop=v.filter(i=>i&&typeof i.id==='string'&&typeof i.name==='string'&&isNum(i.cost)).map(i=>({id:i.id,name:i.name.slice(0,30),cost:Math.max(1,Math.round(i.cost))}))}
    else if(k==='startDate'){if(typeof v==='string')o.startDate=v}
    else if(typeof v===typeof d&&(typeof v!=='number'||isFinite(v)))o[k]=v;
  }
  return o;
}
function cleanLog(l){
  if(!l||typeof l!=='object'||typeof l.id!=='string'||!l.id)return null;
  if(!['work','free','bonus','buy','repay'].includes(l.type)||!isNum(l.start)||!isNum(l.end)||!isNum(l.pts))return null;
  const o={...l,kind:'log'};
  for(const k of ['min','fever','streak','sale','debt','dur','used','over','repay','amt'])if(k in o&&!isNum(o[k]))delete o[k];
  if(!isNum(o.min))o.min=0;
  if('feverAt' in o&&!isNum(o.feverAt))delete o.feverAt;
  if('color' in o&&!isColor(o.color))o.color='#888';
  for(const k of ['name','catName','memo','cat','item','use','shopId'])if(k in o&&typeof o[k]!=='string')delete o[k];
  return o;
}
/* 書き出したファイル（{app:'timebank',data:{…}}）と、localStorage の中身そのままの形の両方を受け付ける */
function parseImport(raw){
  const src=raw&&raw.app==='timebank'&&raw.data?raw.data:raw;
  if(!src||!Array.isArray(src.logs))return null;
  const logs=[],seen=new Set();let bad=0;
  for(const l of src.logs){const o=cleanLog(l);if(o&&!seen.has(o.id)){seen.add(o.id);logs.push(o)}else bad++}
  return {settings:cleanSettings(src.settings),logs,bad};
}
function exportData(){
  const now=Date.now();
  const body={app:'timebank',format:1,exportedAt:new Date(now).toISOString(),data:{settings:S.settings,logs:S.logs}};
  const url=URL.createObjectURL(new Blob([JSON.stringify(body,null,1)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='timebank-'+dstr(now)+'.json';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  setMeta({lastExport:now});renderData();toast('書き出しました（記録 '+S.logs.length+'件）');
}
let pendingImport=null;
async function pickedFile(file){
  if(!file)return;
  let raw;try{raw=JSON.parse(await file.text())}catch(e){toast('ファイルを読めませんでした（JSONではないようです）');return}
  const p=parseImport(raw);
  if(!p){toast('「時間の貯金」のデータではないようです');return}
  pendingImport=p;
  const ids=new Set(S.logs.map(l=>l.id)),fresh=p.logs.filter(l=>!ids.has(l.id)).length;
  const ends=p.logs.map(l=>l.end).sort((a,b)=>a-b);
  const span=ends.length?'（'+dstr(ends[0])+' 〜 '+dstr(ends[ends.length-1])+'）':'';
  $('imText').textContent='「'+file.name+'」の中身：記録 '+p.logs.length+'件'+span+(p.settings?'・設定':'')+'。この端末にない記録は'+fresh+'件です'+(p.bad?'（形のおかしい記録'+p.bad+'件は飛ばします）':'')+'。いまこの端末には記録が'+S.logs.length+'件あります。';
  $('importDlg').showModal();
}
function applyImport(how){
  const p=pendingImport;pendingImport=null;$('importDlg').close();if(!p)return;
  const backed=writeJSON(LS_BACKUP,{at:Date.now(),state:S});
  if(how==='replace')S={settings:p.settings,run:S.run,logs:p.logs};
  else{const ids=new Set(S.logs.map(l=>l.id));S={settings:S.settings||p.settings,run:S.run,logs:[...S.logs,...p.logs.filter(l=>!ids.has(l.id))]}}
  save();render();renderSettings();
  toast((how==='replace'?'置き換えました':'合わせました')+'（記録 '+S.logs.length+'件）'+(backed?'':'。元に戻すための控えは作れませんでした'));
}
function undoImport(){
  const b=readJSON(LS_BACKUP);if(!b||!b.state||!Array.isArray(b.state.logs))return;
  S={settings:b.state.settings||null,run:S.run,logs:b.state.logs};
  localStorage.removeItem(LS_BACKUP);save();render();renderSettings();toast('読み込む前のデータに戻しました');
}
function renderData(){
  const m=meta(),now=Date.now(),b=readJSON(LS_BACKUP);
  const days=m.lastExport?Math.floor((parseD(dstr(now))-parseD(dstr(m.lastExport)))/DAY):null;
  const el=$('dInfo');
  el.textContent='記録 '+S.logs.length+'件・'+(m.lastExport?'最後に書き出したのは '+dstr(m.lastExport)+(days?'（'+days+'日前）':'（今日）'):'まだ一度も書き出していません');
  el.classList.toggle('warn',S.logs.length>0&&(days===null||days>=14));
  const u=$('undoImport');u.hidden=!(b&&b.state);
  if(b&&b.at)u.textContent='読み込む前のデータに戻す（'+dstr(b.at)+' '+hm(b.at)+'の状態）';
}
$('importFile').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';pickedFile(f)});
$('importDlg').addEventListener('close',()=>{pendingImport=null});

/* ---------- 使い方（初めての人向けの説明） ---------- */
let gPage=0,installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if($('guide').open)renderGuide()});
addEventListener('appinstalled',()=>{installEvt=null;if($('guide').open)renderGuide()});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=()=>/Android/.test(navigator.userAgent);
const exRow=(l,r,sub)=>`<div><span>${l}${sub?`<small>${sub}</small>`:''}</span><span class="num">${r}</span></div>`;
const exItem=(ic,t,d)=>`<div>${SV(ICON[ic])}<span><b>${t}</b><small>${d}</small></span></div>`;
function installHtml(){
  if(standalone())return '<p>いまはホーム画面から開いています。このまま使えます。</p>';
  if(isIOS())return '<p>Safari の<b>共有ボタン</b>（四角から上向きの矢印）→<b>「ホーム画面に追加」</b>を押すと、アプリのように使えます。追加したあとは<b>ホーム画面のアイコンから</b>開いてください（Safari で開いたときとは記録が別になります）。</p>';
  if(installEvt)return '<p>ホーム画面に追加すると、アプリのように開けて、電波がなくても使えます。</p><button class="g-inst" id="gInstall">ホーム画面に追加する</button>';
  if(isAndroid())return '<p>Chrome の<b>メニュー（︙）</b>→<b>「ホーム画面に追加」</b>または<b>「アプリをインストール」</b>で、アプリのように使えます。</p>';
  return '<p>パソコンでは、アドレスバーの右にあるインストールボタンからアプリとして入れられます。スマホで使うときは、このページをスマホで開いてください。</p>';
}
const PAGES=[
  ()=>{const c=cfg().cats[0];return{ic:'clock',bg:'var(--red)',t:'「時間の貯金」へようこそ',
    b:'<p>勉強や作業をした時間を<b>貯金</b>して、その分だけ<b>自由時間</b>として使うアプリです。がんばった分だけ、気持ちよく休めます。</p>'+
      `<div class="g-ex">${exRow(esc(c?c.name:'作業')+'を1時間すると','自由時間 +'+esc(fmt(60*(c?c.rate:1))))}</div>`}},
  ()=>({ic:'clock',bg:'#13997a',t:'作業したら、貯まる',
    b:'<p>ホームの作業ボタン（「勉強」など）を押すとタイマーが動きます。終わったら<b>「おわり」</b>を押してください。アプリを閉じてもタイマーは止まりません。</p>'+
      `<div class="g-ex">${cfg().cats.map(c=>exRow(`<i style="background:${esc(c.color)}"></i>${esc(c.name)} 1時間`,'+'+esc(fmt(60*c.rate)))).join('')}</div>`+
      '<p class="note" style="margin-top:8px">作業の種類ごとに貯まり方が違います。名前や貯まり方は「設定」で変えられます。</p>'}),
  ()=>({ic:'play',bg:'var(--avail)',t:'遊ぶときは、ごほうびを買って使う',
    b:'<p>貯めた時間で、ショップの<b>ごほうび</b>（「ゲーム1時間」など）を買います。買ったものはホームの<b>「ごほうびを使う」</b>に入るので、遊ぶときに押してください。</p>'+
      `<div class="g-ex">${exRow('「ゲーム1時間」を20時に使うと','21:00まで')}</div>`+
      '<p style="margin-top:12px">時間になると<b>アラーム</b>が鳴ります。途中でやめたら、残りは持ち物に戻ります。</p>'}),
  ()=>{const s=cfg();return{ic:'tag',bg:'#e0301e',t:'はみ出したら「借入」、がんばるとレベルアップ',
    b:'<p>ごほうびの時間を超えて遊んだ分は、お財布とは別の<b>借入</b>になります。作業で貯めた分の'+esc(s.repayPct)+'%が自動で返済に回り、残りはお財布へ。<b>完済するとボーナス +'+esc(fmt(s.payoffBonus))+'</b>！</p>'+
      `<div class="g-ex">${exRow('Lv.1 で借りられる上限',esc(fmt(loanCap(1))))}${exRow('レベルが1上がるごとに','+'+esc(fmt(s.loanPerLv)))}</div>`+
      '<p style="margin-top:12px">作業を続けるとレベルが上がり、借りられる上限も増えます。上限を超えると、返すまでショップで買えなくなります。</p>'}},
  ()=>{const s=cfg();return{ic:'gift',bg:'#7a55e0',t:'続けたくなるおまけ',
    b:`<div class="g-ex list">${exItem('sun','ログインボーナス','1日1回、ホームで受け取ると +'+esc(fmt(s.bonus))+'。7日続けると割増チケットも')}${exItem('tag','タイムセール','日によって、どれかのごほうびやチケットが安くなります。安く買っても遊べる時間は同じ')}${exItem('flame','フィーバータイム','毎日どこかで30分、作業の稼ぎが'+esc(s.feverMult)+'倍に。いつ来るかはひみつ')}</div>`}},
  ()=>({ic:'clock',bg:'#f07a12',t:'付け忘れても大丈夫',
    b:'<p>タイマーを押し忘れたときは、<b>「記録」タブ</b>からあとで時間を入れられます。</p>'+
      '<p>止め忘れたときは、「おわり」の下の<b>「終わった時刻を直す」</b>で、実際に終わった時刻で記録できます。</p>'+
      (longH()>0?'<p>作業タイマーが'+esc(fmt(longH()*60))+'を超えると「止め忘れていませんか？」とお知らせします。</p>':'')}),
  ()=>({ic:'moon',bg:'#2f5bd3',t:'記録はこの端末の中だけ',
    b:'<p>登録やログインはいりません。記録は<b>この端末の中だけ</b>に保存され、ほかの人からは見えません。機種変更するときは「設定 → データ」で書き出してください。</p>'+installHtml()})
];
function renderGuide(){
  const p=PAGES[gPage](),n=PAGES.length;
  $('gBody').innerHTML=`<div class="g-ill" style="background:${p.bg}">${SV(ICON[p.ic])}</div><h3 id="gTitle">${p.t}</h3>${p.b}`;
  $('gStep').textContent=(gPage+1)+' / '+n;
  $('gDots').innerHTML=PAGES.map((_,i)=>`<i class="${i===gPage?'on':''}"></i>`).join('');
  $('gPrev').style.visibility=gPage?'visible':'hidden';
  $('gNext').textContent=gPage===n-1?'はじめる':'つぎへ';
}
function openGuide(){if($('longRun').open||$('importDlg').open)return;closeSheet();gPage=0;renderGuide();$('guide').showModal();$('gNext').focus()}
function moveGuide(d){const n=gPage+d;if(n<0)return;if(n>=PAGES.length){$('guide').close();return}gPage=n;renderGuide()}
$('guide').addEventListener('close',()=>{setMeta({guideSeen:Date.now()});checkLong()});
$('guide').addEventListener('keydown',e=>{if(e.key==='ArrowRight')moveGuide(1);else if(e.key==='ArrowLeft')moveGuide(-1)});
{let sx=null;const g=$('gBody');
  g.addEventListener('pointerdown',e=>{sx=e.clientX});
  g.addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>50)moveGuide(dx<0?1:-1)});
  g.addEventListener('pointercancel',()=>{sx=null})}
async function installApp(){const e=installEvt;if(!e)return;installEvt=null;try{await e.prompt();const r=await e.userChoice;if(r&&r.outcome==='accepted')toast('ホーム画面に追加しました')}catch(err){console.warn(err)}renderGuide()}

/* ---------- タブ ---------- */
const TABS=['home','shop','log','settings'];
function show(){
  let t=location.hash.slice(1);if(!TABS.includes(t))t='home';
  for(const x of TABS)$(x).classList.toggle('on',x===t);
  document.querySelectorAll('nav a').forEach(a=>{if(a.dataset.t===t)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
}
addEventListener('hashchange',()=>{show();window.scrollTo({top:0})});

/* ---------- イベント ---------- */
document.addEventListener('click',e=>{
  if(e.target.id==='veil'){closeSheet();return}
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='bonusBtn')claimBonus();
  else if(b.dataset.cat){if(!S.run)startRun('work',b.dataset.cat)}
  else if(b.dataset.use){if(!S.run)startRun('free',null,b.dataset.use)}
  else if(b.id==='rStop')stopRun();
  else if(b.id==='rCancel')twoTap(b,()=>{write('run',null);toast('取り消しました（記録されません）')},'本当に取り消す');
  else if(b.dataset.buy)openSheet(b.dataset.buy);
  else if(b.id==='rcOk'){const k=sheetKey;closeSheet();if(k)buy(k)}
  else if(b.id==='rcCancel')closeSheet();
  else if(b.dataset.del)twoTap(b,()=>{write(b.dataset.del,null);toast('削除しました')},'本当に削除');
  else if(b.id==='addCat'){saveSet(s=>s.cats.push({id:'c'+Date.now().toString(36),name:'新しい作業',rate:1,color:PALETTE[s.cats.length%PALETTE.length]}));renderSettings()}
  else if(b.dataset.rmcat){if(cfg().cats.length<=1){toast('種類は1つ以上必要です');return}twoTap(b,()=>{saveSet(s=>s.cats.splice(+b.dataset.rmcat,1));renderSettings()},'本当に削除')}
  else if(b.id==='addShop'){saveSet(s=>s.shop.push({id:'s'+Date.now().toString(36),name:'新しい商品',cost:30}));renderSettings()}
  else if(b.dataset.rmshop)twoTap(b,()=>{saveSet(s=>s.shop.splice(+b.dataset.rmshop,1));renderSettings()},'本当に削除');
  else if(b.id==='lrKeep'){$('longRun').close();if(S.run)write('run',{...S.run,ackAt:Date.now()});toast(fmt(longH()*60)+'後にまた確認します')}
  else if(b.id==='lrStop'){$('longRun').close();stopRun()}
  else if(b.id==='exportBtn')exportData();
  else if(b.id==='importBtn')$('importFile').click();
  else if(b.id==='imMerge')applyImport('merge');
  else if(b.id==='imReplace')twoTap(b,()=>applyImport('replace'),'本当に置き換える');
  else if(b.id==='imCancel')$('importDlg').close();
  else if(b.id==='undoImport')twoTap(b,undoImport,'本当に戻す');
  else if(b.id==='helpBtn')openGuide();
  else if(b.id==='rFix')openFix();
  else if(b.id==='feCancel')$('fixEnd').close();
  else if(b.id==='fdStop'){$('freeEnd').close();stopRun()}
  else if(b.id==='fdKeep'){$('freeEnd').close();toast('続けます。超えた分は借入になり、作業をすると返せます')}
  else if(b.id==='fdFix'){$('freeEnd').close();openFix()}
  else if(b.id==='repayBtn')repayNow();
  else if(b.id==='sndTry'){const v=document.querySelector('[data-k=endSound]');sndMsg='';sndState();endSound(60,v?v.value:null)}
  else if(b.id==='yayOk')$('yay').close();
  else if(b.id==='gSkip')$('guide').close();
  else if(b.id==='gPrev')moveGuide(-1);
  else if(b.id==='gNext')moveGuide(1);
  else if(b.id==='gInstall')installApp();
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetKey)closeSheet()});
$('settings').addEventListener('change',e=>{
  const el=e.target,k=el.dataset.k;if(!k)return;
  let v=el.type==='checkbox'?el.checked:el.type==='number'?+el.value:el.value.trim();
  if(el.type==='number'&&(!isFinite(v)||el.value===''))return;
  saveSet(s=>{const p=k.split('.');
    if(p[0]==='cat'){const c=s.cats[+p[1]];if(!c)return;if(p[2]==='name')c.name=(v||c.name).slice(0,20);else c.rate=Math.max(0,Math.min(5,v))}
    else if(p[0]==='shop'){const it=s.shop[+p[1]];if(!it)return;if(p[2]==='name')it.name=(v||it.name).slice(0,30);else it.cost=Math.max(1,Math.round(v))}
    else if(k==='longRunH')s[k]=Math.max(0,Math.min(24,v));
    else if(k==='repayPct')s[k]=Math.max(10,Math.min(100,Math.round(v)));
    else if(k==='loanBase'||k==='loanPerLv'||k==='payoffBonus')s[k]=Math.max(0,Math.min(1000,Math.round(v)));
    else s[k]=v});
});
$('mType').addEventListener('change',()=>{$('mCat').disabled=$('mType').value!=='work'});
$('mForm').addEventListener('submit',e=>{
  e.preventDefault();const t=$('mType').value,m=Math.round(+$('mMin').value);if(!(m>0))return;
  const today=dstr(Date.now()),ds=$('mDate').value||today;const end=ds>=today?Date.now():parseD(ds)+20*36e5;const start=end-m*MIN;
  ensureSettings();const id=uid();let o;
  if(t==='work'){const c=catOf($('mCat').value);o={kind:'log',id,type:'work',cat:c?c.id:null,catName:c?c.name:'作業',color:c?c.color:'#888',start,end,min:m,fever:0,ticket:false,pts:Math.round(m*(c?c.rate:1)),manual:true}}
  else o={kind:'log',id,type:'free',start,end,min:m,pts:-m,manual:true};
  const memo=$('mMemo').value.trim();if(memo)o.memo=memo.slice(0,60);
  const prev=snap();if(o.type==='work'&&o.pts>0){const rp=repayOf(o.pts,prev.loan);if(rp>0)o.repay=rp}
  write(id,o);$('mMin').value='';$('mMemo').value='';if(!(o.type==='work'&&afterEarn(prev)))toast('記録しました'+(o.repay?'（うち'+fmt(o.repay)+'は返済）':''));
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});

/* ---------- 起動 ---------- */
load();
$('mDate').value=dstr(Date.now());$('mDate').max=dstr(Date.now());
setMode();show();render();askPersist();
if(!meta().guideSeen)openGuide();
setInterval(()=>{renderHead();tickRun();checkLong();checkFree()},1000);
setInterval(()=>{if(!sheetKey)renderShop();if(!document.activeElement||!$('log').contains(document.activeElement))renderLog()},30000);

/* ---------- オフライン対応（Service Worker） ---------- */
if('serviceWorker' in navigator&&location.protocol!=='file:')addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e))});
})();
