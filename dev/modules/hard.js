{
/* Hard Mode rewards. Loot tier never goes above what the player's best clear already gives. */
modOn('init',()=>{if(S.hard==null)S.hard=0;S.hardW=S.hardW||{n:0,day:{}};S.hardK=S.hardK||{}});
modOn('gold',v=>G&&G.hard?v*1.5:v);
modOn('xp',v=>G&&G.hard?v*1.5:v);
/* Learn from the result, so each line-up settles at a close fight. Takes effect from the next run. */
const clampH=(v,a,b)=>Math.max(a,Math.min(b,v));
modOn('tick',()=>{if(!G||!G.hard)return;let l=G.hmLow==null?1:G.hmLow;for(const m of G.mem){if(m.ko){if(!m.hmKo){m.hmKo=1;G.hmKos=(G.hmKos||0)+1}l=0}else{m.hmKo=0;l=Math.min(l,m.hp/m.s.hp)}}G.hmLow=l});
modOn('kill',f=>{if(G&&G.hard&&f.kind===2&&f.hmS&&f.eng>0)(G.hmB=G.hmB||[]).push(f.eng)});
function learn(won){const key=G.hard.key;if(!key||!G.ents.some(f=>f.type==='foe'&&f.hmS))return;const k=Object.assign({},hmK(G.dyn?'dyn':G.ev||G.si)),b=G.hmB||[];
 if(b.length){const t=b.reduce((x,y)=>x+y,0)/b.length;k.h=clampH(k.h*clampH(Math.pow((b.length>1?35:48)/t,.7),.7,won?1.8:1)*(won?1:.88),.5,4)}
 const ko=G.hmKos||0,low=G.hmLow==null?1:G.hmLow;
 k.a=clampH(k.a*(won?(ko>=5?.93:ko?1:low>.4?1.35:low>.2?1.2:1.08):.82),.6,HM_AMAX);
 if(!won&&!b.length)k.h=clampH(k.h*.92,.6,4);
 k.h=+k.h.toFixed(3);k.a=+k.a.toFixed(3);S.hardK[key]=k;if(G.ev||G.dyn)S.hardK['ev:'+key.split(':')[1]]=k; // starting point for events not tried yet
 G.hmB=[]}
modOn('lose',()=>{if(G&&G.hard&&!G.hardPaid)learn(false)});
modOn('win',()=>{
 if(!G||!G.hard||G.hardPaid)return;G.hardPaid=1;learn(true);
 const W=S.hardW,key=G.dyn?'dyn':G.ev||'st',today=new Date().toDateString();W.n++;
 const g={id:S.nid++,gem:pick(GEMPOOL),tier:Math.max(1,progTier())};S.gems.push(g);
 let msg='Hard clear: '+GEM[g.gem].n+' materia';
 // the first Hard event win each day guarantees a Mythic, 20% after that; stages give materia only
 if(key!=='st'){const first=W.day.d!==today;W.day={d:today};
  if(first||Math.random()<.2){const it=mkItem(pick(Object.keys(IT)),Math.max(1,eTier()),4);it.name='Hardened '+it.name;
   S.bag.push(it);(G.dyn?G.dpieces:G.evLoot).push(it);msg+=' and '+it.name}}
 G.rl=Object.assign({hard:{c:'ms',t:esc(msg),n:0}},G.rl||{}); // first line of the results
});
modOn('render',()=>{if(!G||!G.hard||G.bnr)return;txt('HARD',W-14,14,'#ff7a85',5)});
}
