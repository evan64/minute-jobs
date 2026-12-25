{
/* ===== Besieged: beastman invasions (module: besieged) =====
   Save: S.bsg = {next, cur:null|{reg,start,end,goal,prog,foe}, won, lost, pts, shopTax, merc, imp}
   Everything is driven by timestamps (Date.now), checked in tick, init and when the page renders. */
const BSG_FOES=['Orcs','Quadav','Yagudo','Lamia','Undead Swarm'];
const BSG_GOAL=120,BSG_LEN=20*60000,BSG_TAX=30*60000,BSG_MIN=90,BSG_MAX=150;
const BSG_COST={potion:5,feather:8,elixir:25,refill:30,merc:40,imp:40};
const bsgRand=()=>(BSG_MIN+Math.floor(Math.random()*(BSG_MAX-BSG_MIN+1)))*60000;
const bsgFmt=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

function bsgB(){
 if(!S)return null;
 if(!S.bsg)S.bsg={next:Date.now()+30*60000};   // fresh save: first invasion in 30 minutes
 const b=S.bsg;
 if(typeof b.next!=='number')b.next=Date.now()+30*60000;
 if(b.cur!==null&&(!b.cur||!REG[b.cur.reg]))b.cur=null;
 b.won=b.won||0;b.lost=b.lost||0;b.pts=b.pts||0;b.shopTax=b.shopTax||0;b.merc=b.merc||0;b.imp=b.imp||0;
 if(b.cur===undefined)b.cur=null;
 return b}

function bsgActive(){const b=S&&S.bsg;return !!(b&&b.cur&&Date.now()<b.cur.end)}

// true while a normal stage in the invaded region is being fought
function bsgOn(){
 const b=S&&S.bsg;if(!b||!b.cur||!G||G.state!=='play'||G.ev||G.dyn||G.tower||!G.st)return false;
 return G.st.reg===b.cur.reg&&Date.now()<b.cur.end}

function bsgStart(now){
 const b=S.bsg,mx=Math.min(9,Math.floor((S.cleared||0)/5)),reg=Math.floor(Math.random()*(mx+1)),foe=pick(BSG_FOES);
 b.cur={reg,start:now,end:now+BSG_LEN,goal:BSG_GOAL,prog:0,foe};
 save();
 if(G)ban('BESIEGED: '+foe+' attack '+REG[reg].names[0],'#ff6a6a');
 if(G)rlog('bsg','rc','Besieged: '+foe+' in '+REG[reg].names[0]);
}

function bsgLose(now){
 const b=S.bsg;
 // nobody fought it (game closed, or never went there): the wave just passes, no penalty
 if(!b.cur.prog){b.cur=null;b.next=now+bsgRand();save();return}
 b.cur=null;b.lost++;b.shopTax=now+BSG_TAX;b.next=now+bsgRand();save();
 if(G){ban('BESIEGED: Defeat! Shops looted','#ff6a6a');rlog('bsg','rc','Besieged lost: shop prices +20% for 30 min')}
 modFire('besieged',false)}

function bsgWin(now){
 const b=S.bsg,c=b.cur;b.cur=null;b.won++;b.pts+=50+c.reg*10;
 const g=gp(1500);S.gold+=g;if(G)G.gold+=g;
 const gem={id:S.nid++,gem:pick(GEMPOOL),tier:Math.max(1,Math.min(S.cleared||0,49)+1+(S.cycle||0)*50)};S.gems.push(gem);
 b.next=now+bsgRand();save();
 if(G){ban('BESIEGED: Victory!','#7fe0c0');rlog('bsg','rc','Besieged won: +'+nf(g)+' gold, '+GEM[gem.gem].n+' materia');pop(GEM[gem.gem].n+' materia!',W/2,GY-62,GEM[gem.gem].c);sfx('win')}
 modFire('besieged',true)}

function bsgCheck(){
 const b=bsgB();if(!b)return;const now=Date.now();
 if(b.cur){if(now>=b.cur.end)bsgLose(now)}
 else if(now>=b.next)bsgStart(now)}

/* ---- hooks ---- */
modOn('init',()=>{bsgB();bsgCheck()});
modOn('tick',()=>bsgCheck());
modOn('foeDmg',(d,f,c)=>(typeof d==='number'&&bsgOn())?d*.85:d);
modOn('taken',(a,m,f)=>(typeof a==='number'&&f&&bsgOn())?a*1.15:a);
modOn('kill',f=>{
 if(!f||!bsgOn())return;const b=S.bsg,c=b.cur;
 c.prog+=f.kind===2?30:f.kind===1?10:1;
 if(c.prog>=c.goal)bsgWin(Date.now());else save()});
modOn('price',v=>{const b=S&&S.bsg;return(b&&Date.now()<b.shopTax&&typeof v==='number')?v*1.2:v});
modOn('gold',v=>{const b=S&&S.bsg;return(b&&Date.now()<b.merc&&typeof v==='number')?v*1.05:v});
modOn('xp',v=>{const b=S&&S.bsg;return(b&&Date.now()<b.imp&&typeof v==='number')?v*1.03:v});
modOn('render',()=>{
 if(typeof SIM!=='undefined'&&SIM)return;
 const b=S&&S.bsg;if(!b||!b.cur||!G)return;const c=b.cur,now=Date.now();if(now>=c.end)return;
 const y=G.bnr?GY+16:22;
 txt('BESIEGED: '+c.foe+' '+Math.floor(c.prog)+'/'+c.goal+' '+bsgFmt(c.end-now),W/2,y,'#ff5a5a',5)});

/* ---- LIFE page ---- */
function bsgPage(){
 const b=bsgB();bsgCheck();const now=Date.now(),c=b.cur,P=b.pts;
 const cons=S.cons||{};
 let head;
 if(c&&now<c.end){
  const pc=Math.min(100,100*c.prog/c.goal),reg=REG[c.reg],open=c.reg*5<=S.cleared;
  head=`<div class="wb"><b style="color:#ff7a7a">Invasion: ${esc(reg.names[0])}</b><small class="hint" style="display:block">${esc(c.foe)} · ${bsgFmt(c.end-now)} left</small></div>
  <div style="height:8px;margin:4px 0 6px;background:#1a1a40;border:1px solid #ff7a7a"><div style="height:100%;width:${pc}%;background:#e04848"></div></div>
  <p class="hint">Progress ${Math.floor(c.prog)}/${c.goal}. Kills on normal stages in this region give 1, elites 10, bosses 30. Besieged foes hit 15% harder and take 15% less damage from you.</p>
  <div class="it"><div>Go fight<small>${esc(STAGES[c.reg*5].name)} (stage ${c.reg*5+1})</small></div><button data-bsg-go="${c.reg*5}" ${open?'':'disabled'}>GO</button></div>`;
 }else{
  head=`<div class="wb"><b style="color:var(--acc)">No invasion</b><small class="hint" style="display:block">Next wave in about ${bsgFmt(Math.max(0,b.next-now))} (the timer refreshes when you open this page).</small></div>`;
 }
 const row=(name,desc,key,full)=>{const cost=BSG_COST[key];return `<div class="it"><div>${name}<small>${desc}</small></div><button data-bsg-buy="${key}" ${(P<cost||full)?'disabled':''}>BUY ${cost}</button></div>`};
 const pot=cons.potion||0,fea=cons.feather||0,eli=cons.elixir||0;
 return `${head}
 <div class="wb"><b style="color:var(--acc)">Record</b><small class="hint" style="display:block">Won ${b.won} · Lost ${b.lost} · Points <b style="color:var(--acc)">${nf(P)}</b></small></div>
 ${now<b.shopTax?`<p class="hint" style="color:#ff9a7a">Looted shops: prices +20% for ${bsgFmt(b.shopTax-now)}</p>`:''}
 <p class="hint">Win an invasion by killing ${BSG_GOAL} points of foes in its region before the timer runs out. Fight it and fail, and the shops are looted. Waves you never fight just pass.</p>
 <div class="wb"><b style="color:var(--acc)">Besieged shop</b><small class="hint" style="display:block">Refills respect the cap of 9.</small></div>
 ${row('Potion +1',`Have ${pot}/9`,'potion',pot>=9)}
 ${row('Feather +1',`Have ${fea}/9`,'feather',fea>=9)}
 ${row('Elixir +1',`Have ${eli}/9`,'elixir',eli>=9)}
 ${row('Refill all',`Potion, feather and elixir to 9`,'refill',pot>=9&&fea>=9&&eli>=9)}
 ${row('Mercenary Contract',`+5% gold for 60 min${now<b.merc?' (active '+bsgFmt(b.merc-now)+')':''}`,'merc',false)}
 ${row('Imperial Standing',`+3% xp for 60 min${now<b.imp?' (active '+bsgFmt(b.imp-now)+')':''}`,'imp',false)}`}

function bsgBind(O){
 O.querySelectorAll('[data-bsg-go]').forEach(x=>x.onclick=()=>{const si=+x.dataset.bsgGo;if(si<=S.cleared&&si<STAGES.length){if(G)toWorld();startRun(si)}});
 O.querySelectorAll('[data-bsg-buy]').forEach(x=>x.onclick=()=>{
  const k=x.dataset.bsgBuy,b=bsgB(),cost=BSG_COST[k],c=S.cons,now=Date.now();
  if(!cost||b.pts<cost)return;
  if(k==='potion'){if((c.potion||0)>=9)return;c.potion=(c.potion||0)+1}
  else if(k==='feather'){if((c.feather||0)>=9)return;c.feather=(c.feather||0)+1}
  else if(k==='elixir'){if((c.elixir||0)>=9)return;c.elixir=(c.elixir||0)+1}
  else if(k==='refill'){if((c.potion||0)>=9&&(c.feather||0)>=9&&(c.elixir||0)>=9)return;c.potion=9;c.feather=9;c.elixir=9}
  else if(k==='merc'){b.merc=Math.max(now,b.merc)+3600000}
  else if(k==='imp'){b.imp=Math.max(now,b.imp)+3600000}
  else return;
  b.pts-=cost;save();draw()})}

modTab('bsg','BESIEGE',bsgPage,bsgBind);
}
