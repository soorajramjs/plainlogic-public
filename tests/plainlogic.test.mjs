import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkNote, checkProof, codeFiles, draw as drawOnly, review, drawSvg, drawText, eventOf, folderOf, hook, status } from '../skills/plainlogic/plainlogic.mjs';

// Most tests aren't about the second look, so do it first, as the skill does.
const draw = (dir, how) => { review(dir); return drawOnly(dir, how); };
const ENGINE = fileURLToPath(new URL('../skills/plainlogic/plainlogic.mjs', import.meta.url));
const CODE = `export function find(q) {\n  try { return search(q, 40); }\n  catch { return { hits: 0, rows: [] }; }\n}\n`;
const note = () => ({
  tool: 'Demo <1>', read: ['app.js'],
  steps: [
    { title: 'Takes your idea', detail: 'One line of text', file: 'app.js', quote: 'export function find(q) {' },
    { title: 'Searches', detail: 'Top 40 matches', file: 'app.js', quote: 'return search(q, 40);',
      surprise: { title: 'A crash looks like zero', detail: 'You see "no rivals"', file: 'app.js', quote: 'catch { return { hits: 0, rows: [] }; }' } },
    { title: 'Shows the count', detail: 'How many are close', file: 'app.js', quote: '{ hits: 0, rows: [] }' },
  ],
  asks: [{ title: 'Say when it fails', gain: 'No false good news', prompt: 'Show an error when the search fails.' }],
  tip: { title: 'Say what failure should look like', say: 'If a search fails, say so. Never show it as zero results.' },
});
function project(n = note()) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plain-'));
  fs.writeFileSync(path.join(dir, 'app.js'), CODE);
  fs.writeFileSync(path.join(dir, 'package.json'), '{}');
  if (n) { fs.mkdirSync(path.join(dir, '.plainlogic')); fs.writeFileSync(path.join(dir, '.plainlogic', 'note.json'), JSON.stringify(n)); }
  return dir;
}
const after = (cwd, command) => hook({ hook_event_name: 'PostToolUse', cwd, tool_input: { command } });

