{
/* craft.js: gathering on the road + Smithing / Alchemy / Cooking (LIFE > CRAFT) */
const CR_REG=['Greenfield','Goblin Wood','Bat Cavern','Bone Ruins','Ember Peak','Giant Steppe','Shadow Keep','Frost Hollow','Clock Tower','Void'];
// [key, name, gathering type, region]  (3 per region)
const CR_MAT=[
 ['cu','Copper Ore','Mining',0],['ash','Ash Log','Logging',0],['carp','Moat Carp','Fishing',0],
 ['tin','Tin Ore','Mining',1],['maple','Maple Log','Logging',1],['mush','Mushroom','Harvesting',1],
 ['iron','Iron Ore','Mining',2],['glow','Glowcap','Harvesting',2],['ceel','Cave Eel','Fishing',2],
 ['sil','Silver Ore','Mining',3],['dherb','Desert Herb','Harvesting',3],['sfish','Sandfish','Fishing',3],
 ['gold','Gold Ore','Mining',4],['clog','Charred Log','Logging',4],['pepper','Pepper Pod','Harvesting',4],
 ['mith','Mithril Ore','Mining',5],['yew','Yew Log','Logging',5],['wheat','Wild Wheat','Harvesting',5],
 ['dsteel','Darksteel Ore','Mining',6],['ebony','Ebony Log','Logging',6],['nsh','Nightshade','Harvesting',6],
 ['frost','Frostsilver Ore','Mining',7],['fbirch','Frost Birch','Logging',7],['icef','Icefish','Fishing',7],
 ['orich','Orichalcum Ore','Mining',8],['gear','Gearwood Log','Logging',8],['cbry','Chronoberry','Harvesting',8],
 ['void','Voidsteel Ore','Mining',9],['nlog','Nether Log','Logging',9],['vbl','Voidbloom','Harvesting',9]
];
const CR_MATN={};for(const m of CR_MAT)CR_MATN[m[0]]=m;
const CR_BYREG=CR_REG.map((_,r)=>CR_MAT.filter(m=>m[3]===r));
const CR_CRY=[['fire','Fire Crystal'],['water','Water Crystal'],['wind','Wind Crystal']];
const CR_KIND={smith:'Smithing',alch:'Alchemy',cook:'Cooking'};
const CR_LV=[0,10,25,40,60,80];
// recipes: n name, lv level, m [[mat,count]...], and kind-specific output
const CR_R={
 smith:[
  {n:'Copper Dagger',lv:0,m:[['cu',2],['ash',1]],type:'dagger'},
  {n:'Tin Sword',lv:10,m:[['tin',3],['maple',1]],type:'sword'},
  {n:'Silver Axe',lv:25,m:[['sil',3],['dherb',1]],type:'axe'},
  {n:'Mithril Mail',lv:40,m:[['mith',3],['yew',2]],type:'heavy'},
  {n:'Frost Spear',lv:60,m:[['frost',3],['fbirch',2]],type:'spear'},
  {n:'Voidsteel Katana',lv:80,m:[['void',3],['nlog',2]],type:'katana'}
 ],
 alch:[
  {n:'Potion',lv:0,m:[['carp',2],['ash',1]],out:'potion'},
  {n:'Phoenix Feather',lv:10,m:[['mush',2],['maple',1]],out:'feather'},
  {n:'Silver Materia',lv:25,m:[['sil',2],['dherb',1]],out:'gem'},
  {n:'Elixir',lv:40,m:[['wheat',2],['yew',1]],out:'elixir'},
  {n:'Frost Materia',lv:60,m:[['icef',2],['frost',1]],out:'gem'},
  {n:'Void Materia',lv:80,m:[['vbl',2],['void',1]],out:'gem'}
 ],
 cook:[
  {n:'Sole Sushi',lv:0,m:[['carp',2],['ash',1]],food:'sole'},
  {n:'Pea Soup',lv:10,m:[['mush',2],['maple',1]],food:'pea'},
  {n:'Rolanberry Pie',lv:25,m:[['dherb',2],['sfish',1]],food:'pie'},
  {n:'Meat Mithkabob',lv:40,m:[['wheat',2],['yew',1]],food:'mithk'},
  {n:'Black Curry',lv:60,m:[['icef',2],['fbirch',1]],food:'curry'},
  {n:'Ambrosia Stew',lv:80,m:[['vbl',2],['nlog',1]],food:'amb'}
 ]
};
// food effects in percent (before HQ x1.5; each stat capped at +6%)
const CR_FOOD={
 sole:{n:'Sole Sushi',fx:{atk:4}},
 pea:{n:'Pea Soup',fx:{def:4}},
 pie:{n:'Rolanberry Pie',fx:{mag:5}},
 mithk:{n:'Meat Mithkabob',fx:{hp:3,atk:2}},
 curry:{n:'Black Curry',fx:{atk:3,def:3,mag:3,hp:3}},
 amb:{n:'Ambrosia Stew',fx:{hp:5}}
};
const CR_CAP=999;
let crMsg='',crKind='smith',crRun=null,crLastP=0;

const crHave=k=>(S.craft.mat[k]||0);
const crAdd=(k,n)=>{S.craft.mat[k]=Math.min(CR_CAP,(S.craft.mat[k]||0)+n)};
const crFront=()=>Math.max(1,Math.min(S.cleared||0,49)+1+(S.cycle||0)*50);
const crFee=lv=>Math.round(gp(60)*(1+lv/20));
const crChance=(sk,lv)=>Math.min(.98,Math.max(.2,.6+(sk-lv)*.03));
const crHQ=(sk,lv)=>Math.min(.35,Math.max(0,(sk-lv)*.015));
const crRegNow=()=>(G&&G.st&&G.st.reg!=null)?G.st.reg:Math.min(9,Math.floor(Math.min(S.cleared||0,49)/5));
const crFoodOn=()=>{const f=S.craft&&S.craft.food;return f&&Date.now()<f.until?f:null};
const crCryKey=i=>CR_CRY[i%3][0];
const crCryName=k=>(CR_CRY.find(c=>c[0]===k)||[0,k])[1];
const crMatName=k=>CR_MATN[k]?CR_MATN[k][1]:(crCryName(k));

function crReqOK(kind,i){
 const C=S.craft,r=CR_R[kind][i];if(!r)return 'No recipe';
 const sk=C.skill[kind]||0;if(sk<r.lv)return 'Need skill '+r.lv;
 if(kind==='alch'&&r.out!=='gem'&&(S.cons[r.out]||0)>=9)return 'Full: 9 max';
 for(const [k,n] of r.m)if(crHave(k)<n)return 'Need '+crMatName(k);
 if(crHave(crCryKey(i))<1)return 'Need '+crCryName(crCryKey(i));
 if(S.gold<crFee(r.lv))return 'Need gold';
 return null;
}

function crCraft(kind,i){
 const C=S.craft,r=CR_R[kind][i];if(!r)return;
 const why=crReqOK(kind,i);if(why){crMsg=r.n+': '+why;return}
 const sk=C.skill[kind]||0,fee=crFee(r.lv),cry=crCryKey(i);
 S.gold-=fee;C.mat[cry]-=1;
 const ok=Math.random()<crChance(sk,r.lv);
 const gain=(sk-r.lv<=10)?.5+Math.random():.1;
 C.skill[kind]=Math.min(100,Math.round((sk+gain)*10)/10);
 if(!ok){S.gold+=Math.floor(fee/2);crMsg=r.n+' failed. Lost the crystal and half the fee.';save();draw();return}
 for(const [k,n] of r.m)C.mat[k]-=n;
 const hq=Math.random()<crHQ(sk,r.lv);C.made=(C.made||0)+1;
 const fr=crFront();let what=r.n;
 if(kind==='smith'){
  const rar=hq?(sk>=80&&Math.random()<.01?3:2):1;
  const it=mkItem(r.type,fr,rar);if(hq)it.name='HQ '+it.name;
  addLoot(it);what=it.name;
 }else if(kind==='alch'){
  if(r.out==='gem'){
   const tier=hq?fr:Math.max(1,fr-1);
   S.gems.push({id:S.nid++,gem:pick(GEMPOOL),tier});
   what=(hq?'HQ ':'')+'Materia (tier '+tier+')';
  }else{
   S.cons[r.out]=Math.min(9,(S.cons[r.out]||0)+1);
   what=(hq?'HQ ':'')+r.n;
  }
 }else{
  const key=r.food+(hq?'_hq':'');
  C.fd[key]=Math.min(99,(C.fd[key]||0)+1);
  what=(hq?'HQ ':'')+r.n;
 }
 crMsg=what+' made!'+(hq?' (HQ)':'');
 modFire('craft',kind,hq?1:0);
 save();draw();
}

function crEat(key){
 const C=S.craft;if(!C||!(C.fd[key]>0))return;
 const id=key.split('_')[0],hq=key.slice(-3)==='_hq';if(!CR_FOOD[id])return;
 C.fd[key]-=1;
 const cur=crFoodOn();
 if(cur){const ck=cur.id+(cur.hq?'_hq':'');C.fd[ck]=Math.min(99,(C.fd[ck]||0)+1)}
 C.food={id,hq,until:Date.now()+30*60000};
 crMsg='Ate '+CR_FOOD[id].n+(hq?' HQ':'')+' for 30 min.';
 if(G&&G.mem)rebuildParty();
}
function crUneat(){
 const C=S.craft,cur=crFoodOn();if(!cur)return;
 const ck=cur.id+(cur.hq?'_hq':'');C.fd[ck]=Math.min(99,(C.fd[ck]||0)+1);
 C.food=null;crMsg='Stopped eating.';
 if(G&&G.mem)rebuildParty();
}

function crGather(){
 const C=S.craft,list=CR_BYREG[crRegNow()]||CR_BYREG[0];
 const m=pick(list);const n=Math.random()<.1?2:1;
 crAdd(m[0],n);
 pop(m[2]+' Point: '+m[1]+(n>1?' x2':''),W/2,30,'#c8e0ff');
 modFire('gather',m[0]);
}

modOn('init',()=>{
 const C=S.craft=S.craft||{};
 C.mat=C.mat||{};C.skill=C.skill||{};
 for(const k of ['smith','alch','cook'])if(typeof C.skill[k]!=='number')C.skill[k]=0;
 C.fd=C.fd||{};C.made=C.made||0;
 if(!C.food||!(C.food.until>0)||Date.now()>=C.food.until)C.food=null;
});

modOn('calc',(h,s,fx)=>{
 const f=S.craft&&S.craft.food;if(!f||Date.now()>=f.until)return;
 const e=CR_FOOD[f.id];if(!e)return;const m=f.hq?1.5:1;
 for(const k in e.fx)fx[k+'P']=(fx[k+'P']||0)+Math.min(6,e.fx[k]*m)/100;
});

modOn('tick',()=>{
 const C=S.craft;if(!C)return;
 if(C.food&&Date.now()>=C.food.until){C.food=null;save();if(G&&G.mem)rebuildParty()}
 if(!G)return;
 if(crRun!==G){crRun=G;crLastP=G.p;return}
 if(G.p<=crLastP)return;crLastP=G.p; // only new ground counts, so walking back and forth can't farm points
 if(Math.random()<((G.ev||G.dyn||G.tower)?.0125:.025))crGather();
});

modOn('kill',f=>{
 const C=S.craft;if(!C)return;
 const p=f.kind===2?1:f.kind===1?.3:.06;
 if(Math.random()<p){const c=pick(CR_CRY);crAdd(c[0],1);pop('+1 '+c[1],W/2,70,'#9fe8ff')}
});

function crHtml(){
 const C=S.craft;if(!C)return '<p class="hint">Loading...</p>';
 let h='';
 if(crMsg)h+=`<div class="wb"><b style="display:block;color:var(--acc);margin-bottom:4px">Last result</b><small class="hint">${esc(crMsg)}</small></div>`;
 const f=crFoodOn();
 h+=f?`<div class="it"><div>Food: ${esc(CR_FOOD[f.id].n)}${f.hq?' HQ':''}<small>${Math.ceil((f.until-Date.now())/60000)} min left</small></div><button data-cr-un="1">STOP</button></div>`
  :`<p class="hint">No food active. Eat a dish for stat bonuses (30 min).</p>`;
 h+=`<div class="wb"><b style="display:block;color:var(--acc);margin-bottom:4px">Skills</b>`;
 for(const k of ['smith','alch','cook']){
  const sk=C.skill[k]||0;
  h+=`<div style="margin-top:4px"><small>${CR_KIND[k]} ${sk.toFixed(1)} / 100</small></div><div style="height:4px;background:#223;margin:3px 0 4px"><i style="display:block;height:4px;width:${Math.min(100,sk)}%;background:var(--acc)"></i></div>`;
 }
 h+=`</div>`;
 h+=`<div style="display:flex;gap:4px;margin:6px 0">`+['smith','alch','cook'].map(k=>`<button data-cr-k="${k}" class="${crKind===k?'on':'alt'}" style="flex:1">${k==='smith'?'SMITH':k==='alch'?'ALCH':'COOK'}</button>`).join('')+`</div>`;
 const sk=C.skill[crKind]||0;
 CR_R[crKind].forEach((r,i)=>{
  if(sk<r.lv){h+=`<div class="it"><div>${esc(r.n)}<small>Unlocks at skill ${r.lv}</small></div><button disabled>Lv ${r.lv}</button></div>`;return}
  const ins=r.m.map(([k,n])=>`${esc(crMatName(k))} ${Math.min(crHave(k),n)}/${n}`).concat([`${esc(crCryName(crCryKey(i)))} ${Math.min(crHave(crCryKey(i)),1)}/1`]).join(' · ');
  const fee=crFee(r.lv),dis=crReqOK(crKind,i)?'disabled':'';
  h+=`<div class="it"><div>${esc(r.n)}<small>${ins}</small><small>${nf(fee)} G · ${Math.round(crChance(sk,r.lv)*100)}% ok · HQ ${Math.round(crHQ(sk,r.lv)*100)}%</small></div><button data-cr-r="${i}" ${dis}>CRAFT</button></div>`;
 });
 // eatable food
 const foods=[];
 for(const id in CR_FOOD)for(const hq of ['','_hq']){const n=C.fd[id+hq]||0;if(n>0)foods.push([id+hq,n])}
 if(foods.length){
  h+=`<div class="wb"><b style="display:block;color:var(--acc);margin-bottom:4px">Cooked food</b></div>`;
  for(const [key,n] of foods){
   const id=key.split('_')[0],hq=key.slice(-3)==='_hq',e=CR_FOOD[id],mul=hq?1.5:1;
   const eff=Object.entries(e.fx).map(([k,v])=>k+' +'+(+Math.min(6,v*mul).toFixed(1))+'%').join(' ');
   h+=`<div class="it"><div>${esc(e.n)}${hq?' HQ':''} x${n}<small>${eff}</small></div><button data-cr-eat="${key}" ${f?'disabled':''}>EAT</button></div>`;
  }
  if(f)h+=`<p class="hint">Stop your current food before eating another.</p>`;
 }
 // materials, grouped by region, owned only
 let mh='';
 CR_BYREG.forEach((list,r)=>{
  const own=list.filter(m=>crHave(m[0])>0);
  if(own.length)mh+=`<div style="margin-bottom:4px"><small>${esc(CR_REG[r])}: `+own.map(m=>`${esc(m[1])} x${crHave(m[0])}`).join(', ')+`</small></div>`;
 });
 const cr=CR_CRY.filter(c=>crHave(c[0])>0);
 if(cr.length)mh+=`<div><small>Crystals: `+cr.map(c=>`${c[1]} x${crHave(c[0])}`).join(', ')+`</small></div>`;
 h+=`<div class="wb"><b style="display:block;color:var(--acc);margin-bottom:4px">Materials</b>${mh||'<small class="hint">Walk the road to find gathering points (2.5% per step).</small>'}</div>`;
 h+=`<p class="hint">Crafted: ${C.made||0}. Failures keep your materials.</p>`;
 return h;
}

window.MJ_CRAFT={craft:(k,i)=>{crCraft(k,i);return crMsg},eat:crEat,msg:()=>crMsg};
modTab('craft','CRAFT',crHtml,O=>{
 O.querySelectorAll('[data-cr-k]').forEach(b=>b.onclick=()=>{crKind=b.dataset.crK;draw()});
 O.querySelectorAll('[data-cr-r]').forEach(b=>b.onclick=()=>{crCraft(crKind,+b.dataset.crR);save();draw()});
 O.querySelectorAll('[data-cr-eat]').forEach(b=>b.onclick=()=>{crEat(b.dataset.crEat);save();draw()});
 O.querySelectorAll('[data-cr-un]').forEach(b=>b.onclick=()=>{crUneat();save();draw()});
});
}
