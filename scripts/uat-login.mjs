/* Local UAT: makes a random first password for one user (also used when the administrator forgot the password).
 * - prototype/uat/PASSWORD-AWAL.txt: the password, only on this computer (not in git)
 * - prototype/uat/login.json: a salted hash only; build.mjs puts it in index-uat.html and 37zl-login.js uses it once.
 * The password is never printed. It must be changed at the first login. HRIS data is not touched.
 * Usage: node scripts/uat-login.mjs <user id>   then: npm run build:hris */
import { randomBytes, randomInt, pbkdf2Sync } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const uid = process.argv[2];
if (!/^[A-Za-z0-9._-]{3,30}$/.test(uid || '')) throw new Error('Usage: node scripts/uat-login.mjs <user id>');
const SETS = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '@#%+=?'], pick = s => s[randomInt(s.length)];
const chars = SETS.map(pick); while (chars.length < 14) chars.push(pick(SETS.slice(0, 3).join('')));
for (let i = chars.length - 1; i > 0; i--) { const j = randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
const pwd = chars.join(''), salt = randomBytes(16), iter = 600000;
const dir = new URL('../prototype/uat/', import.meta.url);
writeFileSync(new URL('login.json', dir), JSON.stringify({ id: randomBytes(8).toString('hex'), uid, salt: salt.toString('hex'), iter, hash: pbkdf2Sync(pwd, salt, iter, 32, 'sha256').toString('hex') }));
writeFileSync(new URL('PASSWORD-AWAL.txt', dir), ['HRIS lokal - http://localhost:3100', '', 'User ID  : ' + uid, 'Password : ' + pwd, '', 'Password ini hanya untuk login pertama dan wajib langsung diganti.', 'Setelah password diganti, hapus file ini. Jangan kirim password lewat chat atau email.', ''].join('\r\n'));
console.log('First password for ' + uid + ' written to prototype/uat/PASSWORD-AWAL.txt (not shown here)');
