#!/usr/bin/env python3
"""Rebuild the save sent with an idea.
usage: MJ_PW=password python3 dev/readsave.py REF OUT.json SHEET.json [SHEET2.json ...]
Each SHEET file is a Google Sheets get_values result with rows [Timestamp, Idea, Pass, Ref]. Keep OUT outside the repo."""
import sys,json,re,os,subprocess
ref,out,files=sys.argv[1],sys.argv[2],sys.argv[3:];P={};n=0
proof=os.path.join(os.path.dirname(os.path.abspath(__file__)),'proof.py')
for f in files:
    d=json.load(open(f,encoding='utf-8'))
    if isinstance(d,list):d=json.loads(d[0]['text'])
    for r in d.get('values',[]):
        m=re.fullmatch(re.escape(ref)+r'\.save(\d+)of(\d+)',r[3]) if len(r)>3 else None
        if not m or int(m[1]) in P:continue
        q=json.dumps({'password':os.environ['MJ_PW'],'idea':r[1],'proof':r[2],'ref':r[3]})
        if subprocess.run([sys.executable,proof],input=q,text=True,capture_output=True).stdout.strip()!='OK':print('BAD proof, skipped',r[3]);continue
        P[int(m[1])]=r[1];n=int(m[2])
if not n or sorted(P)!=list(range(1,n+1)):sys.exit(f'save incomplete: have {sorted(P)} of {n}')
s=json.loads(''.join(P[i] for i in range(1,n+1)))
json.dump(s,open(out,'w'));print('OK',len(s['roster']),'heroes, cleared',s['cleared'],'->',out)
