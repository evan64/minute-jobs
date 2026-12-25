/* Blue Mage: learned spells. Save branch: S.blu = {learned:[ids], set:{heroId:[ids]}}. */
{
// Spell table. src = monster type the spell is learned from. Power stays at or below the existing strongest ability (8x).
const BLU_SPELLS=[
 {id:'blu_sticky',n:'Sticky Thread',lv:1,src:'slime',cd:8,t:'front',d:'Stuns the front foe for 2s.',go:()=>stun(FF(),2)},
 {id:'blu_pollen',n:'Pollen',lv:3,src:'mandragora',cd:8,t:'heal',d:'Heals the most hurt ally for 3x magic.',ok:()=>hurtBelow(.7),go:m=>healOne(mostHurt(),m.s.mag*3+5)},
 {id:'blu_sheep',n:'Sheep Song',lv:6,src:'lizard',cd:14,t:'seen3',d:'Stuns up to 3 foes ahead for 3s.',go:()=>{for(const f of seen(3))stun(f,3)}},
 {id:'blu_jet',n:'Jet Stream',lv:8,src:'bat',cd:9,t:'front',d:'Three hits of 1.2x attack on the front foe.',go:m=>{for(let i=0;i<3;i++)hitF(m.s.atk*1.2)}},
 {id:'blu_cocoon',n:'Cocoon',lv:12,src:'golem',cd:18,t:'buff',d:'Party takes 30% less damage for 6s.',go:()=>G.buf.protect=6},
 {id:'blu_dance',n:'Battle Dance',lv:10,src:'goblin',cd:10,t:'seen3',d:'Hits every foe within 3 tiles for 2x attack.',go:m=>area(m.s.atk*2,3,'#fff')},
 {id:'blu_kick',n:'Foot Kick',lv:14,src:'wolf',cd:7,t:'front',d:'3x attack on the front foe.',go:m=>hitF(m.s.atk*3)},
 {id:'blu_power',n:'Power Attack',lv:22,src:'ogre',cd:8,t:'front',d:'4x attack on the front foe.',go:m=>hitF(m.s.atk*4,true)},
 {id:'blu_feather',n:'Feather Storm',lv:20,src:'harpy',cd:10,t:'seen3',d:'3x attack to foes within 4 tiles.',go:m=>area(m.s.atk*3,4,'#c8ffb0')},
 {id:'blu_hammer',n:'Magic Hammer',lv:24,src:'skeleton',cd:10,t:'front',d:'5x magic to the front foe.',go:m=>hitF(m.s.mag*5,true)},
 {id:'blu_bludgeon',n:'Bludgeon',lv:34,src:'behemoth',cd:12,t:'front',d:'6x attack on the front foe.',go:m=>hitF(m.s.atk*6,true)},
 {id:'blu_ray',n:'Death Ray',lv:40,src:'ahriman',cd:20,t:'seen',d:'8x magic to every foe on screen.',go:m=>area(m.s.mag*8,8,'#c8ff80')},
 {id:'blu_boom',n:'Self-Destruct',lv:50,src:'wisp',cd:40,t:'seen',d:'6x attack to foes within 4 tiles. The caster loses half current HP.',go:m=>{area(m.s.atk*6,4,'#ff5a5a');m.hp=Math.max(1,Math.floor(m.hp/2))}},
 {id:'blu_hecatomb',n:'Hecatomb Wave',lv:55,src:'ghoul',cd:22,t:'seen',d:'6x magic to foes within 6 tiles.',go:m=>area(m.s.mag*6,6,'#a0a0ff')},
 {id:'blu_radiant',n:'Radiant Breath',lv:64,src:'dragon',cd:25,t:'seen3',d:'7x magic to foes within 5 tiles.',go:m=>area(m.s.mag*7,5,'#ffe080')},
 {id:'blu_fruit',n:'Magic Fruit',lv:75,src:'treant',cd:30,t:'party',d:'Heals the whole party for 4x magic.',ok:()=>avgHp()<.8,go:m=>healAll(m.s.mag*4)}
];
window.MJ_BLU_TOTAL=BLU_SPELLS.length;
const BLU_BY={};for(const sp of BLU_SPELLS)BLU_BY[sp.id]=sp;
const bluS=()=>{const s=S.blu=S.blu||{};s.learned=s.learned||[];s.set=s.set||{};return s};
const bluLv=h=>h.jobs&&h.jobs.blue?h.jobs.blue.lv:0;
const bluSlots=h=>Math.min(5,1+Math.floor(bluLv(h)/20));
const bluHas=id=>bluS().learned.includes(id);
// spells equipped on a hero: their set (only learned ones), or the highest learned ones when no set exists
const bluList=h=>{const s=bluS(),n=bluSlots(h),lr=s.learned.filter(id=>BLU_BY[id]);
  if(!s.set[h.id])return lr.map(id=>BLU_BY[id]).sort((a,b)=>b.lv-a.lv).slice(0,n).map(sp=>sp.id);
  return s.set[h.id].filter(id=>lr.includes(id)&&BLU_BY[id]).slice(0,n)};
const bluLearnChance=f=>f.kind===2?1:f.kind===1?.25:.08;
const monName=k=>cap(String(k).replace(/_/g,' '));

modOn('init',()=>{for(const sp of BLU_SPELLS)ABI[sp.id]={id:sp.id,c:'blue',n:sp.n,lv:sp.lv,cd:sp.cd,t:sp.t,d:sp.d,ok:sp.ok,go:sp.go};bluS()});

// blue-mage hero: spells join the usable list
modOn('abs',(list,h)=>{if(h.job!=='blue')return list;const ids=bluList(h);if(!ids.length)return list;const out=list.slice();for(const id of ids)if(ABI[id]&&!out.includes(id))out.push(id);return out});

// learning from defeated foes
modOn('kill',f=>{if(!G||!G.mem||G.state!=='play')return;const s=bluS(),k=f.base&&f.base.k?f.base.k:f.k;
  const cands=BLU_SPELLS.filter(sp=>sp.src===k&&!s.learned.includes(sp.id));if(!cands.length)return;
  const casters=G.mem.filter(m=>!m.ko&&m.job==='blue'&&m.h&&m.h.jobs&&m.h.jobs.blue);if(!casters.length)return;
  const bestLv=Math.max(...casters.map(m=>m.h.jobs.blue.lv));
  for(const sp of cands){if(sp.lv>bestLv)continue;if(Math.random()>=bluLearnChance(f))continue;
    s.learned.push(sp.id);ban('Learned: '+sp.n+'!','#6fb8ff');sfx('lvl');rlog('blu:'+sp.id,'rc','Blue Mage learned '+sp.n+' from '+monName(k));modFire('bluLearn',sp.id)}});

const bluRefresh=()=>{if(G&&G.mem&&G.state!=='done'&&G.state!=='wiped')rebuildParty();save();draw()};

modTab('blu','BLU',()=>{const s=bluS(),total=BLU_SPELLS.length,got=BLU_SPELLS.filter(sp=>bluHas(sp.id)).length;
  const book=BLU_SPELLS.map(sp=>bluHas(sp.id)
    ?`<div class="it"><div><b style="color:var(--acc)">${esc(sp.n)}</b> <span class="hint">Lv ${sp.lv}</span><small>${esc(sp.d)}</small><small style="color:var(--mut)">From: ${monName(sp.src)}</small></div></div>`
    :`<div class="it"><div>??? <span class="hint">Lv ${sp.lv}</span><small>Learn from: ${monName(sp.src)}</small></div></div>`).join('');
  const hs=S.roster.filter(h=>h.job==='blue'||(h.jobs&&h.jobs.blue));
  let sets='';
  if(!hs.length)sets=`<div class="wb"><b style="color:var(--acc)">Blue Mage is locked</b><br><small class="hint">Advanced job: level Black Mage and Monk to mastery (Lv ${MASTER}) to unlock it.</small></div>`;
  else sets=hs.map(h=>{const n=bluSlots(h),cur=bluList(h),on=h.job==='blue'?'':' (not active)';
    const picks=s.learned.filter(id=>BLU_BY[id]).map(id=>BLU_BY[id]).sort((a,b)=>a.lv-b.lv).map(sp=>{const sel=cur.includes(sp.id),full=!sel&&cur.length>=n;
      return `<button class="pk" data-blu-set="${h.id}|${sp.id}" ${full?'disabled':''} style="${sel?'border-color:var(--acc)':''}"><b>${esc(sp.n)}</b><small>Lv ${sp.lv} · ${sp.cd}s${sel?' · ON':''}</small></button>`}).join('');
    return `<div class="wb"><b style="color:var(--acc)">${esc(h.name)} · BLU Lv ${h.jobs.blue?h.jobs.blue.lv:1}${on}</b><br><small>Spell slots ${cur.length}/${n}</small>${picks?`<div class="picks">${picks}</div>`:'<p class="hint">Learn spells to fill slots.</p>'}</div>`}).join('');
  return `<div class="wb"><b style="color:var(--acc)">Spellbook ${got}/${total}</b><br><small class="hint">Blue spells come from foes. Chance per kill: 8% normal, 25% elite, 100% boss, while a Blue Mage in the party is at or above the spell level.</small></div>`+
    (hs.length?`<div class="lab">Equip spells (1 slot per 20 BLU levels, max 5)</div>`:'')+sets+`<div class="lab">Spellbook</div>`+book},
(O)=>{O.querySelectorAll('[data-blu-set]').forEach(b=>b.onclick=()=>{const [hid,sid]=b.dataset.bluSet.split('|'),h=hero(hid);if(!h)return;const s=bluS(),cur=bluList(h),n=bluSlots(h);let nx;
    if(cur.includes(sid))nx=cur.filter(x=>x!==sid);else if(cur.length<n)nx=[...cur,sid];else return;
    s.set[h.id]=nx;bluRefresh()})});
}
