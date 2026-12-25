{
// Mog House: furniture with small passive bonuses, shown as a pixel room.
// Save: S.mogh = {inv:{itemId:count}, placed:[itemId...]}  (inv = unplaced pieces)
const MG_ITEMS=[
 {id:'oak',n:'Oak Table',sh:'table',c1:'#b98048',c2:'#6b4423',fx:['gold',.02],price:300},
 {id:'shelf',n:'Bookshelf',sh:'shelf',c1:'#8a5a2e',c2:'#4a2e18',fx:['xp',.02],price:400},
 {id:'pot',n:'Brass Flowerpot',sh:'plant',c1:'#3fae5a',c2:'#c99a3c',fx:['hpP',.01],price:300},
 {id:'tablet',n:'Mog Tablet',sh:'tablet',c1:'#7d8fb0',c2:'#3d4a66',fx:['xp',.03],price:900},
 {id:'bed',n:'Hume Bed',sh:'bed',c1:'#c04a5a',c2:'#7a3a2a',fx:['hpP',.02],price:500},
 {id:'chest',n:'Treasure Chest',sh:'chest',c1:'#a0622a',c2:'#6b3e18',fx:['gold',.03],price:2000},
 {id:'kotatsu',n:'Kotatsu Table',sh:'table',c1:'#e0b060',c2:'#8a4a2a',fx:['gold',.01],price:300},
 {id:'globe',n:'Star Globe',sh:'orb',c1:'#7fb8ff',c2:'#2a3a66',fx:['magP',.02]},
 {id:'dragon',n:'Dragon Statue',sh:'statue',c1:'#c0392b',c2:'#5a1a14',fx:['atkP',.03]},
 {id:'harp',n:'Harp',sh:'harp',c1:'#e8c070',c2:'#7a5a20',fx:['xp',.02]},
 {id:'armor',n:'Armor Stand',sh:'stand',c1:'#9aa6b8',c2:'#4a5468',fx:['defP',.03],price:1200},
 {id:'plush',n:'Moogle Plushie',sh:'plush',c1:'#f4f0ff',c2:'#e05a9a',fx:['hpP',.02],tk:12},
 {id:'fountain',n:'Celestial Fountain',sh:'fountain',c1:'#d8d0ff',c2:'#7a6aa8',fx:['magP',.03]},
 {id:'crystal',n:'Crystal Orb',sh:'orb',c1:'#e0a0ff',c2:'#6a3a8a',fx:['xp',.03]},
 {id:'rug',n:'Rabbit Rug',sh:'rug',c1:'#f0e0d0',c2:'#b08060',fx:['gold',.01],tk:8},
 {id:'lantern',n:'Lantern',sh:'lamp',c1:'#ffb040',c2:'#5a4030',fx:['defP',.01],price:350},
 {id:'throne',n:'Royal Throne',sh:'throne',c1:'#a02040',c2:'#f0c040',fx:['atkP',.02],tk:40},
 {id:'figurine',n:'Chocobo Figurine',sh:'bird',c1:'#ffd23f',c2:'#8a6a10',fx:['gold',.02],tk:20},
 {id:'aqua',n:'Aquarium',sh:'aqua',c1:'#3a6a9a',c2:'#1a2a40',fx:['hpP',.02]},
 {id:'dial',n:'Sundial',sh:'dial',c1:'#e0c070',c2:'#6a5a30',fx:['xp',.02],price:1800}
];
const MG_BY={};for(const it of MG_ITEMS)MG_BY[it.id]=it;
// caps on total bonus from placed furniture
const MG_CAP={xp:.10,gold:.10,atkP:.05,hpP:.05,defP:.05,magP:.05};
const MG_ZERO={xp:0,gold:0,atkP:0,hpP:0,defP:0,magP:0};
const MG_LBL=[['xp','XP'],['gold','GIL'],['atkP','ATK'],['hpP','HP'],['defP','DEF'],['magP','MAG']];

const mgSlots=()=>6+(S.cleared>=25?1:0)+(S.cleared>=50?1:0);
let mgKey='',mgVal=MG_ZERO;
function mgBonus(){
 if(!S||!S.mogh||!Array.isArray(S.mogh.placed))return MG_ZERO;
 const key=S.mogh.placed.join(',');
 if(key===mgKey)return mgVal;
 const b={xp:0,gold:0,atkP:0,hpP:0,defP:0,magP:0};
 for(const id of S.mogh.placed){const it=MG_BY[id];if(it)b[it.fx[0]]+=it.fx[1]}
 for(const k in MG_CAP)b[k]=Math.min(b[k],MG_CAP[k]);
 mgKey=key;mgVal=b;return b;
}
// grant a piece (used by the shop, boss/event drops, and the chocobo ticket shop)
function mgGive(id){
 if(!MG_BY[id]||!S||!S.mogh)return false;
 S.mogh.inv[id]=(S.mogh.inv[id]||0)+1;
 modFire('furniture',id);
 return true;
}
function mgDropPiece(){
 const pool=MG_ITEMS.filter(x=>!x.price);
 const it=pool[Math.floor(Math.random()*pool.length)];
 mgGive(it.id);
 ban('Furniture: '+it.n+'!','#ffd23f');
}

// pixel shapes: (x,y) = top-left of a 20-wide box whose bottom sits on the floor line y
const R=(x,a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};
const MG_SH={
 table:(q,x,y,a,b)=>{R(q,x,y-10,20,3,a);R(q,x+2,y-7,2,7,b);R(q,x+16,y-7,2,7,b)},
 shelf:(q,x,y,a,b)=>{R(q,x+1,y-20,18,20,b);R(q,x+3,y-18,14,5,a);R(q,x+3,y-12,14,4,a);R(q,x+3,y-7,14,6,a);R(q,x+4,y-17,3,3,'#e05050');R(q,x+8,y-16,2,4,'#50c0e0');R(q,x+12,y-17,3,3,'#f0d040');R(q,x+4,y-11,3,3,'#60d070')},
 plant:(q,x,y,a,b)=>{R(q,x+6,y-6,8,6,a);R(q,x+4,y-14,12,8,b);R(q,x+8,y-18,4,4,b);R(q,x+2,y-12,3,3,b);R(q,x+15,y-12,3,3,b)},
 tablet:(q,x,y,a,b)=>{R(q,x+3,y-18,14,18,b);R(q,x+5,y-16,10,14,a);R(q,x+6,y-14,8,1,'#ffe080');R(q,x+6,y-11,8,1,'#ffe080');R(q,x+6,y-8,6,1,'#ffe080')},
 bed:(q,x,y,a,b)=>{R(q,x,y-8,20,8,b);R(q,x+1,y-10,18,4,a);R(q,x+2,y-13,6,3,'#ffffff')},
 chest:(q,x,y,a,b)=>{R(q,x,y-10,20,10,b);R(q,x,y-14,20,4,a);R(q,x+9,y-10,2,10,'#ffcf3f')},
 rug:(q,x,y,a,b)=>{R(q,x-2,y-3,24,3,b);R(q,x,y-2,20,1,a)},
 orb:(q,x,y,a,b)=>{R(q,x+7,y-5,6,5,b);R(q,x+4,y-16,12,12,a);R(q,x+6,y-14,3,3,'#ffffff')},
 statue:(q,x,y,a,b)=>{R(q,x+3,y-4,14,4,b);R(q,x+7,y-16,6,12,a);R(q,x+7,y-20,6,4,a);R(q,x+2,y-14,3,4,a);R(q,x+15,y-14,3,4,a);R(q,x+8,y-19,1,1,'#ffe080')},
 lamp:(q,x,y,a,b)=>{R(q,x+9,y-18,2,18,b);R(q,x+6,y-22,8,6,a);R(q,x+7,y-21,6,4,'#fff6c0')},
 throne:(q,x,y,a,b)=>{R(q,x+2,y-8,16,8,b);R(q,x+3,y-20,14,12,a);R(q,x,y-10,3,4,b);R(q,x+17,y-10,3,4,b)},
 fountain:(q,x,y,a,b)=>{R(q,x,y-6,20,6,b);R(q,x+2,y-5,16,3,'#60c0ff');R(q,x+8,y-16,4,10,b);R(q,x+5,y-18,10,3,a)},
 plush:(q,x,y,a,b)=>{R(q,x+4,y-12,12,12,a);R(q,x+4,y-16,3,5,a);R(q,x+13,y-16,3,5,a);R(q,x+7,y-8,2,2,'#222222');R(q,x+11,y-8,2,2,'#222222');R(q,x+8,y-5,4,1,b)},
 harp:(q,x,y,a,b)=>{R(q,x+3,y-20,2,20,b);R(q,x+3,y-20,14,2,b);R(q,x+6,y-18,1,16,a);R(q,x+9,y-16,1,14,a);R(q,x+12,y-14,1,12,a)},
 aqua:(q,x,y,a,b)=>{R(q,x,y-14,20,14,b);R(q,x+2,y-12,16,10,'#4ab0ff');R(q,x+5,y-9,3,2,'#ffd060');R(q,x+12,y-7,3,2,'#ff8060')},
 dial:(q,x,y,a,b)=>{R(q,x+8,y-6,4,6,b);R(q,x+2,y-8,16,2,a);R(q,x+9,y-15,2,7,a)},
 stand:(q,x,y,a,b)=>{R(q,x+9,y-20,2,20,b);R(q,x+4,y-18,12,2,a);R(q,x+6,y-16,8,6,a)},
 bird:(q,x,y,a,b)=>{R(q,x+3,y-8,14,8,a);R(q,x+12,y-14,6,6,a);R(q,x+17,y-11,3,2,'#ffa030');R(q,x+4,y-2,2,2,b);R(q,x+12,y-2,2,2,b)}
};

// the room: 240x120 logical pixels drawn on a 480x240 canvas (2x)
function mgDrawRoom(cv){
 const q=cv.getContext('2d');q.setTransform(2,0,0,2,0,0);q.imageSmoothingEnabled=false;
 R(q,0,0,240,84,'#26335e');
 for(let i=0;i<240;i+=20)R(q,i,0,1,84,'#303f70');
 for(let j=0;j<84;j+=12)R(q,0,j,240,1,'#2c3b6a');
 R(q,0,66,240,4,'#4b3a6a');
 R(q,0,84,240,36,'#7a5232');
 for(let j=0;j<36;j+=6)R(q,0,84+j,240,1,'#5c3c22');
 // window with a crescent moon
 R(q,148,12,34,30,'#5a4020');R(q,151,15,28,24,'#0d1a3a');
 R(q,164,15,2,24,'#5a4020');R(q,151,26,28,2,'#5a4020');
 R(q,170,18,4,4,'#fff3b0');R(q,171,17,3,4,'#0d1a3a');
 R(q,157,31,1,1,'#ffffff');R(q,175,22,1,1,'#ffffff');R(q,160,35,1,1,'#ffffff');
 const sl=mgSlots(),pl=S.mogh.placed;
 for(let i=0;i<8;i++){
  const sx=8+i*29;
  R(q,sx,101,22,1,i<sl?'#4a3018':'#241810');
  if(i>=sl)R(q,sx+8,96,6,4,'#1a120a');
 }
 for(let i=0;i<pl.length&&i<8;i++){
  const it=MG_BY[pl[i]];if(!it)continue;
  MG_SH[it.sh](q,8+i*29+1,100,it.c1,it.c2);
 }
}

// the LIFE page
const mgPage=()=>{
 const m=S.mogh,sl=mgSlots(),b=mgBonus(),used=m.placed.length;
 const bl=MG_LBL.map(([k,l])=>`${l} +${(b[k]*100).toFixed(0)}%`);
 const blTxt=bl.slice(0,3).join(' · ')+'<br>'+bl.slice(3).join(' · ');
 let h=`<div class="wb"><b style="color:var(--acc)">MOG HOUSE</b><small class="hint">Furniture gives small passive bonuses. Slots ${used}/${sl}.</small></div>`;
 h+=`<canvas id="mf-room" width="480" height="240" style="width:100%;max-width:480px;image-rendering:pixelated;border:2px solid var(--acc);display:block;margin:6px 0"></canvas>`;
 h+=`<div class="wb"><small style="color:var(--mut)">${blTxt}</small><small class="hint">Caps: XP and GIL 10%, stats 5%</small></div>`;
 h+=`<p class="hint">Placed. Tap REMOVE to put a piece back.</p><div class="list">`;
 for(let i=0;i<sl;i++){
  const it=MG_BY[m.placed[i]];
  if(it)h+=`<div class="it"><div>${esc(it.n)}<small>${it.fx[0]==='gold'||it.fx[0]==='xp'?(it.fx[0]==='gold'?'GIL':'XP'):it.fx[0].replace('P','').toUpperCase()} +${(it.fx[1]*100).toFixed(0)}%</small></div><button class="alt" data-mf-rm="${i}">REMOVE</button></div>`;
  else h+=`<div class="it"><div><small>Empty slot ${i+1}</small></div></div>`;
 }
 h+=`</div><p class="hint">Inventory. Tap PLACE to use a free slot.</p><div class="list">`;
 const inv=Object.keys(m.inv).filter(k=>m.inv[k]>0&&MG_BY[k]);
 if(!inv.length)h+=`<p class="hint">Nothing spare. Get furniture from shops, boss kills, events and the chocobo ticket shop.</p>`;
 for(const k of inv){
  const it=MG_BY[k];
  h+=`<div class="it"><div>${esc(it.n)} <small style="color:var(--acc)">x${m.inv[k]}</small></div><button data-mf-pl="${k}" ${used>=sl?'disabled':''}>PLACE</button></div>`;
 }
 h+=`</div><p class="hint">Shop. Bought pieces go to your inventory.</p><div class="list">`;
 for(const it of MG_ITEMS){
  if(!it.price)continue;
  const c=gp(it.price);
  h+=`<div class="it"><div>${esc(it.n)}<small>${it.fx[0]==='gold'?'GIL':it.fx[0]==='xp'?'XP':it.fx[0].replace('P','').toUpperCase()} +${(it.fx[1]*100).toFixed(0)}% · owned ${m.inv[it.id]||0}</small></div><button data-mf-buy="${it.id}" ${S.gold<c?'disabled':''}>${nf(c)} G</button></div>`;
 }
 h+=`</div>`;
 return h;
};
const mgBind=O=>{
 const cv=O.querySelector('#mf-room');if(cv)mgDrawRoom(cv);
 const act=f=>{f();save();draw()};
 O.querySelectorAll('[data-mf-buy]').forEach(b=>b.onclick=()=>act(()=>{
  const it=MG_BY[b.dataset.mfBuy];if(!it)return;const c=gp(it.price);
  if(S.gold>=c){S.gold-=c;mgGive(it.id);sfx('coin')}
 }));
 O.querySelectorAll('[data-mf-pl]').forEach(b=>b.onclick=()=>act(()=>{
  const id=b.dataset.mfPl,m=S.mogh;
  if((m.inv[id]||0)>0&&m.placed.length<mgSlots()){m.inv[id]--;m.placed.push(id)}
 }));
 O.querySelectorAll('[data-mf-rm]').forEach(b=>b.onclick=()=>act(()=>{
  const i=+b.dataset.mfRm,m=S.mogh;
  if(i>=0&&i<m.placed.length){const id=m.placed.splice(i,1)[0];m.inv[id]=(m.inv[id]||0)+1}
 }));
};

modOn('init',()=>{
 S.mogh=S.mogh||{};
 if(!S.mogh.inv||typeof S.mogh.inv!=='object')S.mogh.inv={};
 if(!Array.isArray(S.mogh.placed))S.mogh.placed=[];
});
modOn('calc',(h,s,fx)=>{
 const b=mgBonus();
 if(b.atkP)fx.atkP+=b.atkP;
 if(b.hpP)fx.hpP+=b.hpP;
 if(b.defP)fx.defP+=b.defP;
 if(b.magP)fx.magP+=b.magP;
});
modOn('xp',v=>v*(1+mgBonus().xp));
modOn('gold',v=>v*(1+mgBonus().gold));
modOn('kill',f=>{
 if(f&&f.kind===2&&Math.random()<.04)mgDropPiece();
});
modOn('finish',()=>{
 if(G&&G.ev&&Math.random()<.15)mgDropPiece();
});

window.MJ_MOG={give:mgGive,catalog:MG_ITEMS,has:id=>!!S&&!!S.mogh&&((S.mogh.inv[id]||0)>0||S.mogh.placed.includes(id))};
modTab('mogh','MOGHOUSE',mgPage,mgBind);
}
