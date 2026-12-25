{
/* MORE > DEV: send an idea to Claude and read the replies.
   The password is never checked or stored here in the public code. The page sends a SHA-256 proof made from it,
   and Claude checks that proof when reading the private inbox. Replies come from carl.json next to index.html. */
const DB_URL='https://docs.google.com/forms/d/e/1FAIpQLSf_UOHReeph6-dbdKRNud_B5zcQZ5aKdZf2rBf_GYuN6dM1Qg/formResponse',
 DB_F={idea:'entry.1615866891',proof:'entry.1881675832',ref:'entry.1588074955'},DB_K='minutejobs-dev';
let dbL={pw:'',sent:[]},dbR=null,dbMsg='',dbDraft='',dbBusy=false,dbAt=0;
try{dbL=Object.assign(dbL,JSON.parse(localStorage.getItem(DB_K)||'{}'))}catch(e){}
const dbSave=()=>{try{localStorage.setItem(DB_K,JSON.stringify(dbL))}catch(e){}};
const dbHash=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t.normalize('NFC'))))].map(b=>b.toString(16).padStart(2,'0')).join('');
const dbLoad=()=>{if(!location.protocol.startsWith('http')||Date.now()-dbAt<30e3)return;dbAt=Date.now();fetch('carl.json?t='+Date.now()).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.msgs)){dbR=j;if(tab==='more'&&moreSub==='dev'&&!$('ov').hidden&&!(document.activeElement&&/dbidea|dbpw/.test(document.activeElement.id)))draw()}}).catch(()=>{})};
/* A copy of the save goes along with each idea as extra inbox rows (ref.save1of2 ...), so Claude can look at the real party.
   Google Forms silently drops very long answers (40000 characters never arrived, 7300 did), so the save is zlib-packed
   to base64url and cut into 7000 character pieces. Old browsers without CompressionStream send plain ASCII JSON,
   never cut next to a space because the form may trim it. */
const dbParts=async()=>{save();let t=JSON.stringify(S).replace(/[^ -~]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));const o=[];
 try{const z=new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  let b='';for(const c of z)b+=String.fromCharCode(c);t=btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}catch(e){}
 for(let i=0;i<t.length;){let e=Math.min(t.length,i+7000);while(e<t.length&&(t[e]===' '||t[e-1]===' '))e--;o.push(t.slice(i,e));i=e}return o};
const dbPost=async(ref,text,pw)=>{const b=new URLSearchParams();b.set(DB_F.idea,text);b.set(DB_F.proof,await dbHash(pw+'|'+ref+'|'+text.replace(/\s+/g,'')));b.set(DB_F.ref,ref);
 await fetch(DB_URL,{method:'POST',mode:'no-cors',body:b})};
const DB_S={live:['LIVE','#8fff8f'],building:['BUILDING','#ffe080'],question:['QUESTION','#9fd0ff'],no:['NOT DONE','#ff9a9a'],reply:['REPLY','#9fd0ff']};
const dbSend=async()=>{const idea=dbDraft.trim(),pw=dbL.pw;if(dbBusy)return;
 if(idea.length<5||!pw){dbMsg=!pw?'Type the password first.':'Type your idea first.';draw();return}
 dbBusy=true;dbMsg='Sending...';draw();
 try{const ref=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  // save first, so the idea never arrives without it; a save problem must not block the idea
  let sv=false;try{const P=await dbParts();for(let i=0;i<P.length;i++)await dbPost(ref+'.save'+(i+1)+'of'+P.length,P[i],pw);sv=true}catch(e){console.warn('save copy not sent',e)}
  await dbPost(ref,idea,pw);
  dbL.sent.unshift({ref,idea:idea.slice(0,300),t:Date.now()});dbL.sent=dbL.sent.slice(0,20);dbSave();dbDraft='';dbMsg=(sv?'Sent with your save!':'Sent, but without your save.')+' Claude checks about once an hour. A wrong password gets no reply.'}
 catch(e){dbMsg='Could not send. Check your connection, and use the game on its website.'}
 dbBusy=false;draw()};
window.MJ_DEV={html(){dbLoad();const R=(dbR&&dbR.msgs)||[],done=new Set(R.map(m=>m.ref)),wait=dbL.sent.filter(m=>!done.has(m.ref));
 const card=(q,st,rep)=>{const s=DB_S[st]||['WAITING','#c0c8e0'];return `<div class="wb" style="margin-top:8px"><b style="display:block;color:${s[1]};margin-bottom:6px">${s[0]}</b><small style="display:block;color:var(--mut);line-height:1.6">${esc(String(q||'').slice(0,300))}</small>${rep?`<p style="margin:8px 0 0;font-size:9px;line-height:1.7;white-space:pre-wrap">${esc(String(rep).slice(0,1200))}</p>`:''}</div>`};
 const inp='width:100%;box-sizing:border-box;font:inherit;font-size:16px;background:#0a0f2e;color:#fff;border:2px solid #dfe6ff;border-radius:8px;padding:10px;margin-bottom:8px';
 return `<h2>Dev menu</h2><p class="hint">Send Claude an idea or a bug. It builds it, tests it and replies here. Replies are public. A copy of your game save is sent privately with it.</p>
 <textarea id="dbidea" rows="5" maxlength="2000" aria-label="Your idea" placeholder="Your idea..." style="${inp};resize:vertical">${esc(dbDraft)}</textarea>
 <input id="dbpw" type="password" autocomplete="off" aria-label="Password" placeholder="Password" value="${esc(dbL.pw).replace(/"/g,'&quot;')}" style="${inp}">
 <button class="big" id="dbgo" ${dbBusy?'disabled':''}>${dbBusy?'SENDING':'SEND'}</button>${dbMsg?`<p class="hint" role="status">${esc(dbMsg)}</p>`:''}
 ${wait.map(m=>card(m.idea,'wait','')).join('')}${R.slice(0,30).map(m=>card(m.idea,m.status,m.reply)).join('')}`},
 bind(){const a=$('dbidea'),p=$('dbpw'),g=$('dbgo');if(!a)return;
 for(const e of [a,p])for(const k of ['keydown','keyup','keypress'])e.addEventListener(k,v=>v.stopPropagation());
 a.oninput=()=>{dbDraft=a.value};p.oninput=()=>{dbL.pw=p.value;dbSave()};g.onclick=dbSend}};
}
