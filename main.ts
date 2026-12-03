// Boost X daily entry for make.fun (Node 22, standard library only).
//
// The entry itself is Zaky's posts on X: up to 4 quote posts from one public
// account (@revenge05661337), each quoting a different post of @makefunai
// from the floor post 2127815299768492175 on, each carrying make.fun /
// @makefunai and one of the entrant's play codes in its own words, with the
// matching @makefunai post liked from the same account.
//
// This program does the only thing the bounty asks of code: it reads
// POSTS.json from the repository root and writes it, byte for byte
// deterministic, to the output directory. Nothing it writes is scored —
// the house reads POSTS.json from the repository and the posts' reposts,
// quotes and likes from X (FxTwitter). It must exit 0 on both grader runs.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// A post address as X shows it: x.com or twitter.com, optional www/mobile
// prefix, then either /<handle>/status/<digits> or /i/web/status/<digits>.
const POST_URL = /^(https?:\/\/)?(www\.|mobile\.)?(x\.com|twitter\.com)\/(?:i\/web\/status\/\d+|[^\/]+\/status\/\d+)\/?([?#].*)?$/;
const HANDLE_IN_URL = /\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([^\/]+)\/status\/\d+/;

function fail(message: string): never {
  console.error(`boost-x-daily: ${message}`);
  process.exit(1);
}

const sourcePath = join(BOT_DIR, 'POSTS.json');
let raw: string;
try {
  raw = readFileSync(sourcePath, 'utf8');
} catch (err) {
  fail(`could not read POSTS.json from ${BOT_DIR}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw!);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
  fail('POSTS.json must be an object of the form {"posts": [...]}');
}
const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail('POSTS.json must list 1 to 4 post addresses');
}
for (const post of posts) {
  if (typeof post !== 'string' || !POST_URL.test(post)) {
    fail(`not a post address: ${String(post)}`);
  }
}
if (new Set(posts).size !== posts.length) {
  fail('POSTS.json lists the same post twice');
}
// The gate refuses a post not by the same X account as the first post, so
// every address carrying a handle must name the same account.
const handles = new Set<string>();
for (const post of posts as string[]) {
  const m = HANDLE_IN_URL.exec(post);
  if (m) handles.add(m[1].toLowerCase());
}
if (handles.size > 1) {
  fail(`posts are from more than one X account: ${[...handles].join(', ')}`);
}

// Canonical bytes: the parsed list, re-serialised the same way every run.
const out = JSON.stringify({ posts }, null, 2) + '\n';
mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), out, 'utf8');
