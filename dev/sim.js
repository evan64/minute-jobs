// Loaded into the game scope by run.py via __T(...). Defines window.bsim and window.mkProfile.
window.bsim=function(run,secs){
  secs=secs||1500;
  try{startRun(run)}catch(e){return {err:'start: '+e.message}}
  if(!G)return {err:'no run started (locked or bad id?)'};
  if(typeof run==='string'&&run!=='dyn'&&run!=='tower'&&G.ev!==run)return {err:'event did not start: '+run};
  G.auto=true;G.paused=false;
  const name=(G.st&&G.st.name)||String(run),HP=G.mem.reduce((a,m)=>a+m.s.hp,0),P=power(),PL=powLv(),d0=G.d;
  let t=0,low=1,kos=0,big=0,wipes=0;const prev={},kod={};for(const m of G.mem){prev[m.id]=m.tk||0}
  const bossT={};
  while(t<secs){
    if(G.paused){G.paused=false}if(!G.auto&&G.state==='play'){G.auto=true}
    update(.05);t+=.05;if(!G)break;
    for(const m of G.mem){if(m.ko){if(!kod[m.id]){kod[m.id]=1;kos++}}else{kod[m.id]=0;low=Math.min(low,m.hp/m.s.hp)}const dd=(m.tk||0)-prev[m.id];if(dd>0)big=Math.max(big,dd/m.s.hp);prev[m.id]=m.tk||0}
    for(const e of G.ents)if(e.type==='foe'&&e.kind===2){const k=e.pos;if(e.eng>0&&!bossT[k])bossT[k]={s:t,name:e.name,max:e.max};if(bossT[k]&&!e.alive&&bossT[k].e==null)bossT[k].e=t}
    if(G.state==='wiped'){wipes++;break}
    if(G.state!=='play')break;
  }
  const tk=G.mem.reduce((a,m)=>a+(m.tk||0),0),bosses=G.ents.filter(e=>e.type==='foe'&&e.kind===2);
  const fights=Object.values(bossT).map(b=>({name:b.name,secs:b.e!=null?+(b.e-b.s).toFixed(1):null}));
  return {run,name,state:G.state,secs:Math.round(t),power:P,powLv:PL,d:+(d0||0).toFixed(1),dEnd:+(G.d||0).toFixed(1),
    expDpsRatio:+(P/expDps(d0||1)).toFixed(2),partyDps:Math.round((G.dmgTot||0)/Math.max(1,G.combatT||1)),
    takenPctPerMin:+(tk/HP*100/(Math.max(1,t)/60)).toFixed(1),lowHP:+low.toFixed(2),bigHit:+big.toFixed(3),kos,wipes,
    bossesLeft:bosses.filter(b=>b.alive).length,bosses:bosses.length,bossFights:fights,prog:G.goal?+(G.p/G.goal).toFixed(2):null,kills:G.kills};
};
// Build a synthetic player. o = {lv, tier, rar, cycle, cleared, merits:{key:rank}, asc, para, jobs:[6 job keys], acc:true, gems:n}
// Replaces the active party with fresh heroes; leaves the rest of S alone.
window.mkProfile=function(o){
  o=o||{};const jobs=o.jobs||['warrior','monk','thief','white','black','red'],lv=Math.min(o.lv||50,CAP);
  if(o.cycle!=null)S.cycle=o.cycle;if(o.cleared!=null)S.cleared=o.cleared;
  const tier=o.tier||Math.floor(lv/2)+1,rar=o.rar==null?2:o.rar;
  S.active=[];
  jobs.forEach((j,i)=>{const h=newHero(j,lv,'bal_'+i+'_'+j);h.jobs[j]={lv,xp:0};
    for(const b of JOBS)if(o.allJobs)h.jobs[b]=h.jobs[b]||{lv,xp:0};
    const c=CLS[j];h.eq.weapon=mkItem(c.ew,tier,rar);h.eq.armor=mkItem(c.ea,tier,rar);if(o.acc!==false)h.eq.acc=mkItem('ring' in IT?'ring':Object.keys(IT).find(k=>IT[k].slot==='acc'),tier,rar);
    if(o.para)h.para=o.para;fillAbilities(h);
    S.roster=S.roster.filter(x=>x.id!==h.id);S.roster.push(h);S.active.push(h.id)});
  if(o.merits){S.merits.r=S.merits.r||{};for(const k in o.merits)S.merits.r[k]=o.merits[k]}
  if(o.asc!=null){S.merits.r=S.merits.r||{};S.merits.r.asc=o.asc}
  return {power:power(),powLv:powLv(),heroes:activeHeroes().map(h=>h.job+' '+jl(h))};
};
'ok'
