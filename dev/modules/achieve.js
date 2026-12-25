{
/* ===== Achievements and titles (module: achieve) =====
   Save: S.ach = {got:{id:timestamp}, c:{counter:n}, title:'', mg:maxGoldSeen}
   Reward: +0.2% atk/hp/def/mag per achievement for every hero, capped at +15%. */
const ACH_CATS=[['all','ALL'],['cb','CMB'],['pr','PRG'],['wl','WLT'],['eg','END'],['sy','SYS'],['fn','???']];
let achCat='all',achLast=0,achN=0;
const ACH_Q=[];                       // unlocks waiting for a run to show them (not saved)

const achCnt=k=>(S.ach&&S.ach.c&&S.ach.c[k])||0;
const achInc=k=>{if(!S||!S.ach)return;S.ach.c[k]=(S.ach.c[k]||0)+1};
const achFlag=k=>{if(!S||!S.ach)return;S.ach.c[k]=1};
const achSum=o=>o?Object.values(o).reduce((a,b)=>a+(+b||0),0):0;
const achKills=()=>achSum(S.kills);
const achNm=()=>achSum(S.nmLog);
const achFam=fam=>{let n=0;for(const k in S.kills){if(typeof FAMOF!=='undefined'&&FAMOF[k]===fam)n+=S.kills[k]||0}return n};
// every cleared stage ends in its boss, so old saves get credit for those too
const achBoss=()=>Math.max(achCnt('boss'),S.cleared||0);
const achKid=k=>(S.kills&&S.kills[k])||0;
const achJobLvs=()=>{const out=[];for(const h of S.roster||[])for(const j in h.jobs||{})out.push((h.jobs[j]&&h.jobs[j].lv)||0);return out};
const achMaxLv=()=>Math.max(0,...achJobLvs());
const achJobsAt=t=>achJobLvs().filter(l=>l>=t).length;
const achHnm=()=>{let n=0;for(const k in (S.hnm||{}))n+=(S.hnm[k]&&S.hnm[k].kills)||0;return n};
const achRelicN=()=>Object.keys(S.relic||{}).filter(k=>S.relic[k]>0).length;
const achRelicMax=()=>Math.max(0,...Object.values(S.relic||{}).map(v=>+v||0));
const achMythic=()=>{let n=0;const cnt=it=>{if(it&&it.rar===4)n++};(S.bag||[]).forEach(cnt);for(const h of S.roster||[])for(const k of (typeof SLOTS!=='undefined'?SLOTS:[]))cnt(h.eq&&h.eq[k]);return n};
const achLb=()=>{try{return LBQ.length}catch(e){return 99}};
const achBlu=()=>window.MJ_BLU_TOTAL||24;
const achCons=()=>{const c=S.cons||{};return (c.potion||0)>=9&&(c.feather||0)>=9&&(c.elixir||0)>=9?1:0};
const achFull=()=>{const L=(typeof activeHeroes==='function'?activeHeroes():[]);return L.filter(h=>jl(h)>=50).length};
const achFull99=()=>{const L=(typeof activeHeroes==='function'?activeHeroes():[]);return L.filter(h=>jl(h)>=99).length};
const achBagFull=()=>{try{return S.bag.length>=bagMax()?1:0}catch(e){return 0}};
const achMaxGold=()=>Math.max(S.ach.mg||0,S.gold||0);

/* name, desc, v = current value, t = target (number or function). ti = title it unlocks. sec = hidden until unlocked */
const ACH=[
/* --- Combat (25) --- */
{id:'cb_k1',c:'cb',n:'First Blood',d:'Defeat 1 foe',v:achKills,t:1},
{id:'cb_k100',c:'cb',n:'Monster Hunter',d:'Defeat 100 foes',v:achKills,t:100},
{id:'cb_k1k',c:'cb',n:'Thousand Cuts',d:'Defeat 1,000 foes',v:achKills,t:1e3},
{id:'cb_k10k',c:'cb',n:'Ten Thousand Fangs',d:'Defeat 10,000 foes',v:achKills,t:1e4,ti:'the Foe Reaper'},
{id:'cb_k100k',c:'cb',n:"Scourge of Vana'diel",d:'Defeat 100,000 foes',v:achKills,t:1e5,ti:'the Scourge'},
{id:'cb_b1',c:'cb',n:'Boss Slayer',d:'Defeat 1 boss',v:achBoss,t:1},
{id:'cb_b10',c:'cb',n:'Boss Breaker',d:'Defeat 10 bosses',v:achBoss,t:10},
{id:'cb_b50',c:'cb',n:'Warlord',d:'Defeat 50 bosses',v:achBoss,t:50,ti:'the Warlord'},
{id:'cb_b200',c:'cb',n:'Bossbane',d:'Defeat 200 bosses',v:achBoss,t:200,ti:'the Bossbane'},
{id:'cb_e10',c:'cb',n:'Elite Hunter',d:'Defeat 10 elites',v:()=>achCnt('elite'),t:10},
{id:'cb_e100',c:'cb',n:'Elite Hunter II',d:'Defeat 100 elites',v:()=>achCnt('elite'),t:100},
{id:'cb_e1000',c:'cb',n:'Elite Hunter III',d:'Defeat 1,000 elites',v:()=>achCnt('elite'),t:1000,ti:'the Hunter'},
{id:'cb_nm1',c:'cb',n:'Named Foe',d:'Defeat 1 named monster (NM)',v:achNm,t:1},
{id:'cb_nm25',c:'cb',n:'Nemesis Stalker',d:'Defeat 25 NMs',v:achNm,t:25,ti:'the Stalker'},
{id:'cb_nm100',c:'cb',n:'NM Nightmare',d:'Defeat 100 NMs',v:achNm,t:100},
{id:'cb_nm500',c:'cb',n:'Legend of the Mats',d:'Defeat 500 NMs',v:achNm,t:500,ti:'the Legend'},
{id:'cb_beast',c:'cb',n:'Beast Tamer',d:'1,000 beast kills',v:()=>achFam('beast'),t:1e3},
{id:'cb_wyrm',c:'cb',n:'Wyrm Bane',d:'1,000 dragon and flyer kills',v:()=>achFam('wyrm'),t:1e3,ti:'the Wyrmbane'},
{id:'cb_undead',c:'cb',n:'Undead Purge',d:'1,000 undead kills',v:()=>achFam('undead'),t:1e3},
{id:'cb_arcana',c:'cb',n:'Arcana Breaker',d:'1,000 arcana kills',v:()=>achFam('arcana'),t:1e3},
{id:'cb_demon',c:'cb',n:'Demon Exorcist',d:'1,000 demon kills',v:()=>achFam('demon'),t:1e3},
{id:'cb_vermin',c:'cb',n:'Pest Control',d:'1,000 vermin kills',v:()=>achFam('vermin'),t:1e3},
{id:'cb_slime',c:'cb',n:'Slime Slayer',d:'Defeat 100 slimes',v:()=>achKid('slime'),t:100,ti:'the Slime Slayer'},
{id:'cb_wolf',c:'cb',n:'Wolf Warden',d:'Defeat 250 wolves',v:()=>achKid('wolf'),t:250,ti:'the Wolf Warden'},
{id:'cb_dragon',c:'cb',n:'Dragonslayer',d:'Defeat 100 dragons',v:()=>achKid('dragon'),t:100},

/* --- Progress (17) --- */
{id:'pr_s1',c:'pr',n:'First Steps',d:'Clear 1 stage',v:()=>S.cleared||0,t:1},
{id:'pr_s5',c:'pr',n:'Rising Road',d:'Clear 5 stages',v:()=>S.cleared||0,t:5},
{id:'pr_s10',c:'pr',n:'Ten Lands',d:'Clear 10 stages',v:()=>S.cleared||0,t:10},
{id:'pr_s25',c:'pr',n:'Quarter Crusade',d:'Clear 25 stages',v:()=>S.cleared||0,t:25},
{id:'pr_s50',c:'pr',n:'Conqueror',d:'Clear all 50 stages',v:()=>S.cleared||0,t:50,ti:'the Conqueror'},
{id:'pr_c1',c:'pr',n:'Cycle Breaker',d:'Reach cycle 2',v:()=>S.cycle||0,t:1},
{id:'pr_c2',c:'pr',n:'Second Turn',d:'Reach cycle 3',v:()=>S.cycle||0,t:2},
{id:'pr_c5',c:'pr',n:'Eternal Grinder',d:'Reach cycle 6',v:()=>S.cycle||0,t:5,ti:'the Eternal'},
{id:'pr_l30',c:'pr',n:'Seasoned',d:'A job reaches Lv 30',v:achMaxLv,t:30},
{id:'pr_l50',c:'pr',n:'Veteran',d:'A job reaches Lv 50',v:achMaxLv,t:50},
{id:'pr_l75',c:'pr',n:'Elder',d:'A job reaches Lv 75',v:achMaxLv,t:75},
{id:'pr_l99',c:'pr',n:'Maxed Out',d:'A job reaches Lv 99',v:achMaxLv,t:99,ti:'the Maxed'},
{id:'pr_j5',c:'pr',n:'Jack of All Jobs',d:'5 jobs at Lv 50+',v:()=>achJobsAt(50),t:5},
{id:'pr_j15',c:'pr',n:'Versatile',d:'15 jobs at Lv 50+',v:()=>achJobsAt(50),t:15},
{id:'pr_j30',c:'pr',n:'Job Collector',d:'30 jobs at Lv 50+',v:()=>achJobsAt(50),t:30,ti:'the Jack-of-All'},
{id:'pr_m1',c:'pr',n:'Master of One',d:'A job at Lv 99',v:()=>achJobsAt(99),t:1},
{id:'pr_m10',c:'pr',n:'Ten Masters',d:'10 jobs at Lv 99',v:()=>achJobsAt(99),t:10,ti:'the Master'},

/* --- Wealth (7) --- */
{id:'wl_10k',c:'wl',n:'Pocket Money',d:'Hold 10K gold at once',v:achMaxGold,t:1e4},
{id:'wl_1m',c:'wl',n:'Millionaire',d:'Hold 1M gold at once',v:achMaxGold,t:1e6},
{id:'wl_100m',c:'wl',n:'Hundred Million',d:'Hold 100M gold at once',v:achMaxGold,t:1e8,ti:'the Moneybags'},
{id:'wl_10b',c:'wl',n:'Gil Baron',d:'Hold 10B gold at once',v:achMaxGold,t:1e10,ti:'the Gil Baron'},
{id:'wl_mat',c:'wl',n:'Materia Hoarder',d:'Own 100 materia',v:()=>(S.gems||[]).length,t:100},
{id:'wl_stock',c:'wl',n:'Fully Stocked',d:'9 of each potion, feather and elixir',v:achCons,t:1},
{id:'wl_shard',c:'wl',n:'Shard Keeper',d:'Hold 1,000 shards',v:()=>S.shards||0,t:1000},

/* --- Endgame (13) --- */
{id:'eg_t10',c:'eg',n:'Tower Climber',d:'Reach floor 10 of the tower',v:()=>(S.tower&&S.tower.best)||0,t:10},
{id:'eg_t50',c:'eg',n:'Sky-High',d:'Reach floor 50 of the tower',v:()=>(S.tower&&S.tower.best)||0,t:50},
{id:'eg_t100',c:'eg',n:'Top of the Tower',d:'Reach floor 100 of the tower',v:()=>(S.tower&&S.tower.best)||0,t:100,ti:'the Ascendant'},
{id:'eg_d1',c:'eg',n:'Dynamis Diver',d:'Clear Dynamis once',v:()=>S.dynClr||0,t:1},
{id:'eg_d5',c:'eg',n:'Dynamis Veteran',d:'Clear Dynamis 5 times',v:()=>S.dynClr||0,t:5},
{id:'eg_d10',c:'eg',n:'Dynamis Legend',d:'Clear Dynamis 10 times',v:()=>S.dynClr||0,t:10,ti:'the Dynamo'},
{id:'eg_lb',c:'eg',n:'Limit Breaker',d:'Finish every Limit Break',v:()=>((S.lb||0)>=achLb()?1:0),t:1},
{id:'eg_h10',c:'eg',n:'HNM Hunter',d:'Defeat 10 land HNMs',v:achHnm,t:10},
{id:'eg_h100',c:'eg',n:'World Bane',d:'Defeat 100 land HNMs',v:achHnm,t:100,ti:'the World Bane'},
{id:'eg_rm',c:'eg',n:'Relic Master',d:'Raise a relic to stage 3',v:()=>(achRelicMax()>=3?1:0),t:1},
{id:'eg_rc',c:'eg',n:'Relic Collector',d:'Own 5 relics',v:achRelicN,t:5},
{id:'eg_myth',c:'eg',n:'Mythic Find',d:'Own a Mythic item',v:()=>(achMythic()>0?1:0),t:1},
{id:'eg_fp',c:'eg',n:'Full Power',d:'Six active heroes at Lv 99',v:achFull99,t:6},

/* --- Systems, from other modules (25) --- */
{id:'sy_sc1',c:'sy',n:'Skillchain!',d:'Make a skillchain',v:()=>achCnt('sc'),t:1},
{id:'sy_sc100',c:'sy',n:'Chain Reaction',d:'Make 100 skillchains',v:()=>achCnt('sc'),t:100},
{id:'sy_sc1k',c:'sy',n:'Chainmaster',d:'Make 1,000 skillchains',v:()=>achCnt('sc'),t:1000,ti:'the Chainmaster'},
{id:'sy_mb1',c:'sy',n:'Magic Burst',d:'Land a magic burst',v:()=>achCnt('mb'),t:1},
{id:'sy_mb100',c:'sy',n:'Burst Mage',d:'Land 100 magic bursts',v:()=>achCnt('mb'),t:100},
{id:'sy_blu1',c:'sy',n:'Blue Learner',d:'Learn a blue spell',v:()=>achCnt('blu'),t:1},
{id:'sy_blu8',c:'sy',n:'Blue Scholar',d:'Learn 8 blue spells',v:()=>achCnt('blu'),t:8},
{id:'sy_bluall',c:'sy',n:'Blue Magic Master',d:'Learn every blue spell',v:()=>achCnt('blu'),t:achBlu,ti:'the Blue Sage'},
{id:'sy_cr1',c:'sy',n:'Apprentice Crafter',d:'Craft 1 item',v:()=>achCnt('craft'),t:1},
{id:'sy_cr50',c:'sy',n:'Journeyman Crafter',d:'Craft 50 items',v:()=>achCnt('craft'),t:50},
{id:'sy_cr500',c:'sy',n:'Master Crafter',d:'Craft 500 items',v:()=>achCnt('craft'),t:500,ti:'the Artisan'},
{id:'sy_hq',c:'sy',n:'High Quality',d:'Craft 10 HQ items',v:()=>achCnt('craftHQ'),t:10},
{id:'sy_g50',c:'sy',n:'Gatherer',d:'Gather 50 materials',v:()=>achCnt('gather'),t:50},
{id:'sy_g500',c:'sy',n:'Pathfinder',d:'Gather 500 materials',v:()=>achCnt('gather'),t:500},
{id:'sy_rr1',c:'sy',n:'Chocobo Jockey',d:'Enter a chocobo race',v:()=>achCnt('raceRun'),t:1,ti:'Chocobo Jockey'},
{id:'sy_rr25',c:'sy',n:'Stable Regular',d:'Enter 25 chocobo races',v:()=>achCnt('raceRun'),t:25},
{id:'sy_rw1',c:'sy',n:'First Place',d:'Win a chocobo race',v:()=>achCnt('raceWin'),t:1},
{id:'sy_rw10',c:'sy',n:"Winner's Circle",d:'Win 10 chocobo races',v:()=>achCnt('raceWin'),t:10},
{id:'sy_rw50',c:'sy',n:'Grand Champion',d:'Win 50 chocobo races',v:()=>achCnt('raceWin'),t:50,ti:'the Champion'},
{id:'sy_f1',c:'sy',n:'Home Sweet Home',d:'Gain a piece of furniture',v:()=>achCnt('furn'),t:1},
{id:'sy_f10',c:'sy',n:'Interior Designer',d:'Gain 10 pieces of furniture',v:()=>achCnt('furn'),t:10},
{id:'sy_bw1',c:'sy',n:'Invasion Repelled',d:'Win a Besieged invasion',v:()=>achCnt('bsgWin'),t:1},
{id:'sy_bw10',c:'sy',n:'Shield of the Realm',d:'Win 10 Besieged invasions',v:()=>achCnt('bsgWin'),t:10,ti:'the Shieldbearer'},
{id:'sy_sj1',c:'sy',n:'Sidekick',d:'Set a subjob',v:()=>achCnt('subjob'),t:1},
{id:'sy_sj10',c:'sy',n:'Job Juggler',d:'Set a subjob 10 times',v:()=>achCnt('subjob'),t:10},

/* --- Secret (4) --- */
{id:'fn_lone',c:'fn',n:'Lone Wolf',d:'Clear a stage with one hero left standing',v:()=>achCnt('lone'),t:1,sec:1},
{id:'fn_sprint',c:'fn',n:'Sprint',d:'Clear a stage in under 3 minutes',v:()=>achCnt('sprint'),t:1,sec:1},
{id:'fn_house',c:'fn',n:'Full House',d:'Six active heroes at Lv 50+',v:achFull,t:6,sec:1},
{id:'fn_bag',c:'fn',n:'Bag of Holding',d:'Fill your bag to the brim',v:achBagFull,t:1,sec:1,ti:'the Hoarder'}
];
const achById=id=>ACH.find(a=>a.id===id);
const achTgt=a=>typeof a.t==='function'?a.t():a.t;
const achVal=a=>{try{return +a.v()||0}catch(e){return 0}};
const achBonus=()=>Math.min(.15,.002*achN);
const achTitles=()=>ACH.filter(a=>a.ti&&S.ach.got[a.id]);

function achFlush(){if(!G||!ACH_Q.length)return;const q=ACH_Q.splice(0);
 if(q.length===1){ban('Achievement: '+q[0].n,'#ffe080');rlog('ach','rc','Achievement: '+q[0].n)}
 else{ban(q.length+' ACHIEVEMENTS UNLOCKED!','#ffe080');rlog('ach','rc',q.length+' achievements unlocked (ACHIEVE tab)')}
 sfx('lvl')}

function achCheck(force){
 if(!S||!S.ach)return;const now=Date.now();if(!force&&now-achLast<1000)return;achLast=now;
 const A=S.ach,mg=achMaxGold();if(mg>(A.mg||0))A.mg=mg;
 const fresh=[];
 for(const a of ACH){if(A.got[a.id])continue;if(achVal(a)>=achTgt(a)){A.got[a.id]=now;fresh.push(a)}}
 if(fresh.length){achN=Object.keys(A.got).length;save();ACH_Q.push(...fresh)}
 achFlush()}

function achPage(){
 achCheck(true);
 const A=S.ach,got=Object.keys(A.got).length,pct=(achBonus()*100).toFixed(2);
 const list=ACH.filter(a=>achCat==='all'||a.c===achCat).map(a=>{const g=A.got[a.id],sec=a.sec&&!g;
  const t=achTgt(a),v=achVal(a),name=sec?'???':a.n,desc=sec?'Secret achievement':a.d;
  const det=g?'Unlocked '+new Date(g).toISOString().slice(0,10):nf(Math.min(v,t))+'/'+nf(t);
  return `<div class="it"><div>${esc(name)}${a.ti&&!sec?` <small style="color:var(--acc)">Title: ${esc(a.ti)}</small>`:''}<small>${esc(desc)} · ${det}</small></div><b class="${g?'ok':'hint'}">${g?'OK':''}</b></div>`}).join('');
 const titles=achTitles(),tl=titles.map((a,i)=>`<div class="it"><div>${esc(a.ti)}<small>From ${esc(a.n)}</small></div><button data-ac-title="${i}" ${A.title===a.ti?'disabled':''}>${A.title===a.ti?'ACTIVE':'SET'}</button></div>`).join('');
 return `<div class="wb"><b style="color:var(--acc)">${got}/${ACH.length} unlocked</b><small class="hint" style="display:block">Bonus +${pct}% ATK HP DEF MAG (max +15%)</small><small class="hint" style="display:block">Title: ${A.title?esc(A.title):'none'}</small></div>
 <div style="display:flex;flex-wrap:wrap;gap:3px;margin:6px 0">${ACH_CATS.map(([k,l])=>`<button data-ac-cat="${k}" class="${achCat===k?'':'alt'}" style="font-size:7px;min-height:30px;padding:2px 6px">${l}</button>`).join('')}</div>
 ${list}
 <div class="wb" style="margin-top:8px"><b style="color:var(--acc)">Titles</b><small class="hint" style="display:block">Pick one. It shows at the top of this page.</small></div>
 <div class="it"><div>No title<small>Hide your title</small></div><button data-ac-title="-1" ${A.title?'':'disabled'}>${A.title?'CLEAR':'ACTIVE'}</button></div>
 ${tl||'<p class="hint">Unlock achievements to earn titles.</p>'}`}

function achBind(O){
 O.querySelectorAll('[data-ac-cat]').forEach(b=>b.onclick=()=>{achCat=b.dataset.acCat;draw()});
 O.querySelectorAll('[data-ac-title]').forEach(b=>b.onclick=()=>{const i=+b.dataset.acTitle,L=achTitles();S.ach.title=i<0?'':(L[i]?L[i].ti:S.ach.title);save();draw()})}

/* ---- hooks ---- */
modOn('init',()=>{
 S.ach=S.ach||{};S.ach.got=S.ach.got||{};S.ach.c=S.ach.c||{};if(typeof S.ach.title!=='string')S.ach.title='';S.ach.mg=S.ach.mg||0;
 achN=Object.keys(S.ach.got).length;achCheck(true)});
modOn('calc',(h,s,fx)=>{if(!achN)return;const b=achBonus();fx.atkP+=b;fx.hpP+=b;fx.defP+=b;fx.magP+=b});
modOn('kill',f=>{if(f){if(f.kind===2)achInc('boss');else if(f.kind===1)achInc('elite')}achCheck()});
modOn('finish',()=>{if(!G||G.ev||G.dyn||G.tower)return;
 const up=(G.mem||[]).filter(m=>!m.ko).length;
 if((G.mem||[]).length>=2&&up===1)achFlag('lone');
 if(G.t<=180)achFlag('sprint');
 achCheck(true)});
modOn('runStart',()=>achCheck(true));
modOn('tick',()=>{achCheck();if(ACH_Q.length)achFlush()});
modOn('sc',()=>{achInc('sc');achCheck(true)});
modOn('mb',()=>{achInc('mb');achCheck(true)});
modOn('bluLearn',()=>{achInc('blu');achCheck(true)});
modOn('craft',(kind,q)=>{achInc('craft');if(q===1)achInc('craftHQ');achCheck(true)});
modOn('gather',()=>{achInc('gather');achCheck(true)});
modOn('raceRun',()=>{achInc('raceRun');achCheck(true)});
modOn('raceWin',place=>{if(place===1){achInc('raceWin');achCheck()}});
modOn('furniture',()=>{achInc('furn');achCheck(true)});
modOn('besieged',won=>{achInc(won?'bsgWin':'bsgLoss');achCheck(true)});
modOn('subjob',()=>{achInc('subjob');achCheck(true)});
modTab('ach','ACHIEVE',achPage,achBind);
window.MJ_ACH={got:()=>Object.keys(S.ach.got).length,bonus:achBonus,queued:()=>ACH_Q.length};
}
