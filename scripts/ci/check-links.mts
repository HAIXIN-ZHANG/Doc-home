import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const files = new Set(execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean));
const docs = new Map<string, string>();
for (const file of files) {
  if (file.endsWith('.md')) {
    docs.set(file, readFileSync(file, 'utf8').replace(/^ *```[^\n]*\n[\s\S]*?^ *``` *$/gm, ''));
  }
}

function hasAnchor(source: string, anchor: string) {
  if (source.includes('id="' + anchor + '"') || source.includes('name="' + anchor + '"')) return true;
  for (const [, title] of source.matchAll(/^#{1,6} +(.+)$/gm)) {
    if (title.toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replaceAll(' ', '-') === anchor) return true;
  }
  return false;
}

// Check repository paths and ordinary heading fragments without fetching external URLs.
let checked = 0;
const references = /\]\(([^\s)]+)|\b(?:src|href)="([^"]+)"|^ {0,3}\[[^\]]+\]:\s*(\S+)/gm;
for (const [file, source] of docs) {
  for (const [, inline, html, label] of source.matchAll(references)) {
    const ref = inline || html || label;
    if (/^(?:[a-z]+:|\/\/)/i.test(ref)) continue;
    const [path, hash] = ref.split('#');
    const target = path ? join(dirname(file), decodeURIComponent(path)).replace(/\/$/, '') : file;
    const exists = files.has(target) || [...files].some(name => name.startsWith(target + '/'));
    if (!exists || (hash && docs.has(target) && !hasAnchor(docs.get(target)!, decodeURIComponent(hash)))) {
      console.error(file, 'unresolved reference', ref);
      process.exitCode = 1;
    }
    checked++;
  }
}
console.log('Checked', checked, 'local references in', docs.size, 'Markdown files.');
