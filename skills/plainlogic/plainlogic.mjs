#!/usr/bin/env node
/* PlainLogic: checks a note about a project's logic against the real code, then draws it.
   No AI and no installs in here. Claude writes .plainlogic/note.json; this file decides if it can be trusted.

   node plainlogic.mjs review <project>                    show each new point beside the code around it
   node plainlogic.mjs draw   <project> [--svg | --file]   check the note, then print it (text by default)
   node plainlogic.mjs status <project>                    none | fresh | changed
   node plainlogic.mjs hook                                called by Claude Code, reads the event from stdin */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

/* ---------- the note ---------- */
// Limits are what fits on one line of the picture. If it doesn't fit, it's too long to be read.
export const LIMITS = {
  stepTitle: 30, stepDetail: 38, surpriseTitle: 34, surpriseDetail: 42,
  askTitle: 21, askGain: 26, askPrompt: 260, tipTitle: 60, tipSay: 170,
};
const MIN_QUOTE = 12;
const DIR = '.plainlogic';
const squash = s => String(s).replace(/\s+/g, ' ').trim();

export function readNote(project) {
  const file = path.join(project, DIR, 'note.json');
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

/** Is this exact line of code really in that file? Returns null if yes, or the reason if not. */
export function checkProof(project, proof, cache = new Map()) {
  if (!proof || !proof.file || !proof.quote) return 'has no file and quote to back it';
  const quote = squash(proof.quote);
  if (quote.length < MIN_QUOTE) return `quote is too short to prove anything ("${quote}")`;
  const root = path.resolve(project), full = path.resolve(root, proof.file);
  const rel = path.relative(root, full);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return `points outside the project (${proof.file})`;
  if (!cache.has(full)) {
    let text = null;
    try { text = squash(fs.readFileSync(full, 'utf8')); } catch { /* missing or unreadable */ }
    cache.set(full, text);
  }
  const text = cache.get(full);
  if (text === null) return `file not found (${proof.file})`;
  return text.includes(quote) ? null : `quote is not in ${proof.file}: "${quote.slice(0, 70)}"`;
}

const proofsOf = note => (note.steps || []).flatMap((s, i) => [
  { label: `Step ${i + 1} "${s.title}"`, proof: s },
  ...(s.surprise ? [{ label: `Surprise "${s.surprise.title}"`, proof: s.surprise }] : []),
]);

export function checkNote(project, note) {
  const errors = [];
  const text = (value, max, label) => {
    const v = typeof value === 'string' ? value.trim() : '';
    if (!v) errors.push(`${label} is missing`);
    else if (v.length > max) errors.push(`${label} is ${v.length} characters, the limit is ${max}: "${v}"`);
  };
  if (!note || typeof note !== 'object') return ['the note is empty'];
  text(note.tool, 40, 'tool');
  const steps = Array.isArray(note.steps) ? note.steps : [];
  if (steps.length < 3 || steps.length > 7) errors.push(`needs 3 to 7 steps, has ${steps.length}`);
  steps.forEach((s, i) => {
    text(s.title, LIMITS.stepTitle, `step ${i + 1} title`);
    text(s.detail, LIMITS.stepDetail, `step ${i + 1} detail`);
    if (s.surprise) {
      text(s.surprise.title, LIMITS.surpriseTitle, `step ${i + 1} surprise title`);
      text(s.surprise.detail, LIMITS.surpriseDetail, `step ${i + 1} surprise detail`);
    }
  });
  const surprises = steps.filter(s => s.surprise).length;
  if (surprises > 4) errors.push(`has ${surprises} surprises, keep the 4 that matter most`);
  const asks = Array.isArray(note.asks) ? note.asks : [];
  if (asks.length > 3) errors.push(`has ${asks.length} asks, the limit is 3`);
  asks.forEach((a, i) => {
    text(a.title, LIMITS.askTitle, `ask ${i + 1} title`);
    text(a.gain, LIMITS.askGain, `ask ${i + 1} gain`);
    text(a.prompt, LIMITS.askPrompt, `ask ${i + 1} prompt`);
  });
  if (note.tip) { text(note.tip.title, LIMITS.tipTitle, 'tip title'); text(note.tip.say, LIMITS.tipSay, 'tip say'); }
  else errors.push('tip is missing');

  if (!Array.isArray(note.read) || !note.read.length) errors.push('read is missing: list the code files you opened');
  else for (const f of note.read) if (!fs.existsSync(path.resolve(project, String(f)))) errors.push(`read lists a file that isn't there: ${f}`);

  const cache = new Map();
  for (const { label, proof } of proofsOf(note)) {
    const why = checkProof(project, proof, cache);
    if (why) errors.push(`${label}: ${why}`);
  }
  return errors;
}

/* ---------- which code is there, and has it changed ---------- */
const CODE_FILE = /(\.(m?[jt]sx?|cjs|cts|py|ipynb|html?|vue|svelte|astro|php|rb|go|rs|java|kt|swift|dart|cs|c|cpp|h|sql|sh|ps1|gs|prisma)|^SKILL\.md)$/;
const NOT_CODE = /(\.(test|spec|min)\.|\.d\.ts$|\.config\.)/;
const SKIP_DIR = new Set(['node_modules', 'dist', 'build', 'out', 'vendor', 'coverage', '__pycache__', 'venv', 'env', 'target', 'test', 'tests', 'site-packages']);
const MAX_FILES = 3000, MAX_SIZE = 1_000_000;
const hash = s => createHash('sha1').update(s).digest('hex').slice(0, 12);

/** Every code file with a fingerprint. Tests, builds and installed packages don't count. */
export function codeFiles(project) {
  const found = {}, todo = [path.resolve(project)];
  let n = 0;
  while (todo.length && n < MAX_FILES) {
    const dir = todo.pop();
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { /* not allowed in: skip it */ }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (!e.name.startsWith('.') && !SKIP_DIR.has(e.name.toLowerCase())) todo.push(full); continue; }
      if (!e.isFile() || !CODE_FILE.test(e.name) || NOT_CODE.test(e.name)) continue;
      try {
        if (fs.statSync(full).size > MAX_SIZE) continue;
        found[path.relative(project, full).replace(/\\/g, '/')] = hash(fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n'));
      } catch { continue; }
      if (++n >= MAX_FILES) break;
    }
  }
  return found;
}

