import { hashPassword } from './password.js';

let password = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) password += String(chunk);
password = password.replace(/\r?\n$/, '');
if (!password || password.length > 256) throw new Error('Supply 1–256 characters on stdin');
console.log(await hashPassword(password));
