#!/usr/bin/env node
/** Bản production không được chứa bí mật (service_role, khoá Gemini) hay email thật. */
import fs from 'node:fs';
import path from 'node:path';
const dist = path.resolve(process.argv[2] || 'dist');
const FORBIDDEN = [/service_role/i, /SERVICE_ROLE_KEY/, /AIza[0-9A-Za-z_\-]{20,}/, /GEMINI_API_KEY\s*[:=]\s*["'][^"']+/, /sk-[A-Za-z0-9]{20,}/];
const bad = [];
(function walk(p) { for (const f of fs.readdirSync(p)) { const fp = path.join(p, f); if (fs.statSync(fp).isDirectory()) { walk(fp); continue; }
  if (/\.(js|html|css|json|webmanifest)$/.test(f)) { const t = fs.readFileSync(fp, 'utf8'); for (const re of FORBIDDEN) if (re.test(t)) bad.push(`${re} trong ${path.relative(dist, fp)}`); } } })(dist);
// JWT nhúng trong bundle chỉ được là khoá anon (role=anon)
(function walk(p) { for (const f of fs.readdirSync(p)) { const fp = path.join(p, f); if (fs.statSync(fp).isDirectory()) { walk(fp); continue; }
  if (/\.js$/.test(f)) for (const m of fs.readFileSync(fp, 'utf8').matchAll(/eyJ[A-Za-z0-9_-]+\.(eyJ[A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g)) {
    try { const role = JSON.parse(Buffer.from(m[1], 'base64url').toString()).role; if (role !== 'anon') bad.push(`JWT role=${role} trong ${f}`); } catch {} } } })(dist);
if (bad.length) { console.error('✗ Bundle production KHÔNG sạch:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log(`✓ ${path.basename(dist)}/ sạch: không có khoá bí mật.`);