const load = (project, name) => { try { return JSON.parse(fs.readFileSync(path.join(project, DIR, name), 'utf8')); } catch { return null; } };
function store(project, name, data) {
  const dir = path.join(project, DIR);
  // The folder describes your logic, so git ignores it unless you choose to share it.
  fs.writeFileSync(path.join(dir, '.gitignore'), '*\n');
  fs.writeFileSync(path.join(dir, name), JSON.stringify(data));
}

/** none: no picture yet. fresh: no code file has changed since. changed: with what changed. */
export function status(project) {
  let note;
  try { note = readNote(project); } catch { /* unreadable: treat as no picture */ }
  const before = load(project, 'shown.json');
  if (!note || !before) return { state: 'none', gone: [], files: [] };
  const now = codeFiles(project), files = [];
  for (const f of Object.keys(now)) if (!before[f]) files.push(`new: ${f}`); else if (before[f] !== now[f]) files.push(`changed: ${f}`);
  for (const f of Object.keys(before)) if (!now[f]) files.push(`removed: ${f}`);
  const cache = new Map();
  const gone = proofsOf(note).filter(p => checkProof(project, p.proof, cache)).map(p => p.label);
  return { state: gone.length || files.length ? 'changed' : 'fresh', gone, files };
}

/* ---------- second look: does the code really say that? ---------- */
// A real line can sit under a wrong claim, so nothing is drawn until each point was read next to its code.
const pointId = p => hash(JSON.stringify([p.proof.title, p.proof.detail, p.proof.file, squash(p.proof.quote)]));

function around(project, proof) {
  const lines = fs.readFileSync(path.resolve(project, proof.file), 'utf8').split(/\r?\n/), quote = squash(proof.quote);
  const at = i => squash(lines.slice(i, i + 15).join(' ')).includes(quote);
  let i = lines.findIndex((_, n) => at(n) && !at(n + 1));
  if (i < 0) i = 0;
  return lines.slice(Math.max(0, i - 4), i + 7).map((l, n) => {
    if (l.length > 260) { const c = Math.max(0, squash(l).indexOf(quote.slice(0, 40)) - 90); l = '…' + l.slice(c, c + 260) + '…'; }
    return `    ${Math.max(0, i - 4) + n + 1}  ${l}`;
  }).join('\n');
}

