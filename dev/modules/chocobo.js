{
// Chocobo: buy an egg, feed and train it, race for Chocobucks, ride it for faster walking.
// Save: S.choco = {has,name,color,stats:{spd,sta,dis},energy,mood,races,wins,tickets,ride,fedAt,trainAt,eAt}
const CH_NAMES=['Bobo','Pecky','Kweh','Gysahl','Mimi','Puff','Choco','Fluffy','Dorsa','Kupo','Sunny','Tilly','Sprout','Wing','Ruby'];
const CH_COL={yellow:'#ffd23f',black:'#2b2b38',blue:'#4a90ff',red:'#e04848',green:'#4fc46a',white:'#f2f2f2'};
const CH_ORDER=['yellow','black','blue','red','green','white'];
const CH_RARE=['black','blue','red','green','white'];
const CH_NPC_COL=['#c8c8d8','#d08a4a','#9070d0','#66b06a','#d07090'];
const CH_NPC_NAME=['Gysahl','Kupo','Ruby','Sprout','Dorsa'];
const CH_ANIM=3600;
const CH_STATS=['spd','sta','dis'];
const chDef=()=>({has:false,name:'',color:'yellow',stats:{spd:1,sta:1,dis:1},energy:100,mood:50,races:0,wins:0,tickets:0,ride:true,fedAt:0,trainAt:0,eAt:0});
const chPickOf=a=>a[Math.floor(Math.random()*a.length)];
let chMsg='',anim=null,animRaf=0;

function chInit(){
 const d=chDef();
 const c=S.choco=S.choco||{};
 for(const k in d){if(c[k]===undefined||c[k]===null)c[k]=d[k]}
 c.stats=c.stats||{};
 for(const k of CH_STATS)if(typeof c.stats[k]!=='number')c.stats[k]=1;
}
modOn('init',chInit);

// energy regenerates +1 per real minute, computed from timestamps (no timers)
function chRegen(){
 const c=S.choco,now=Date.now();
 if(!c.eAt||c.energy>=100){c.eAt=now;if(c.energy>100)c.energy=100;return}
 const m=Math.floor((now-c.eAt)/60000);
 if(m>0){c.energy=Math.min(100,c.energy+m);c.eAt+=m*60000}
}

// riding: faster auto-walk on normal stages only
const chMul=()=>{const c=S.choco;return c&&c.has&&c.ride?1+Math.min(.25,c.stats.spd*.004+.05):1};
modOn('march',v=>{if(!G||G.ev||G.dyn||G.tower)return v;return v*chMul()});

function chEgg(){
 const c=S.choco,cost=gp(800);
 if(c.has||S.gold<cost)return false;
 S.gold-=cost;
 c.has=true;c.name=chPickOf(CH_NAMES);
 c.color=Math.random()<.7?'yellow':chPickOf(CH_RARE);
 c.stats={spd:1,sta:1,dis:1};c.energy=100;c.mood=50;c.eAt=Date.now();c.fedAt=0;c.trainAt=0;
 chMsg=c.name+' hatched! A '+c.color+' chocobo.';
 sfx('win');
 return true;
}

function chFeed(){
 chRegen();
 const c=S.choco,cost=gp(40);
 if(!c.has||S.gold<cost)return false;
 S.gold-=cost;
 c.energy=Math.min(100,c.energy+25);c.mood=Math.min(100,c.mood+5);c.fedAt=Date.now();
 chMsg='Fed! +25 energy, +5 mood.';
 sfx('coin');
 return true;
}

function chTrain(k){
 chRegen();
 const c=S.choco,cost=gp(60);
 if(!c.has||c.energy<20||S.gold<cost||c.stats[k]>=60)return false;
 S.gold-=cost;c.energy-=20;c.trainAt=Date.now();
 const ch=1/(1+c.stats[k]/10);
 if(Math.random()<ch){c.stats[k]++;chMsg=k.toUpperCase()+' rose to '+c.stats[k]+'!'}
 else chMsg='No gain. '+k.toUpperCase()+' stays at '+c.stats[k]+'.';
 return true;
}

// race score: same formula for the player and the NPC birds
const chScore=(spd,sta,dis,mood)=>spd*(1+Math.random()*.3)+sta*.6*(1+Math.random()*.3)+dis*.4*(1+Math.random()*.6)+mood/200;

// simulate the whole race up front; the canvas only plays the result back
function chRace(){
 chRegen();
 const c=S.choco,fee=gp(30);
 if(!c.has||c.energy<30||S.gold<fee)return null;
 S.gold-=fee;c.energy-=30;
 // NPC birds track your average stat (so training keeps you in the hunt) plus a slow race-count drift
 const avg=(c.stats.spd+c.stats.sta+c.stats.dis)/3,b=avg+c.races*.005;
 const ents=[{name:c.name,col:CH_COL[c.color]||CH_COL.yellow,me:true,score:chScore(c.stats.spd,c.stats.sta,c.stats.dis,c.mood)}];
 for(let i=0;i<5;i++){
  const j=()=>b*(.85+Math.random()*.3);
  ents.push({name:CH_NPC_NAME[i],col:CH_NPC_COL[i],me:false,score:chScore(j(),j(),j(),50)});
 }
 ents.sort((p,q)=>q.score-p.score);
 ents.forEach((e,k)=>{e.rank=k});
 const lanes=[0,1,2,3,4,5].sort(()=>Math.random()-.5);
 ents.forEach((e,i)=>{e.lane=lanes[i]});
 const place=ents.findIndex(e=>e.me)+1;
 c.races++;
 let tk=0,g=0;
 if(place<=3){tk=[5,3,1][place-1];g=gp([120,60,25][place-1]);c.tickets+=tk;S.gold+=g}
 if(place===1)c.wins++;
 modFire('raceRun');
 if(place<=3)modFire('raceWin',place);
 sfx(place===1?'win':'coin');
 return {place,ents,tk,g};
}

// animation: finish time follows the placing, the frame is drawn on a 300x90 canvas at 2x
function chPaint(cv,t){
 const x=cv.getContext('2d');x.setTransform(2,0,0,2,0,0);x.imageSmoothingEnabled=false;
 const R=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};
 R(0,0,300,90,'#1c2a4a');
 for(let i=1;i<6;i++)R(0,i*15,300,1,'#33466e');
 for(let yy=0;yy<90;yy+=6){R(276,yy,3,3,'#f4f4f4');R(279,yy+3,3,3,'#f4f4f4')}
 const sec=t/1000;
 for(const e of anim.r.ents){
  const T=2.4+.22*e.rank,p=Math.min(1,sec/T);
  const bx=Math.round(6+p*262),by=e.lane*15+3+(p<1?Math.round(Math.sin(sec*18+e.lane)):0);
  const c=e.col;
  R(bx,by+3,7,4,c);R(bx+5,by,3,3,c);R(bx+8,by+1,2,1,'#ffa030');R(bx+6,by+1,1,1,'#000000');
  R(bx+1,by+7,1,2,'#ffa030');R(bx+4,by+7,1,2,'#ffa030');
  if(e.me)R(bx+2,by-2,3,1,'#ffffff');
 }
}
function chFrame(){
 animRaf=0;
 if(!anim)return;
 const cv=$('ch-race'),t=Math.min(CH_ANIM,performance.now()-anim.t0);
 if(cv)chPaint(cv,t);
 if(t>=CH_ANIM){if(!anim.done){anim.done=true;draw()}return}
 if(cv)animRaf=requestAnimationFrame(chFrame);
}
function chStart(r){anim={t0:performance.now(),r,done:false};chFrame()}

