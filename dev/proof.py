#!/usr/bin/env python3
"""Check one inbox row. Reads JSON {"password","idea","proof","ref"} on stdin; prints OK or BAD."""
import sys,json,re,hashlib,unicodedata,hmac
d=json.load(sys.stdin);t=unicodedata.normalize('NFC',d['password']+'|'+str(d['ref'])+'|'+re.sub(r'[\s\ufeff]+','',str(d['idea'])))
print('OK' if hmac.compare_digest(hashlib.sha256(t.encode()).hexdigest(),str(d['proof']).strip()) else 'BAD')
