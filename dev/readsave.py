#!/usr/bin/env python3
"""Rebuild the save sent with an idea.
usage: MJ_PW=password python3 dev/readsave.py REF OUT.json [SHEET.json ...]
Each SHEET file is a Google Sheets get_values result with rows [Timestamp, Idea, Pass, Ref]. Keep OUT outside the repo.
Without SHEET files it finds the get_values results in this session's own log, for when they were shown inline and not stored as a file."""
import sys,json,re,os,subprocess,base64,zlib,glob
ref,out,files=sys.argv[1],sys.argv[2],sys.argv[3:];P={};n=0
proof=os.path.join(os.path.dirname(os.path.abspath(__file__)),'proof.py')
def walk(o):
    if isinstance(o,str):
        if ref+'.save' in o and o.startswith('{"range"'):
            try:yield json.loads(o)
            except ValueError:pass
    elif isinstance(o,(dict,list)):
        for v in (o.values() if isinstance(o,dict) else o):yield from walk(v)
def sheets():
    for f in files:
        d=json.load(open(f,encoding='utf-8'))
        yield json.loads(d[0]['text']) if isinstance(d,list) else d
    if not files:
        for f in sorted(glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')),key=os.path.getmtime)[-3:]:
            for l in open(f,encoding='utf-8'):
                if ref+'.save' in l:yield from walk(json.loads(l))
for d in sheets():
    for r in d.get('values',[]):
        m=re.fullmatch(re.escape(ref)+r'\.save(\d+)of(\d+)',r[3]) if len(r)>3 else None
        if not m or int(m[1]) in P:continue
        q=json.dumps({'password':os.environ['MJ_PW'],'idea':r[1],'proof':r[2],'ref':r[3]})
        if subprocess.run([sys.executable,proof],input=q,text=True,capture_output=True).stdout.strip()!='OK':print('BAD proof, skipped',r[3]);continue
        P[int(m[1])]=r[1];n=int(m[2])
if not n or sorted(P)!=list(range(1,n+1)):sys.exit(f'save incomplete: have {sorted(P)} of {n}')
t=''.join(P[i] for i in range(1,n+1))
if not t.startswith('{'):  # packed: base64url of zlib
    z=zlib.decompressobj();t=z.decompress(base64.urlsafe_b64decode(t+'='*(-len(t)%4)),20_000_000)
    if not z.eof:sys.exit('packed save is cut off or too big')
s=json.loads(t)
json.dump(s,open(out,'w'));print('OK',len(s['roster']),'heroes, cleared',s['cleared'],'->',out)