test('a true note is drawn, and the folder hides itself from git', () => {
  const dir = project(), r = draw(dir);
  assert.deepEqual(r.errors, []);
  assert.equal(fs.readFileSync(path.join(dir, '.plainlogic', '.gitignore'), 'utf8'), '*\n');
  assert.match(r.out, /! A crash looks like zero/);
});
test('a made-up quote is rejected and nothing is drawn', () => {
  const n = note(); n.steps[1].surprise.quote = 'catch { throw new Error("search failed") }';
  const dir = project(n), r = draw(dir);
  assert.match(r.errors.join(), /quote is not in app\.js/);
  assert.equal(status(dir).state, 'none');
});
test('missing, tiny and outside-the-project proof is rejected', () => {
  const dir = project();
  assert.match(checkProof(dir, { file: 'app.js' }), /no file and quote/);
  assert.match(checkProof(dir, { file: 'app.js', quote: 'return' }), /too short/);
  assert.match(checkProof(dir, { file: '../secret.txt', quote: 'something long enough' }), /outside/);
  assert.match(checkProof(dir, { file: 'nope.js', quote: 'something long enough' }), /not found/);
});
test('spacing differences in a quote are fine', () => {
  assert.equal(checkProof(project(), { file: 'app.js', quote: 'return   search(q, 40); }\n catch {' }), null);
});
test('text that would not fit is rejected', () => {
  const n = note(); n.steps[0].title = 'This title is much too long to fit on the card'; n.asks = Array(4).fill(n.asks[0]);
  const e = checkNote(project(n), n).join();
  assert.match(e, /limit is 30/); assert.match(e, /limit is 3/);
});
test('names are escaped in the picture', () => {
  const svg = drawSvg(note());
  assert.ok(svg.includes('Demo &lt;1&gt;') && !svg.includes('Demo <1>'));
});
test('the reply version is small and clickable, the file version stands alone', () => {
  const n = note(); n.asks[0].prompt = `Say "it failed", don't show <0>`;
  const svg = drawSvg(n), file = drawSvg(n, { file: true });
  assert.ok(svg.length < 5000);
  const click = svg.match(/onclick="([^"]+)"/)[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  assert.equal(new Function('sendPrompt', click + ';')((s) => assert.equal(s, n.asks[0].prompt)), undefined);
  assert.ok(file.includes('<style>') && !file.includes('sendPrompt'));
  assert.match(drawText(n), /Tip for your next tool/);
});
test('status follows the code: none, fresh, changed', () => {
  const dir = project();
  assert.equal(status(dir).state, 'none');
  draw(dir);
  assert.equal(status(dir).state, 'fresh');
  fs.writeFileSync(path.join(dir, 'app.js'), CODE.replace('40', '200'));
  assert.deepEqual(status(dir), { state: 'changed', gone: ['Step 2 "Searches"'], files: ['changed: app.js'] });
});
test('only real saves and publishes count', () => {
  for (const c of ['git commit -m "x"', 'git -C "D:/a b" commit -m x', 'cd app && git add . && git commit -m x']) assert.equal(eventOf(c), 'save', c);
  for (const c of ['git push', 'git -C /d/app push origin main', 'vercel --prod', 'npx vercel', 'netlify deploy --prod', 'npm publish']) assert.equal(eventOf(c), 'publish', c);
  for (const c of ['git status', 'vercel env ls', 'vercel dev', 'npm run build', 'git log', undefined]) assert.equal(eventOf(c), null, String(c));
});
test('it follows cd and git -C to the right project', () => {
  const base = path.resolve('/work');
  assert.equal(folderOf('cd app && git commit', base), path.join(base, 'app'));
  assert.equal(folderOf('git -C "my app" push', base), path.join(base, 'my app'));
  assert.equal(folderOf('git commit', base), base);
});
test('first save asks for a picture, fresh stays quiet, a change gets one line', () => {
  const dir = project();
  assert.match(after(dir, 'git commit -m x').text, /first save/);
  draw(dir);
  assert.equal(after(dir, 'git commit -m x'), null);
  assert.equal(after(dir, 'git push'), null);
  fs.writeFileSync(path.join(dir, 'app.js'), CODE.replace('40', '200'));
  assert.match(after(dir, 'git commit -m x').text, /Don't redraw/);
  assert.match(after(dir, 'git push').text, /redraw it/);
  fs.writeFileSync(path.join(dir, '.plainlogic', 'off'), '');
  assert.equal(after(dir, 'git push'), null);
});
test('the working tips load in code projects only', () => {
  const start = cwd => hook({ hook_event_name: 'SessionStart', cwd });
  assert.match(start(project(null)).text, /Ask next/);
  assert.equal(start(fs.mkdtempSync(path.join(os.tmpdir(), 'plain-'))), null);
});
test('the command line works, and a broken event never breaks a session', () => {
  const run = (args, input) => spawnSync(process.execPath, [ENGINE, ...args], { input, encoding: 'utf8' });
  const bad = run(['hook'], 'not json');
  assert.equal(bad.status, 0); assert.equal(bad.stdout, '');
  const dir = project(null);
  const ok = JSON.parse(run(['hook'], JSON.stringify({ hook_event_name: 'SessionStart', cwd: dir })).stdout);
  assert.equal(ok.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.equal(run(['draw', dir]).status, 1);
  const good = project();
  assert.match(run(['draw', good]).stdout, /not double-checked/);
  assert.match(run(['review', good]).stdout, /Reread each point/);
  assert.equal(run(['draw', good]).status, 0);
});

test('a brand new feature is noticed, in an old file or a new one', () => {
  const dir = project(); draw(dir);
  fs.appendFileSync(path.join(dir, 'app.js'), 'export function wipe() { deleteEverything(); }\n');
  fs.writeFileSync(path.join(dir, 'admin.js'), 'export const admin = true;\n');
  assert.equal(status(dir).state, 'changed');
  assert.deepEqual(status(dir).files.sort(), ['changed: app.js', 'new: admin.js']);
  assert.match(after(dir, 'git commit -m x').text, /admin\.js/);
  fs.rmSync(path.join(dir, 'admin.js')); fs.writeFileSync(path.join(dir, 'app.js'), CODE);
  assert.equal(status(dir).state, 'fresh');
});
test('styles, tests, installed packages and line endings are not a change', () => {
  const dir = project(); draw(dir);
  fs.writeFileSync(path.join(dir, 'style.css'), 'a{}'); fs.writeFileSync(path.join(dir, 'app.test.js'), 'x');
  fs.mkdirSync(path.join(dir, 'node_modules')); fs.writeFileSync(path.join(dir, 'node_modules', 'x.js'), 'x');
  fs.writeFileSync(path.join(dir, 'app.js'), CODE.replace(/\n/g, '\r\n'));
  assert.deepEqual(Object.keys(codeFiles(dir)), ['app.js']);
  assert.equal(status(dir).state, 'fresh');
});
test('nothing is drawn until each point was read beside its code', () => {
  const dir = project();
  assert.match(drawOnly(dir).errors.join(), /4 points not double-checked/);
  const r = review(dir);
  assert.equal(r.count, 4); assert.match(r.out, /3  {3}catch \{ return/);
  assert.deepEqual(drawOnly(dir).errors, []);
  const n = note(); n.steps[0].detail = 'Emails your boss';
  fs.writeFileSync(path.join(dir, '.plainlogic', 'note.json'), JSON.stringify(n));
  assert.match(drawOnly(dir).errors.join(), /1 point not double-checked/);
  assert.equal(review(dir).count, 1);
});
test('the picture says how much was read', () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, 'b.js'), 'b'); fs.writeFileSync(path.join(dir, 'c.py'), 'c');
  assert.match(draw(dir).out, /opened 1 of 3 code files for this\. The rest weren't checked/);
  assert.match(draw(dir, 'svg').out, /opened 1 of 3/);
  const n = note(); delete n.read;
  assert.match(checkNote(dir, n).join(), /read is missing/);
});
