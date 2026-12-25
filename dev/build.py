#!/usr/bin/env python3
"""Build the game. usage: python3 dev/build.py OUT.html [--test]
Edit dev/core.html (main game) or dev/modules/*.js (features). Never edit index.html by hand.
--test exposes window.__T(code), which evals code inside the game's scope. Never ship a --test build."""
import os,sys
D=os.path.dirname(os.path.abspath(__file__))
MODS='subjob bluemage skillchain craft chocobo moghouse besieged achieve vanatime hard devbox'.split()
out=sys.argv[1];test='--test' in sys.argv
src=open(D+'/core.html',encoding='utf-8').read();slot='/*@@MODULES@@*/';assert src.count(slot)==1
ins=''
for m in MODS:
    code=open(f'{D}/modules/{m}.js',encoding='utf-8').read();assert '</script' not in code.lower(),m
    ins+=f'/* ===== module: {m}.js ===== */\n{code}\n'
if test: ins+='\nwindow.__T=c=>eval(c);\n'
open(out,'w',encoding='utf-8').write(src.replace(slot,slot+'\n'+ins));print('built',out)
