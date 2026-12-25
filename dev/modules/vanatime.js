{
// ===== Vana'diel time, day/night and weather =====
// 1 Vana'diel hour = 1 real minute (a day = 24 real minutes). Night is 20:00-05:59.
// Weather per region changes every 8 real minutes (deterministic hash of region + slot).
const VT_REGNAMES=['Greenfield','Goblin Wood','Bat Cavern','Bone Ruins','Ember Peak','Giant Steppe','Shadow Keep','Frost Hollow','Clock Tower','Void'];
const VT_WX=[
 [['clear',null],['sunny','light'],['rain','water'],['wind','wind']],
 [['clear',null],['rain','water'],['fog',null]],
 [['clear',null],['gloom','dark']],
 [['clear',null],['sandstorm','earth'],['heat','fire']],
 [['heat','fire'],['clear',null]],
 [['wind','wind'],['thunder','lightning'],['clear',null]],
 [['gloom','dark'],['clear',null]],
 [['snow','ice'],['blizzard','ice'],['clear',null]],
 [['clear',null],['thunder','lightning']],
 [['aurora','light'],['gloom','dark']]
];
const VT_SLOT=8*60000;
const vtHash=(a,b)=>{let h=2166136261^a;h=Math.imul(h^b,16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return h>>>0};
function vtWeather(reg,slot){const t=VT_WX[reg]||VT_WX[0];const e=t[vtHash(reg*7919+1,slot)%t.length];return {name:e[0],element:e[1]}}
function vtClock(ms){
 const hf=((ms==null?Date.now():ms)/60000)%24;
 const hour=Math.floor(hf),min=Math.floor((hf-hour)*60);
 const night=hour>=20||hour<6;
 return {hour,min,night,dusk:hour>=18&&hour<20,dawn:hour>=6&&hour<8};
}
function vtNow(reg){
 const ms=Date.now();
 const r=reg==null?(G&&G.st&&G.st.reg!=null?G.st.reg:0):reg;
 const c=vtClock(ms);
 const w=vtWeather(r,Math.floor(ms/VT_SLOT));
 return {hour:c.hour,min:c.min,night:c.night,dusk:c.dusk,dawn:c.dawn,day:!c.night,reg:r,weather:w.name,element:w.element};
}
window.MJ_VT={now:vtNow};
const vtPad=n=>(n<10?'0':'')+n;
const vtClockStr=c=>vtPad(c.hour)+':'+vtPad(c.min);

// effects: night foes hit harder and party earns more XP; day gives +5% gold
modOn('taken',(a)=>{if(typeof a!=='number')return;if(vtClock().night)return a*1.1});
modOn('xp',(v)=>{if(typeof v!=='number')return;if(vtClock().night)return v*1.1});
modOn('gold',(v)=>{if(typeof v!=='number')return;if(!vtClock().night)return v*1.05});

// night Notorious Monster spawns (normal stages only)
let vtNT=0;
function vtTryNM(){
 if(!G||G.state!=='play'||G.ev||G.dyn||G.tower||SIM)return;
 if(!vtClock().night)return;
 const ahead=G.ents.filter(f=>f.type==='foe'&&f.alive&&!f.kind&&f.nm==null&&f.pos>G.p+3);
 // one roll per check (every 20s at night): 25% to turn one foe ahead into an NM, at most 3 night NMs per run
 if(!ahead.length||(G.vtNM||0)>=3||Math.random()>=.25)return;const f=pick(ahead);nmify(f,G.st.reg);f.hp=f.max;G.vtNM=(G.vtNM||0)+1;
}
modOn('runStart',()=>{vtNT=0;vtTryNM()});
modOn('tick',(dt)=>{
 if(!G||G.state!=='play'||G.paused)return;
 vtNT+=dt;
 if(vtNT>=20){vtNT=0;vtTryNM()}
});

// Visuals (render hook, skipped in SIM by the game)
modOn('render',()=>{
 if(!G||SIM)return;
 const ms=Date.now(),c=vtClock(ms),reg=G.st?G.st.reg:0,w=vtWeather(reg,Math.floor(ms/VT_SLOT));
 const t=G.t;
 if(c.night){
  X.fillStyle='rgba(10,20,60,.28)';X.fillRect(0,0,W,GY+8);
  for(let i=0;i<9;i++){const sx=(i*41+7)%W,sy=(i*17)%40+4;if((Math.floor(t*2)+i)%3)X.fillStyle='#fff';else X.fillStyle='#bcd';X.fillRect(sx,sy,1,1)}
 }else if(c.dusk){X.fillStyle='rgba(255,140,60,.14)';X.fillRect(0,0,W,GY+8)}
 else if(c.dawn){X.fillStyle='rgba(190,120,255,.12)';X.fillRect(0,0,W,GY+8)}
 const n=w.name;
 if(n==='rain'){X.strokeStyle='#9fd8ff';X.lineWidth=1;X.beginPath();for(let i=0;i<18;i++){const x=(i*53+t*160)%W,y=(i*37+t*240)%(GY+8);X.moveTo(x,y);X.lineTo(x-3,y+5)}X.stroke()}
 else if(n==='snow'||n==='blizzard'){X.fillStyle=n==='blizzard'?'#ffffffcc':'#ffffff';for(let i=0;i<22;i++){const x=(i*97+Math.sin(t+i)*6+t*(n==='blizzard'?40:10))%W,y=(i*29+t*(n==='blizzard'?30:14))%(GY+8);X.fillRect(Math.round(x),Math.round(y),1,1)}}
 else if(n==='sandstorm'){X.fillStyle='rgba(200,160,90,.2)';X.fillRect(0,0,W,GY+8)}
 else if(n==='gloom'){X.fillStyle='rgba(0,0,0,.25)';X.fillRect(0,0,W,GY+8)}
 else if(n==='fog'){X.fillStyle='rgba(200,210,220,.22)';X.fillRect(0,0,W,GY+8)}
 else if(n==='heat'){X.fillStyle='rgba(255,120,40,.1)';X.fillRect(0,0,W,GY+8)}
 else if(n==='wind'){X.fillStyle='#ffffff80';for(let i=0;i<6;i++){const x=(i*71+t*90)%W,y=20+i*14;X.fillRect(Math.round(x),y,8,1)}}
 else if(n==='aurora'){X.fillStyle='rgba(120,255,200,.14)';X.fillRect(0,10,W,22+Math.sin(t)*3)}
 else if(n==='thunder'&&t%9<.15){X.fillStyle='rgba(255,255,255,.3)';X.fillRect(0,0,W,GY+8)}
 // clock line, top-left under the progress bar
 X.font='5px "Press Start 2P",monospace';X.textAlign='left';X.lineWidth=2;X.lineJoin='round';X.strokeStyle='#000';
 const tag=(c.night?'NIGHT':c.dusk?'DUSK':c.dawn?'DAWN':'DAY')+' '+n.toUpperCase();
 const s=vtClockStr(c)+' '+tag;
 const cy=G.bnr?H-4:14;X.strokeText(s,8,cy);X.fillStyle=c.night?'#9fb8ff':'#ffe9a0';X.fillText(s,8,cy);
 X.textAlign='center';
});

// LIFE page
modTab('vt','CLOCK',()=>{
 const now=vtNow();const c=vtClock();
 const tag=c.night?'Night':c.dusk?'Dusk':c.dawn?'Dawn':'Day';
 let rows='';
 for(let r=0;r<10;r++){const w=vtWeather(r,Math.floor(Date.now()/VT_SLOT));rows+=`<div class="it"><div>${VT_REGNAMES[r]}<small>${w.name[0].toUpperCase()+w.name.slice(1)}${w.element?' · '+w.element:''}</small></div></div>`}
 return `<div class="wb"><b style="color:var(--acc)">Vana'diel ${vtClockStr(c)}</b><small class="hint">${tag} · 1 Vana'diel hour = 1 real minute · a day is 24 minutes · night 20:00-05:59</small></div>
 <div class="it"><div>Now: ${tag}<small>Weather here: ${now.weather}${now.element?' ('+now.element+')':''}</small></div><button data-vt="1">REFRESH</button></div>
 <div class="lab">Weather by region (8 min each)</div>${rows}
 <p class="hint">Night: foes deal +10% damage, party +10% XP, more Notorious Monsters. Day: +5% gold. Spells matching the weather: +15%.</p>`;
},O=>{O.querySelectorAll('[data-vt]').forEach(b=>b.onclick=()=>draw())});
}