export function review(project) {
  let note;
  try { note = readNote(project); } catch (e) { return { errors: [`note.json is not valid JSON: ${e.message}`] }; }
  if (!note) return { errors: [`no ${DIR}/note.json yet`] };
  const errors = checkNote(project, note);
  if (errors.length) return { errors };
  const seen = new Set(load(project, 'reviewed.json') || []), points = proofsOf(note);
  const fresh = points.filter(p => !seen.has(pointId(p)));
  store(project, 'reviewed.json', points.map(pointId));
  return { errors, count: fresh.length, out: fresh.map(p => `${p.label}: ${p.proof.detail}\n  ${p.proof.file}\n${around(project, p.proof)}`).join('\n\n') };
}

/** "Claude opened 4 of 9 code files", so nobody takes the picture for a full check. */
export function coverage(project, note, files = codeFiles(project)) {
  const total = Object.keys(files).length;
  const opened = new Set([...(note.read || []), ...proofsOf(note).map(p => p.proof.file)].map(f => path.posix.normalize(String(f).replace(/\\/g, '/'))).filter(f => files[f])).size;
  if (!total) return '';
  return total === 1 ? 'Claude opened the only code file for this.' : opened >= total ? `Claude opened all ${total} code files for this.` : `Claude opened ${opened} of ${total}${total >= MAX_FILES ? '+' : ''} code files for this. The rest weren't checked.`;
}

/* ---------- the picture ---------- */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function wrap(s, max) {
  const lines = [''];
  for (const w of squash(s).split(' ')) {
    const last = lines[lines.length - 1];
    if (last && (last + ' ' + w).length > max) lines.push(w); else lines[lines.length - 1] = last ? last + ' ' + w : w;
  }
  return lines;
}

// Inside a Claude reply the app supplies these styles. A saved file has to carry its own.
const FILE_STYLE = '<style>text{font-family:"Segoe UI","Helvetica Neue",Arial,sans-serif;fill:#2c2c2c}.th{font-size:14px;font-weight:500}.ts{font-size:12px;fill:#5e5e5e}rect{stroke-width:.5}.c-gray rect{fill:#efefef;stroke:#5e5e5e}.c-amber rect{fill:#faeeda;stroke:#854f0b}.c-amber .th{fill:#633806}.c-amber .ts{fill:#854f0b}.c-teal rect{fill:#e1f5ee;stroke:#0f6e56}.c-teal .th{fill:#085041}.c-teal .ts{fill:#0f6e56}line{stroke:#878787}</style>';

/** Plain boxes, kept short on purpose: in a reply, Claude has to write out every character of this. */
export function drawSvg(note, { file = false, footer = '' } = {}) {
  const out = [];
  const text = (x, y, s, c = 'ts') => out.push(`<text class="${c}" x="${x}" y="${y}">${esc(s)}</text>`);
  const box = (color, x, y, w, title, sub, prompt) => {
    const click = prompt && !file ? ` onclick="sendPrompt(${esc(JSON.stringify(prompt))})"` : '';
    out.push(`<g class="${click ? 'node ' : ''}c-${color}"${click}><rect x="${x}" y="${y}" width="${w}" height="48" rx="4"/><text class="th" x="${x + 12}" y="${y + 20}">${esc(title)}</text><text class="ts" x="${x + 12}" y="${y + 37}">${esc(sub)}</text></g>`);
  };
  let y = 20;
  if (note.steps.some(s => s.surprise)) { text(350, y, 'Amber: you may not expect this'); y += 12; }
  note.steps.forEach((s, i) => {
    if (i) out.push(`<line class="arr" x1="175" y1="${y - 16}" x2="175" y2="${y - 2}"${file ? '' : ' marker-end="url(#arrow)"'}/>`);
    box('gray', 40, y, 270, s.title, s.detail);
    if (s.surprise) {
      out.push(`<line class="leader" x1="310" y1="${y + 24}" x2="350" y2="${y + 24}"${file ? ' stroke-dasharray="3 3"' : ''}/>`);
      box('amber', 350, y, 290, s.surprise.title, s.surprise.detail);
    }
    y += 66;
  });
  if (note.asks?.length) {
    y += 14; text(40, y, 'Ask next, to make this tool better', 'th'); y += 12;
    note.asks.forEach((a, i) => box('teal', 40 + i * 205, y, 190, a.title, a.gain, a.prompt));
    y += 48;
  }
  y += 30; text(40, y, `Tip for your next tool: ${note.tip.title}`, 'th');
  for (const l of wrap(note.tip.say, 90)) text(40, y += 18, l);
  if (footer) text(40, y += 28, footer);
  const H = y + 20;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${file ? 680 : '100%'}" viewBox="0 0 680 ${H}" role="img"><title>${esc(note.tool)}</title><desc>Steps run top to bottom. Amber boxes are things the code does that you may not expect.</desc>${file ? `${FILE_STYLE}<path fill="#fff" d="M0 0h680v${H}H0z"/>` : ''}${out.join('')}</svg>`;
}