const chPage=()=>{
 chRegen();
 const c=S.choco,st=c.stats;
 let h=`<div class="wb"><b style="color:var(--acc)">CHOCOBO</b><small class="hint">Raise a chocobo, train it and race it for Chocobucks.</small></div>`;
 if(!c.has){
  h+=`<div class="it"><div>Buy an egg<small>It hatches on the spot · ${nf(gp(800))} G</small></div><button data-ch-egg="1" ${S.gold<gp(800)?'disabled':''}>BUY EGG</button></div>`;
  if(chMsg)h+=`<p class="hint">${esc(chMsg)}</p>`;
  return h;
 }
 const sw=CH_COL[c.color]||CH_COL.yellow;
 h+=`<div class="it"><div style="display:flex;gap:8px;align-items:center"><span style="display:inline-block;width:14px;height:14px;background:${sw};border:2px solid #000"></span><span>${esc(c.name)}<small>${cap(c.color)} · races ${c.races} · wins ${c.wins}</small></span></div></div>`;
 h+=`<div class="wb"><small>ENERGY ${c.energy}/100</small><small>MOOD ${c.mood}/100</small><small style="color:var(--acc)">TICKETS ${nf(c.tickets)} TK</small></div>`;
 h+=`<div class="it"><div>Feed<small>+25 energy, +5 mood · ${nf(gp(40))} G</small></div><button data-ch-feed="1" ${S.gold<gp(40)?'disabled':''}>FEED</button></div>`;
 for(const k of CH_STATS){
  const v=st[k];
  const chance=v>=60?'MAX':Math.round(100/(1+v/10))+'% chance';
  h+=`<div class="it"><div>${k.toUpperCase()} ${v}/60<small>${chance} · 20 energy · ${nf(gp(60))} G</small></div><button data-ch-tr="${k}" ${v>=60||c.energy<20||S.gold<gp(60)?'disabled':''}>TRAIN ${k.toUpperCase()}</button></div>`;
 }
 h+=`<div class="it"><div>Race<small>-30 energy · ${nf(gp(30))} G entry · 1st-3rd win TK and G</small></div><button data-ch-race="1" ${c.energy<30||S.gold<gp(30)?'disabled':''}>RACE</button></div>`;
 if(anim){
  h+=`<canvas id="ch-race" width="600" height="180" style="width:300px;height:90px;max-width:100%;image-rendering:pixelated;border:2px solid var(--acc);display:block;margin:6px 0"></canvas>`;
  if(anim.done){
   const r=anim.r,ord=['1st','2nd','3rd','4th','5th','6th'][r.place-1];
   h+=`<div class="wb"><b style="color:var(--acc)">${r.place<=3?ord+' place! +'+r.tk+' TK, +'+nf(r.g)+' G':ord+' place. No prize this time.'}</b></div>`;
  }else h+=`<p class="hint">Racing...</p>`;
 }
 const rideTxt=!c.has?'Riding: needs a chocobo':c.ride?'Riding: +'+((chMul()-1)*100).toFixed(1)+'% march on normal stages':'Riding: off';
 h+=`<div class="it"><div>${rideTxt}<small>Faster auto-walk. Not used in events, Dynamis or the tower.</small></div><button class="alt" data-ch-ride="1">${c.ride?'RIDE OFF':'RIDE ON'}</button></div>`;
 h+=`<div class="wb"><b style="color:var(--acc)">Ticket shop</b><small class="hint">Repaint costs 20 TK (cosmetic only).</small></div>`;
 h+=`<div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0">`;
 for(const k of CH_ORDER){if(k===c.color)continue;h+=`<button class="alt" data-ch-paint="${k}" ${c.tickets<20?'disabled':''}>${k.toUpperCase()}</button>`}
 h+=`</div>`;
 const cat=window.MJ_MOG&&window.MJ_MOG.catalog?window.MJ_MOG.catalog.filter(x=>x.tk):[];
 for(const it of cat){
  h+=`<div class="it"><div>${esc(it.n)}<small>Mog House piece · ${it.tk} TK</small></div><button data-ch-fur="${it.id}" ${c.tickets<it.tk?'disabled':''}>${it.tk} TK</button></div>`;
 }
 if(chMsg)h+=`<p class="hint">${esc(chMsg)}</p>`;
 return h;
};

