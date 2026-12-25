/* Subjobs (FFXI support jobs). Save branch: S.sub = {unlocked, set, ab, quest}. */
{
const SJ_QN=150, SJ_LV=18;
const sjS=()=>{const s=S.sub=S.sub||{};s.unlocked=s.unlocked||{};s.set=s.set||{};s.ab=s.ab||{};s.quest=s.quest||{};return s};
// support level: min(main level / 2, level in the support job); 0 if none, or the support job is the main job
const sjLv=h=>{const s=sjS(),j=s.set[h.id];if(!j||j===h.job||!s.unlocked[h.id]||!h.jobs||!h.jobs[j]||!h.jobs[h.job])return 0;
  return Math.max(0,Math.min(Math.floor(jl(h)/2),h.jobs[j].lv,50))};
const sjSlots=h=>jl(h)>=60?2:1;
// support abilities this hero may use at their support level, highest level first
const sjEligible=(h,lv)=>{const j=sjS().set[h.id];return AB.filter(a=>a.c===j&&a.lv<=lv&&!a.pas&&ABI[a.id]===a).sort((a,b)=>b.lv-a.lv)};
// chosen support abilities; default = the highest-level eligible ones
const sjAbList=h=>{const s=sjS(),lv=sjLv(h);if(!lv)return[];const el=sjEligible(h,lv),ok=new Set(el.map(a=>a.id));
  if(!s.ab[h.id])return el.slice(0,sjSlots(h)).map(a=>a.id);
  return s.ab[h.id].filter(id=>ok.has(id)).slice(0,sjSlots(h))};
const sjOpts=h=>[null,...JOBS.filter(j=>j!==h.job&&h.jobs[j])];
const sjRefresh=()=>{if(G&&G.mem&&G.state!=='done'&&G.state!=='wiped')rebuildParty();save();draw()};
const sjCost=()=>gp(500);
// abs runs every frame, so cache the chosen ability list per hero
const sjMemo={};
const sjAbCached=h=>{const s=sjS(),lv=sjLv(h);if(!lv)return[];const key=h.id+'|'+s.set[h.id]+'|'+lv+'|'+sjSlots(h)+'|'+JSON.stringify(s.ab[h.id]||null);
  const m=sjMemo[h.id];if(m&&m.k===key)return m.v;const v=sjAbList(h);sjMemo[h.id]={k:key,v};return v};

modOn('init',()=>{sjS()});

// support stats, half of the support job's fx, and a flat HP bonus of 0.1% per support level
modOn('calc',(h,s,fx)=>{const L=sjLv(h);if(!L)return;const j=sjS().set[h.id],b=base(j,L-1);
  s.hp+=b.hp*.25;s.atk+=b.atk*.25;s.def+=b.def*.25;s.mag+=b.mag*.25;
  const cf=CLS[j].fx;if(cf)for(const k in cf)fx[k]=(fx[k]||0)+cf[k]*.5;
  fx.hpP+=.001*L});

// support abilities join the hero's usable list
modOn('abs',(list,h)=>{const ids=sjAbCached(h);if(!ids.length)return list;const out=list.slice();for(const id of ids)if(ABI[id]&&!out.includes(id))out.push(id);return out});

// quest: 150 kills while the hero is in the active party
modOn('kill',()=>{const s=sjS();for(const id of S.active){const q=s.quest[id];if(!q||s.unlocked[id]||q.kills>=SJ_QN)continue;q.kills++}});

const sjHero=id=>hero(id);
const sjRow=h=>{const s=sjS(),L=sjLv(h),sup=s.set[h.id],q=s.quest[h.id],ok=!!s.unlocked[h.id];
  let quest;
  if(ok)quest=`<div class="it"><div><small style="color:var(--mut)">Support job unlocked</small></div></div>`;
  else if(q&&q.kills>=SJ_QN)quest=`<div class="it"><div>Quest done<small>Pay ${nf(sjCost())} gold to unlock</small></div><button data-sj-pay="${h.id}" ${S.gold>=sjCost()?'':'disabled'}>UNLOCK</button></div>`;
  else if(q)quest=`<div class="it"><div>Quest<small>${q.kills}/${SJ_QN} kills in party</small></div><button disabled>${q.kills}/${SJ_QN}</button></div>`;
  else quest=`<div class="it"><div>Quest<small>${SJ_QN} kills in party, needs Lv ${SJ_LV}</small></div><button data-sj-acc="${h.id}" ${jl(h)>=SJ_LV?'':'disabled'}>${jl(h)>=SJ_LV?'ACCEPT':'LV '+SJ_LV}</button></div>`;
  let body='';
  if(!ok)body=`<p class="hint">Finish the quest to set a support job.</p>`;
  else{
    const opts=sjOpts(h);
    body+=`<div class="it"><div>Support: <b style="color:var(--acc)">${sup?CLS[sup].sh+' Lv '+h.jobs[sup].lv:'NONE'}</b>${L?`<small>+25% of ${CLS[sup].sh} Lv ${L} stats, +${(L/10).toFixed(1)}% HP</small>`:'<small>Set a job to gain its stats</small>'}</div><button data-sj-job="${h.id}" ${opts.length<2?'disabled':''}>NEXT JOB</button></div>`;
    if(sup){
      const el=sjEligible(h,L),cur=sjAbList(h),slots=sjSlots(h);
      if(!el.length)body+=`<p class="hint">No ${CLS[sup].sh} abilities up to Lv ${L}.</p>`;
      else body+=`<div class="lab">Support abilities ${cur.length}/${slots}</div><div class="picks">${el.map(a=>{const on=cur.includes(a.id),full=!on&&cur.length>=slots;
        return `<button class="pk" data-sj-ab="${h.id}|${a.id}" ${full?'disabled':''} style="${on?'border-color:var(--acc)':''}"><b>${esc(a.n)}</b><small>Lv ${a.lv} · ${a.cd}s${on?' · ON':''}</small></button>`}).join('')}</div>`;
    }
  }
  return `<div class="wb"><b style="color:var(--acc)">${esc(h.name)} · ${CLS[h.job].sh} Lv ${jl(h)}</b>${quest}${body}</div>`};

modTab('sub','SUPPORT',()=>{const hs=activeHeroes();if(!hs.length)return'<p class="hint">No party.</p>';
  return `<p class="hint">Support jobs add part of another job's stats and one or two of its abilities. Support level is half your main level, capped by the support job's level.</p>`+hs.map(sjRow).join('')},
(O)=>{const s=sjS();
  O.querySelectorAll('[data-sj-acc]').forEach(b=>b.onclick=()=>{const h=sjHero(b.dataset.sjAcc);if(!h||s.unlocked[h.id]||s.quest[h.id]||jl(h)<SJ_LV)return;s.quest[h.id]={kills:0};save();draw()});
  O.querySelectorAll('[data-sj-pay]').forEach(b=>b.onclick=()=>{const h=sjHero(b.dataset.sjPay),q=s.quest[b.dataset.sjPay];if(!h||!q||q.kills<SJ_QN||S.gold<sjCost())return;S.gold-=sjCost();s.unlocked[h.id]=true;delete s.quest[h.id];sfx('coin');save();draw()});
  O.querySelectorAll('[data-sj-job]').forEach(b=>b.onclick=()=>{const h=sjHero(b.dataset.sjJob);if(!h||!s.unlocked[h.id])return;const opts=sjOpts(h);if(opts.length<2)return;
    const nx=opts[(opts.indexOf(s.set[h.id]||null)+1)%opts.length];if(nx)s.set[h.id]=nx;else delete s.set[h.id];delete s.ab[h.id];if(nx)modFire('subjob',h.id,nx);sjRefresh()});
  O.querySelectorAll('[data-sj-ab]').forEach(b=>b.onclick=()=>{const [hid,aid]=b.dataset.sjAb.split('|'),h=sjHero(hid);if(!h)return;const cur=sjAbList(h);let nx;
    if(cur.includes(aid))nx=cur.filter(x=>x!==aid);else if(cur.length<sjSlots(h))nx=[...cur,aid];else return;
    s.ab[h.id]=nx;sjRefresh()});
});
}
