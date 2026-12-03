import fs from 'node:fs';
/** Đọc file env (đường dẫn qua biến PIBRAIN_ENV) — KHÔNG in ra màn hình */
export const env = Object.fromEntries(fs.readFileSync(process.env.PIBRAIN_ENV, 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
