// Run: node test.mjs — self-check of the rules engine on the example records.
import assert from 'node:assert/strict';
import { assess } from './engine.js';
import { EXAMPLES } from './examples.js';

const by = id => EXAMPLES.find(e => e.id === id);
const s = (id, y = 2026) => assess(by(id), y);

assert.equal(s('RCAR-000101').status, 'pd');                 // Schulz d.1942 → PD 2013
assert.ok(s('RCAR-000101').mismatch);                        // marked InC
assert.equal(s('RCAR-000102').status, 'pd');                 // Matejko + Art.14 reproduction
assert.match(s('RCAR-000102').mismatch, /CC licence/);
const pooh = s('RCAR-000103');
assert.equal(pooh.status, 'protected');
assert.equal(pooh.comps[0].result.status, 'protected');      // Milne d.1956 → PD 1 Jan 2027
assert.equal(s('RCAR-000103', 2027).comps[0].result.status, 'pd');
assert.equal(pooh.objectPdFrom, 2058);                       // Tuwim d.1987
assert.equal(s('RCAR-000104').comps[0].result.pdFrom, 2047); // Stryjeńska d.1976
assert.equal(s('RCAR-000105').status, 'likely_pd');          // PL pre-1994 photo rule
assert.equal(assess({ ...by('RCAR-000105'), jurisdiction: 'DE' }, 2026).status, 'protected'); // anon 1956 → 2027
assert.equal(s('RCAR-000106').status, 'unknown');            // abstains
assert.equal(s('RCAR-000107').status, 'pd');                 // Kollwitz d.1945
// joint authorship: last survivor
assert.equal(assess({ jurisdiction: 'PL', purpose: 'online', components: [{ label: 'x', authors: [{ name: 'a', died: 1900 }, { name: 'b', died: 1960 }] }] }, 2026).comps[0].result.pdFrom, 2031);
console.log('engine ok');

// collection sample + RCAR structure
import { rcar } from './engine.js';
import { COLLECTION_CSV } from './examples.js';
const r = rcar(by('RCAR-000106'), s('RCAR-000106'));
assert.equal(r.evidence.length, 2);
assert.equal(r.assessment.components[0].status, 'pd');      // author d.1951 → PD since 2022
assert.equal(r.assessment.status, 'unknown');                // illustrator unresolved
assert.match(r.authorisation, /does not grant permission/);
assert.equal(COLLECTION_CSV.trim().split('\n').length, 17);
// AI training: rights reservation flips the verdict for protected works
const ai = { jurisdiction: 'PL', purpose: 'ai', components: [{ label: 'x', authors: [{ name: 'a', died: 1980 }] }] };
assert.equal(assess({ ...ai, tdmReservation: 'reserved' }, 2026).purpose.verdict, 'licence');
assert.equal(assess({ ...ai, tdmReservation: 'none' }, 2026).purpose.verdict, 'allowed');
assert.equal(assess(ai, 2026).purpose.verdict, 'conditional');
console.log('rcar ok');
