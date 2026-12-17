import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
if (existsSync('.env')) { console.log('.env already exists; preserved existing configuration.'); process.exit(0); }
const content = readFileSync('.env.example', 'utf8')
 .replace('replace-with-openssl-rand-base64-32', randomBytes(32).toString('hex'))
 .replace('replace-with-32-byte-hex-or-base64-key', randomBytes(32).toString('hex'))
 .replace('replace-with-cron-secret', randomBytes(32).toString('hex'))
 .replace('localhost:3306/giftsetu', '127.0.0.1:3307/giftsetu');
writeFileSync('.env', content, { mode: 0o600 });
console.log('Created local .env with random secrets. Optional integrations remain disabled.');
