#!/usr/bin/env python3
"""Sinh charter.ts (system prompt) từ hiến chương RIÊNG TƯ của anh — file này KHÔNG đưa lên GitHub công khai.
Dùng: python3 supabase/functions/brain-ai/gen-charter.py /home/box/pi-ca-nhan/HIEN-CHUONG-2027.md
rồi: supabase functions deploy brain-ai --remote=fkccxzworbmxonqtqnnl --use-api"""
import sys, json, os
text = open(sys.argv[1], encoding='utf-8').read()
out = os.path.join(os.path.dirname(__file__), 'charter.ts')
open(out, 'w', encoding='utf-8').write('// Sinh tự động từ hiến chương riêng tư — KHÔNG commit.\nexport const CHARTER = ' + json.dumps(text, ensure_ascii=False) + ';\n')
print('ok', out)
