// Builds the approved HRIS design (prototype/src) into:
//   public/hris/app.css, public/hris/app.js   -> loaded by the Next.js app (src/app/page.tsx)
//   dist-review/index.html                     -> one self-contained file for review links (claude.ai artifact)
// prototype/src is the single source of the screens. Edit there, then run: npm run build:hris
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { order } from './order.mjs';
import { exportNext } from './next-export.mjs';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = (f) => readFileSync(path.join(root, 'prototype/src', f), 'utf8');
// API_FILES=api-00-core.js,... builds with only those api-*.js files (default: all)
const want = process.env.API_FILES ? process.env.API_FILES.split(',').map((s) => s.trim()) : null;
const ORDER = order(root, (f) => !want || want.includes(f));

/* Routes already migrated to Next.js: every src/app/(hris)/<route>/page.tsx. The prototype sends these to Next.js
 * (39-nextbridge.js); the review link (dist-review) does not have the bridge and keeps every screen. */
function migrated() {
  const base = path.join(root, 'src/app/(hris)'), out = [];
  (function walk(dir, rel) {
    if (!existsSync(dir)) return;
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const seg = decodeURIComponent(d.name), r = rel + '/' + seg;
      if (existsSync(path.join(dir, d.name, 'page.tsx'))) out.push(r);
      walk(path.join(dir, d.name), r);
    }
  })(base, '');
  return out.sort();
}
const NEXT_ROUTES = migrated();

const head = src('head.html');
const css = head.slice(head.indexOf('<style>') + '<style>'.length) + src('extra.css');
const js = ORDER.map(src).join('\n');
const bridge = `const NEXT_ROUTES=${JSON.stringify(NEXT_ROUTES)};\n` + src('39-nextbridge.js');
const jsNext = ORDER.map((f) => (f === '99-boot.js' ? bridge + '\n' + src(f) : src(f))).join('\n');

mkdirSync(path.join(root, 'public/hris'), { recursive: true });
writeFileSync(path.join(root, 'public/hris/app.css'), css);
writeFileSync(path.join(root, 'public/hris/app.js'), jsNext);
const ex = exportNext(root, js, css, NEXT_ROUTES);
console.log('next: ' + NEXT_ROUTES.length + ' migrated route(s) [' + NEXT_ROUTES.join(' ') + '] · ' + ex.screens + ' list screens · src/app/globals.css');

mkdirSync(path.join(root, 'dist-review'), { recursive: true });
const html = `${head}${src('extra.css')}\n</style>\n</head>\n<body>\n<div id="root"></div>\n<div id="ov"></div>\n<script>\n${js}\n</script>\n</body>\n</html>\n`;
writeFileSync(path.join(root, 'dist-review/index.html'), html);
console.log('public/hris/app.js', (js.length / 1024).toFixed(0), 'KB · dist-review/index.html', (html.length / 1024).toFixed(0), 'KB');

// UAT environment: same screens, starts with masters only, keeps its data in its own storage across versions.
// With a local migration package (scripts/uat-import.mjs -> prototype/uat/package.json, not in git) the UAT starts
// from that data instead (prototype/src/37e-uatpkg.js). The package is never put in the review link or public/hris.
const pkgFile = path.join(root, 'prototype/uat/package.json');
const pkg = existsSync(pkgFile) ? readFileSync(pkgFile, 'utf8').replace(/<\/script/gi, '<\\/script') : null;
// Uploaded files for the local UAT data (scripts/uat-upload.mjs, not in git): added once to the saved data, without a reset (37zf-upload.js).
const updFile = path.join(root, 'prototype/uat/update.json');
const upd = existsSync(updFile) ? readFileSync(updFile, 'utf8').replace(/<\/script/gi, '<\\/script') : null;
// First password of the local login (scripts/uat-login.mjs): only a salted hash, not in git.
const loginFile = path.join(root, 'prototype/uat/login.json');
const lgn = existsSync(loginFile) ? readFileSync(loginFile, 'utf8') : null;
const build = createHash('sha256').update(html).update(upd || '').digest('hex').slice(0, 10);
const uat = html.replace('<script>\n', "<script>\nconst HRIS_ENV='UAT';\nconst UAT_BUILD='" + build + "';\n" + (pkg ? 'const UAT_PKG=' + pkg + ';\n' : '') + (upd ? 'const UAT_UPD=' + upd + ';\n' : '') + (lgn ? 'const UAT_LOGIN=' + lgn + ';\n' : ''));
writeFileSync(path.join(root, 'dist-review/index-uat.html'), uat);
console.log('dist-review/index-uat.html', (uat.length / 1024).toFixed(0), 'KB' + (pkg ? ' · UAT migration package ' + JSON.parse(pkg).ver : ''));
