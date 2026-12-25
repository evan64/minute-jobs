{
// ===== Skillchains and Magic Bursts (FFXI style) =====
// Weapon skills (WS) carry two skillchain properties; a WS landing within 5s of
// the previous WS forms a skillchain when a (prev prop, new prop) pair is valid.
// A chain opens a 4s Magic Burst window for its elements; spells with a matching
// element get +50% damage. Spells matching the current Vana'diel weather get +15%.
const SC_PROPS=['Liquefaction','Scission','Reverberation','Detonation','Induration','Impaction','Transfixion','Compression'];
const SC_TAB={'Liquefaction|Scission':'Scission','Liquefaction|Impaction':'Fusion','Scission|Liquefaction':'Liquefaction','Scission|Detonation':'Detonation','Reverberation|Induration':'Induration','Reverberation|Impaction':'Impaction','Detonation|Compression':'Gravitation','Detonation|Scission':'Scission','Induration|Compression':'Compression','Induration|Reverberation':'Fragmentation','Impaction|Liquefaction':'Liquefaction','Impaction|Detonation':'Detonation','Transfixion|Compression':'Compression','Transfixion|Scission':'Distortion','Compression|Transfixion':'Transfixion','Compression|Detonation':'Detonation'};
// level-2 results closed by their partner make level-3 results
const SC_L3={'Fusion|Fragmentation':'Light','Fragmentation|Fusion':'Light','Gravitation|Distortion':'Darkness','Distortion|Gravitation':'Darkness'};
const SC_LV={Fusion:2,Fragmentation:2,Gravitation:2,Distortion:2,Light:3,Darkness:3};
const SC_FRAC=[0,.5,.75,1];
// elements that open a Magic Burst window per chain result
const SC_WIN={Liquefaction:['fire'],Scission:['earth'],Reverberation:['water'],Detonation:['wind'],Induration:['ice'],Impaction:['lightning'],Transfixion:['light'],Compression:['dark'],Fusion:['fire','light'],Fragmentation:['wind','lightning'],Gravitation:['earth','dark'],Distortion:['water','ice'],Light:['fire','wind','lightning','light'],Darkness:['earth','water','ice','dark']};
const SC_ELP={Liquefaction:'fire',Scission:'earth',Reverberation:'water',Detonation:'wind',Induration:'ice',Impaction:'lightning',Transfixion:'light',Compression:'dark'};
const SC_EL=['fire','ice','wind','earth','lightning','water','light','dark'];
// keyword hints for weapon skill properties (first match wins, else hash)
const SC_WKW=[[/slash|cut|blade|sabre|saber|shuri|sword|iai|moonlit|sickle|edge/i,'Scission'],[/hammer|smash|smite|quake|blow|fist|maul|bash|mace|judge|crush/i,'Impaction'],[/arrow|shot|pierc|eye|bind|throw|flurry|barrage|rampage|strike/i,'Transfixion'],[/dark|drain|soul|doom|feast|finale|death/i,'Compression'],[/fire|blaze|katon|flame|burn|blossom|flare/i,'Liquefaction'],[/ice|frost|freez|diamond|snow/i,'Induration'],[/wind|gust|aero|tornado|mirror/i,'Detonation'],[/water|flood|tide|tsunami|wave|rain/i,'Reverberation']];
// keyword hints for spell elements
const SC_EKW=[[/fire|flare|katon|burn|ifrit|hellfire|blaze/i,'fire'],[/blizzard|ice|frost|shiva|diamond|freez/i,'ice'],[/thunder|bolt|spark|lightning|hammer/i,'lightning'],[/aero|wind|tornado|gust|air/i,'wind'],[/stone|quake|earth|rock|landslide|titan/i,'earth'],[/water|flood|tsunami|aqua|drown/i,'water'],[/holy|banish|cure|cura|sanct|grace|light|flash|aura/i,'light'],[/drain|bio|dark|death|doom|feast|ray/i,'dark']];
const SC_CASTER=new Set(['black','white','sage','summoner','scholar','geo','bard']);
const SC_MIX=new Set(['red','blue','rune']);
const SC_DMG_RE=/\dx|attack|magic|arrow|blow|maul|dam|hit|strike|blast|bolt|cut|slash|jump|breath|ray|howl|flare|burn|dust|finish|wave|fist|blade|shuri|bite|spark|drain|quake|tornado|hellfire|diamond|megaflare|sic/i;

const scHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const SC_FOL={};
for(const k in SC_TAB){const [a,b]=k.split('|');(SC_FOL[a]=SC_FOL[a]||[]).push(b)}
const scS=()=>{S.sc=S.sc||{chains:{},mb:0,best:0};S.sc.chains=S.sc.chains||{};S.sc.mb=S.sc.mb||0;S.sc.best=S.sc.best||0;return S.sc};

// damaging active ability (not passive, buff, heal or revive)
const scDmg=a=>!!a&&!a.pas&&(a.t==='front'||a.t==='seen'||a.t==='seen3')&&SC_DMG_RE.test(a.d||'');
const scIsSpell=(m,a)=>{if(!a||a.pas||/^(aws_|sig_)/.test(a.id))return false;if(SC_CASTER.has(a.c))return true;if(SC_MIX.has(a.c))return !!(m&&m.s&&m.s.mag>m.s.atk);return false};

const scWsCache={};
function scWsProps(id,name){
 if(scWsCache[id])return scWsCache[id];
 const t=(name||'')+' '+id;let p0=-1;
 for(const [re,pn] of SC_WKW){if(re.test(t)){p0=SC_PROPS.indexOf(pn);break}}
 const h=scHash(id);if(p0<0)p0=h%8;
 const fol=SC_FOL[SC_PROPS[p0]]||[];
 let p1=(h>>>4)%2===0&&fol.length?SC_PROPS.indexOf(fol[(h>>>8)%fol.length]):(p0+1+((h>>>12)%7))%8;
 if(p1===p0)p1=(p0+1)%8;
 return scWsCache[id]=[SC_PROPS[p0],SC_PROPS[p1]];
}
const scSpCache={};
function scSpellEl(id,name){
 if(scSpCache[id])return scSpCache[id];
 const t=name||'';let el=null;
 for(const [re,e] of SC_EKW){if(re.test(t)){el=e;break}}
 if(!el)el=SC_EL[scHash(id)%8];
 return scSpCache[id]=el;
}
// {sp:true,el} for spells, {sp:false,props} for weapon skills, null if not damaging
function scKind(m,id){
 const a=ABI[id];if(!scDmg(a))return null;
 if(scIsSpell(m,a))return {sp:true,el:scSpellEl(id,a.n)};
 return {sp:false,props:scWsProps(id,a.n)};
}
function scPair(prev,props){
 for(const a of prev)for(const b of props){const r=SC_TAB[a+'|'+b];if(r)return r}
 return null;
}

modOn('init',()=>{scS()});

// accumulate the front-foe damage of the caster's current cast; boost spells
modOn('foeDmg',(d,f,c)=>{
 if(G&&G.scIn)return G.scFix; // chain bonus lands as-is (it was already fully multiplied)
 if(!G||!c||c!==G.caster||!G.castId)return;
 let k=c.scK;
 if(!k||k.n!==c.castN||k.id!==G.castId){k={n:c.castN,id:G.castId,acc:0,mb:0,kind:scKind(c,G.castId)};c.scK=k}
 if(!k.kind)return;
 if(k.kind.sp){
  let v=d;const el=k.kind.el;
  if(window.MJ_VT){const w=MJ_VT.now();if(w.element&&w.element===el)v*=1.15}
  const o=G.scO;
  if(o&&G.t-o.t<4&&SC_WIN[o.res]&&SC_WIN[o.res].includes(el)){
   v*=1.5;
   if(!k.mb){k.mb=1;scS().mb++;pop('Magic Burst!',W/2,36,'#ffe080');modFire('mb',el)}
  }
  return v;
 }
 if(f&&f===foeAt(G.p+G.dir))k.acc+=d;
 return;
});

// a weapon skill resolved: check the chain with the previous weapon skill
modOn('cast',(m,id,a)=>{
 if(!G||!m)return;
 const kind=scKind(m,id);if(!kind||kind.sp)return;
 const k=m.scK&&m.scK.n===m.castN?m.scK:null;
 const total=k?k.acc:0;
 const prev=G.scL;
 if(total>0&&prev&&G.t-prev.t<=5){
  let res=scPair(prev.props,kind.props);
  const o=G.scO;
  const l3=res&&o&&G.t-o.t<=5&&SC_L3[o.res+'|'+res];
  // one chain per 10s (keeps chains to a few a minute); a level-3 closer may always follow
  const ready=G.scChainT==null||G.t-G.scChainT>=10;
  if(res&&(ready||l3)){
   G.scChainT=G.t;
   let name=res,lv=SC_LV[res]||1;
   if(l3){name=SC_L3[o.res+'|'+res];lv=3}
   const bonus=Math.round(total*SC_FRAC[lv]);
   G.scIn=true;G.scFix=bonus;
   try{hitF(bonus)}finally{G.scIn=false}
   G.scO={res:name,lv,t:G.t};
   const st=scS();st.chains[name]=(st.chains[name]||0)+1;st.best=Math.max(st.best,bonus);
   const fr=FF();
   ban('Skillchain: '+name,'#ffe080');
   pop(name+' +'+nf(bonus),W/2,28,'#ffe080');
   burst(fr?px(fr.pos)+12:W/2,GY-30,'#ffe080',14);
   sfx('lvl');
   modFire('sc',name);
  }
 }
 G.scL={t:G.t,props:kind.props};
});

// LIFE page
modTab('sc','CHAINS',()=>{
 const st=scS();
 let rows='';
 for(const h of activeHeroes()){
  const s=calc(h);
  const list=eqAbs(h).filter(id=>scDmg(ABI[id])).map(id=>{
   const kd=scKind({s},id);
   return ABI[id].n+' ('+(kd.sp?kd.el:kd.props.join('+'))+')';
  });
  rows+=`<div class="it"><div>${esc(h.name)}<small>${CLS[h.job].sh} · ${list.join(' · ')||'no damaging abilities'}</small></div></div>`;
 }
 const pairs=SC_PROPS.map(p=>`<small><b>${p}</b> → ${(SC_FOL[p]||[]).map(b=>b+' = '+SC_TAB[p+'|'+b]).join(' · ')}</small>`).join('<br>');
 const cnt=Object.entries(st.chains).map(([k,v])=>`${k} ×${v}`).join(' · ')||'none yet';
 return `<div class="wb"><b style="color:var(--acc);display:block">Skillchains</b><small class="hint">Two weapon skills within 5s, with a valid pair of properties, chain. Close deals 50% (level 1), 75% (level 2) or 100% (Light/Darkness) of the closing skill's damage. Spells gain +50% Magic Burst for 4s in the chain's elements.</small></div>
 ${rows||'<p class="hint">No active party.</p>'}
 <div class="wb"><b style="color:var(--acc)">Valid pairs</b><small class="hint">First property → second property = chain</small><small>${pairs}</small></div>
 <div class="wb"><b style="color:var(--acc)">Lifetime</b><small>Bursts: ${nf(st.mb)} · Best chain: ${nf(st.best)}</small><small>${esc(cnt)}</small></div>`;
},()=>{});
}