/** The same thing for a terminal, where nothing can be drawn. */
export function drawText(note, footer = '') {
  const lines = [note.tool, ''];
  note.steps.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.title}: ${s.detail}`);
    if (s.surprise) lines.push(`   ! ${s.surprise.title}. ${s.surprise.detail}`);
  });
  if (note.asks?.length) { lines.push('', 'Ask next'); note.asks.forEach((a, i) => lines.push(`${i + 1}. ${a.title} (${a.gain})`)); }
  lines.push('', `Tip for your next tool: ${note.tip.title}`, `Say: ${note.tip.say}`);
  if (footer) lines.push('', footer);
  return lines.join('\n');
}

/** how: "svg" for inside a reply, "text" for a terminal, "file" to save a picture for a README. */
export function draw(project, how = 'text') {
  let note;
  try { note = readNote(project); } catch (e) { return { errors: [`note.json is not valid JSON: ${e.message}`] }; }
  if (!note) return { errors: [`no ${DIR}/note.json yet`] };
  const errors = checkNote(project, note);
  if (errors.length) return { errors };
  const seen = new Set(load(project, 'reviewed.json') || []);
  const unread = proofsOf(note).filter(p => !seen.has(pointId(p)));
  if (unread.length) return { errors: [`${unread.length} point${unread.length > 1 ? 's' : ''} not double-checked yet: run "review" and reread the code beside each one`] };
  const files = codeFiles(project), footer = coverage(project, note, files);
  store(project, 'shown.json', files);
  if (how !== 'file') return { errors, out: how === 'svg' ? drawSvg(note, { footer }) : drawText(note, footer) };
  const file = path.join(project, DIR, 'picture.svg');
  fs.writeFileSync(file, drawSvg(note, { file: true, footer }));
  return { errors, out: file };
}

/* ---------- when to speak up ---------- */
const GIT = String.raw`\bgit\b(?:\s+-C\s+(?:"[^"]+"|'[^']+'|\S+)|\s+-c\s+\S+)*\s+`;
const SAVE = new RegExp(GIT + 'commit\\b');
const PUBLISH = new RegExp(GIT + String.raw`push\b|\bvercel\b(?!\s+(?:env|logs|ls|list|login|link|dev|pull|whoami|--version))|\bnetlify\s+deploy\b|\bnpm\s+publish\b|\bgh\s+repo\s+create\b.*--push|\bfirebase\s+deploy\b|\bwrangler\s+(?:pages\s+)?(?:deploy|publish)\b`);

export function eventOf(command) {
  const c = String(command || '');
  if (PUBLISH.test(c)) return 'publish';
  return SAVE.test(c) ? 'save' : null;
}

/** Commands often start with "cd somewhere" or use "git -C somewhere": follow them to the right project. */
export function folderOf(command, cwd) {
  const c = String(command || '');
  const m = c.match(/\bgit\s+-C\s+("[^"]+"|'[^']+'|\S+)/) || c.match(/^\s*(?:cd|Set-Location)\s+("[^"]+"|'[^']+'|[^\s;&]+)/);
  if (!m) return cwd;
  let p = m[1].replace(/^["']|["']$/g, '');
  if (process.platform === 'win32') p = p.replace(/^\/([a-z])(?=\/|$)/i, '$1:');
  return path.resolve(cwd, p);
}
export function rootOf(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git')) || fs.existsSync(path.join(d, DIR))) return d;
    if (d === path.dirname(d)) return path.resolve(dir);
  }
}
const CODE = ['package.json', 'requirements.txt', 'pyproject.toml', 'index.html', 'Cargo.toml', 'go.mod', 'composer.json', 'Gemfile', 'pubspec.yaml', DIR];
const looksLikeCode = dir => CODE.some(f => fs.existsSync(path.join(dir, f)));

const WHILE_WORKING = `PlainLogic is on. The person building this may not read code, so help them see what you decided for them.
After a reply in which you added a feature or changed the logic (where data comes from, how much is checked, the rules it decides by, what AI does, what is saved or sent), end with:

**Ask next**
1. "<a ready-to-send prompt>" *<what they gain, and the cost if any>*
2. "<another>" *<gain>*

Two points, three at most. Each must come from a choice in the code you just wrote, preferably one they never asked for. If they reply with just a number, do that one.
Leave it out while fixing something broken, for colour, wording or layout changes, when they skipped the same point before, or when nothing is worth saying. If the tool already does its job, say it is good enough to share instead.
Before you run a push or a deploy, use the plainlogic skill first if there is no up-to-date picture. Never hold up the publish for it.`;

export function hook(input) {
  const cwd = input.cwd || process.cwd();
  if (input.hook_event_name === 'SessionStart') {
    const root = rootOf(cwd);
    if (!looksLikeCode(root) || fs.existsSync(path.join(root, DIR, 'off'))) return null;
    return { event: 'SessionStart', text: WHILE_WORKING };
  }
  if (input.hook_event_name !== 'PostToolUse') return null;
  const command = input.tool_input?.command, what = eventOf(command);
  if (!what) return null;
  const root = rootOf(folderOf(command, cwd));
  if (!looksLikeCode(root) || fs.existsSync(path.join(root, DIR, 'off'))) return null;
  const s = status(root);
  if (s.state === 'fresh') return null;
  let text;
  if (s.state === 'none') text = `PlainLogic: ${what === 'publish' ? 'this was just published' : 'this is the first save'} and ${root} has no picture yet. Finish what the person asked for, then use the plainlogic skill to show them how their tool works.`;
  else {
    const list = [...s.gone, ...s.files], what_changed = list.slice(0, 6).join('; ') + (list.length > 6 ? `; and ${list.length - 6} more` : '');
    text = what === 'publish'
      ? `PlainLogic: this was just published, and code in ${root} has changed since its picture was drawn (${what_changed}). Finish what the person asked for. If the logic changed, use the plainlogic skill to redraw it. If only looks or wording changed, say nothing.`
      : `PlainLogic: code in ${root} has changed since its picture was drawn (${what_changed}). Don't redraw it. If the logic changed, end your reply with one plain line saying what works differently now, old to new, and that /plainlogic shows the new picture. If only looks or wording changed, say nothing.`;
  }
  return { event: 'PostToolUse', text };
}

/* ---------- command line ---------- */
function main() {
  const [cmd, dir] = process.argv.slice(2);
  if (cmd === 'hook') {
    // A helper must never break someone's session, so any trouble here ends quietly.
    try {
      const r = hook(JSON.parse(fs.readFileSync(0, 'utf8')));
      if (r) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: r.event, additionalContext: r.text } }));
    } catch { /* stay silent */ }
    return;
  }
  const project = path.resolve(dir || '.');
  if (cmd === 'status') { const s = status(project); console.log(s.state); s.gone.forEach(g => console.log(`  no longer true: ${g}`)); s.files.forEach(f => console.log(`  ${f}`)); return; }
  if (cmd === 'draw' || cmd === 'review') {
    const r = cmd === 'review' ? review(project) : draw(project, process.argv.includes('--svg') ? 'svg' : process.argv.includes('--file') ? 'file' : 'text');
    if (r.errors.length) {
      console.log(`${cmd === 'draw' ? 'Not drawn. ' : ''}${r.errors.length} thing${r.errors.length > 1 ? 's' : ''} to fix in .plainlogic/note.json:`);
      r.errors.forEach(e => console.log(`  - ${e}`));
      process.exitCode = 1; return;
    }
    if (cmd === 'review') console.log(r.count ? `Reread each point beside its code. Drop or fix any the code doesn't clearly support.\n\n${r.out}` : 'Every point was already double-checked.');
    else console.log(r.out);
    return;
  }
  console.log('Use: plainlogic.mjs review <project> | draw <project> [--svg | --file] | status <project> | hook');
  process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main();
