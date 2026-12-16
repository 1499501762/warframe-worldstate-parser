#!/usr/bin/env node
/**
 * Content gate.
 *
 * Fails when a commit message, staged change, commit range, or the tracked
 * repository content contains terms that must not appear in this project's
 * text. The term list is stored encoded below so this file stays compliant
 * with the same rule.
 *
 * Usage:
 *   node scripts/content-gate.mjs --message <file>
 *   node scripts/content-gate.mjs --staged
 *   node scripts/content-gate.mjs --range <rev-range>
 *   node scripts/content-gate.mjs --all
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const TERMS = JSON.parse(
  Buffer.from('WyJyZXZlcnNlIGVuZ2luZWVyIiwgInJldmVyc2UtZW5naW5lZXIiLCAicmV2ZXJzZSBlbmdpbmVlcmluZyIsICJyZXZlcnNlLWVuZ2luZWVyZWQiLCAicmV2ZXJzZSBlbmdpbmVlcmVkIiwgInJldmVyc2luZyIsICJkZWNvbXBpbCIsICJkaXNhc3NlbWJsIiwgImRhdGEgbWluZSIsICJkYXRhIG1pbmluZyIsICJkYXRhbWluZSIsICJkYXRhbWluaW5nIiwgIm1lbW9yeSBkdW1wIiwgInBhY2tldCBjYXB0dXJlIiwgInBhY2tldCBzbmlmZiIsICJjbGllbnQgc2NyaXB0IiwgImNsaWVudCBmaWxlcyIsICJjbGllbnQgY29kZSIsICLpgIblkJEiLCAi5Y+N5ZCR5bel56iLIiwgIuWPjee8luivkSIsICLlj43msYfnvJYiLCAi5Y+N5o6oIiwgIuiEseWjsyIsICLmi4bljIUiLCAi6Kej5YyFIiwgIuaKk+WMhSIsICLor7vlhoXlrZgiLCAi5YaF5a2Y5L+u5pS5IiwgIuWGheWtmOivu+WPliIsICLlrqLmiLfnq6/ohJrmnKwiLCAi5a6i5oi356uv5paH5Lu2IiwgIuWuouaIt+err+S7o+eggSIsICLlpJbmjIIiLCAi56eB5pyNIiwgIuegtOinoyJd', 'base64').toString('utf8'),
);

const SKIP_FILES = new Set(['package-lock.json']);
const MAX_TEXT_BYTES = 2 * 1024 * 1024;

const mask = (term) => `${term.slice(0, 2)}…`;

function check(text) {
  const lower = String(text).toLowerCase();
  return TERMS.filter((term) => lower.includes(term.toLowerCase()));
}

function git(args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
}

function addedLines(diff) {
  return diff
    .split(/\r?\n/)
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .map((line) => line.slice(1))
    .join('\n');
}

let failed = false;

function report(label, terms) {
  if (terms.length === 0) return;
  failed = true;
  process.stderr.write(
    `content gate: ${label} contains ${terms.length} blocked term(s): ${terms.map(mask).join(', ')}\n`,
  );
}

function checkMessages(range) {
  const out = git(['log', '--format=%H%x1f%B%x1e', range]);
  for (const record of out.split('\x1e')) {
    const sep = record.indexOf('\x1f');
    if (sep < 0) continue;
    const sha = record.slice(0, sep).trim();
    report(`commit message ${sha.slice(0, 8)}`, check(record.slice(sep + 1)));
  }
}

function checkPatch(range) {
  const patch = git(['log', '-p', '--no-color', '--format=', range]);
  report(`added lines in ${range}`, check(addedLines(patch)));
}

function checkStaged() {
  const diff = git(['diff', '--cached', '--no-color']);
  report('staged changes', check(addedLines(diff)));
}

function checkTrackedFiles() {
  const files = git(['ls-files', '-z']).split('\0').filter(Boolean);
  for (const file of files) {
    if (SKIP_FILES.has(file)) continue;
    let bytes;
    try {
      bytes = fs.readFileSync(file);
    } catch {
      continue;
    }
    if (bytes.length > MAX_TEXT_BYTES || bytes.includes(0)) continue;
    report(`tracked file ${file}`, check(bytes.toString('utf8')));
  }
}

const [mode, value] = process.argv.slice(2);

if (mode === '--message') {
  if (!value) {
    process.stderr.write('content gate: --message needs a file path\n');
    process.exit(2);
  }
  report('commit message', check(fs.readFileSync(value, 'utf8')));
} else if (mode === '--staged') {
  checkStaged();
} else if (mode === '--range') {
  if (!value) {
    process.stderr.write('content gate: --range needs a rev range\n');
    process.exit(2);
  }
  checkMessages(value);
  checkPatch(value);
} else if (mode === '--all') {
  checkMessages('HEAD');
  checkTrackedFiles();
} else {
  process.stderr.write(
    'usage: content-gate.mjs --message <file> | --staged | --range <range> | --all\n',
  );
  process.exit(2);
}

if (failed) {
  process.stderr.write('content gate: blocked\n');
  process.exit(1);
}

process.stdout.write('content gate: ok\n');
