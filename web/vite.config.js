import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/** version.json: app đang mở so sánh với bản trên máy chủ → tự cập nhật */
function versionJson(v, mode) {
  return { name: 'pibrain-version', apply: 'build', generateBundle(_, bundle) {
    const hash = createHash('sha256').update(Object.keys(bundle).sort().join('|')).digest('hex').slice(0, 12);
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v, hash, built_at: new Date().toISOString(), mode }, null, 2) + '\n' });
  } };
}
export default defineConfig(({ mode }) => {
  const v = `${pkg.version}-${Date.now().toString(36)}`;
  return {
    base: './',
    plugins: [versionJson(v, mode)],
    define: { __APP_VERSION__: JSON.stringify(v) },
    build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', sourcemap: false },
    server: { port: 5190, host: true },
    preview: { port: 4190, host: true },
  };
});
