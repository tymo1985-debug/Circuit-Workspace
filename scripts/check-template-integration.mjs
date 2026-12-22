#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';

globalThis.self = globalThis;
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.document = { querySelector: () => null, querySelectorAll: () => [] };

const letters = await import('../congress-project/js/letters.js');
const state = await import('../congress-project/js/state.js');

await import('../shared/escape.js');
await import('../shared/doc-format.js');
assert.equal(
  letters.renderPlain('Header\n\n**bold *italic*** and __under__\nnext'),
  '<p class="letter-header" style="text-align:right">Header</p><p><strong>bold <em>italic</em></strong> and <u>under</u><br>next</p>',
  'nested Congress text markup must produce balanced HTML',
);

state.store.st = {
  settings: { font: 'Arial', fontSize: 17 },
  congresses: [],
  activeId: null,
};

const rows = {
  explicit: { id: 'explicit', context: 'custom', module: 'congress-project', format: 'text', translations: { uk: { body: 'EXPLICIT' } } },
  type: { id: 'type', context: 'congress.assignment.invitation:Talk', module: 'congress-project', format: 'text', translations: { uk: { body: 'TYPE' } } },
  common: { id: 'common', context: 'congress.assignment.invitation', module: 'congress-project', format: 'text', translations: { uk: { body: 'COMMON' } } },
};
globalThis.CWDocLang = { get: () => 'uk' };
globalThis.CWTemplates = {
  stored: true,
  get: id => rows[id] || null,
  text(key) {
    const row = rows[key] || Object.values(rows).find(x => x.context === key);
    if (!row) return null;
    return { id: row.id, body: row.translations.uk.body, lang: 'uk', format: row.format, custom: true };
  },
};

assert.equal(letters.pickTemplate({ type: 'Talk', letterTemplateId: 'explicit' }), 'EXPLICIT');
delete rows.explicit;
assert.equal(letters.pickTemplate({ type: 'Talk', letterTemplateId: 'explicit' }), 'TYPE', 'deleted explicit template must fall back to type-specific');
delete rows.type;
assert.equal(letters.pickTemplate({ type: 'Talk', letterTemplateId: 'explicit' }), 'COMMON', 'deleted explicit template must eventually fall back to common');

/* Две вкладки с общей базой: сохранение не стирает чужую правку (22.12.2026). */
const ROOT = new URL('..', import.meta.url);
const idb = new IDBFactory();
function tab() {
  const c = { indexedDB: idb, IDBKeyRange, console, setTimeout, clearTimeout, Promise };
  c.self = c; c.window = c;
  vm.createContext(c);
  ['shared/db.js', 'shared/templates/namespaces.js', 'shared/templates/builtin.js', 'shared/templates.js']
    .forEach((f) => vm.runInContext(readFileSync(new URL(f, ROOT), 'utf8'), c, { filename: f }));
  return c.CWTemplates;
}
const ID = 'sys.visit.congregation.letter';
const a = tab(), b = tab();
await a.init(); await b.init();
const shown = b.snapshot(ID, 'uk');

await a.save(ID, 'de', { body: 'DE-A' });
await b.save(ID, 'uk', { body: 'UK-B' }, { expect: shown });
await a.reload();
assert.equal(a.text(ID, 'de').body, 'DE-A', 'saving UK from a stale tab must keep DE saved elsewhere');
assert.equal(a.text(ID, 'uk').body, 'UK-B');
const SCHOOL = 'sys.school.congregation.letter';
const enBefore = a.snapshot(SCHOOL, 'en').body;
await a.save(SCHOOL, 'uk', { body: 'UK-S' });
assert.ok(enBefore);
assert.equal(a.snapshot(SCHOOL, 'en').body, enBefore, 'first save keeps the builtin text of other languages');

const before = a.snapshot(ID, 'uk');
await b.save(ID, 'uk', { body: 'UK-B2' });
await assert.rejects(a.save(ID, 'uk', { body: 'UK-A' }, { expect: before }), (e) => e.code === 'conflict');
await b.reload();
assert.equal(b.text(ID, 'uk').body, 'UK-B2', 'conflict must not write anything');
await a.save(ID, 'uk', { body: 'UK-B2' }, { expect: before });
await a.save(ID, 'uk', { body: 'UK-A' });
await b.reload();
assert.equal(b.text(ID, 'uk').body, 'UK-A', 'save without expect overwrites');

const pagesBefore = a.snapshot(ID, 'uk');
await b.save(ID, 'uk', { pages: [{ id: 'p', title: '', html: 'B' }] });
await a.save(ID, 'uk', { body: 'UK-A2' }, { expect: pagesBefore });
assert.equal(a.get(ID).pages[0].html, 'B', 'text-only save must keep pages changed elsewhere');
await assert.rejects(a.save(ID, 'uk', { pages: [] }, { expect: pagesBefore }), (e) => e.code === 'conflict');

const USR = 'usr.test';
await a.save(USR, 'uk', { body: 'X', context: 'c', module: 'congress-project' });
const usr = a.snapshot(USR, 'uk');
await b.reload(); await b.reset(USR);
await assert.rejects(a.save(USR, 'uk', { body: 'Y' }, { expect: usr }), (e) => e.code === 'conflict', 'deleted elsewhere is a conflict');

console.log('Template integration regression checks passed.');