const chBind=O=>{
 if(anim){cancelAnimationFrame(animRaf);animRaf=0;chFrame()}
 const act=f=>{f();save();draw()};
 O.querySelectorAll('[data-ch-egg]').forEach(b=>b.onclick=()=>act(()=>chEgg()));
 O.querySelectorAll('[data-ch-feed]').forEach(b=>b.onclick=()=>act(()=>chFeed()));
 O.querySelectorAll('[data-ch-tr]').forEach(b=>b.onclick=()=>act(()=>chTrain(b.dataset.chTr)));
 O.querySelectorAll('[data-ch-race]').forEach(b=>b.onclick=()=>act(()=>{
  const r=chRace();
  if(r)chStart(r);else chMsg='Need 30 energy and the entry fee.';
 }));
 O.querySelectorAll('[data-ch-ride]').forEach(b=>b.onclick=()=>act(()=>{S.choco.ride=!S.choco.ride}));
 O.querySelectorAll('[data-ch-paint]').forEach(b=>b.onclick=()=>act(()=>{
  const c=S.choco,k=b.dataset.chPaint;
  if(c.tickets>=20&&c.color!==k&&CH_COL[k]){c.tickets-=20;c.color=k;chMsg='Repainted '+k+'.'}
 }));
 O.querySelectorAll('[data-ch-fur]').forEach(b=>b.onclick=()=>act(()=>{
  const c=S.choco,it=window.MJ_MOG&&window.MJ_MOG.catalog?window.MJ_MOG.catalog.find(x=>x.id===b.dataset.chFur):null;
  if(!it||!it.tk||c.tickets<it.tk||!window.MJ_MOG)return;
  if(window.MJ_MOG.give(it.id)){c.tickets-=it.tk;chMsg='Got '+it.n+'.'}
 }));
};

modTab('choco','CHOCOBO',chPage,chBind);
// small handle for the test checks
window.MJ_CHOCO={egg:chEgg,feed:chFeed,train:chTrain,race:chRace,start:chStart,state:()=>S.choco};
}
