import { evaluate } from '../js/eval.js';
import { REF_ELEMENTS } from './ref.mjs';
const t0 = Date.now();
const r = evaluate(REF_ELEMENTS);
console.log('REF grade', r.grade, r.total, r.blocks.map(b => `${b.k}:${b.pts}/${b.max}`).join(' '), 'ms', Date.now() - t0);
console.log(r.items.filter(i => i.pct < 100).map(i => `${i.key} ${i.pct}% ${i.detail}`).join('\n'));
console.log('warns', r.warns);
const e = evaluate([]);
console.log('EMPTY grade', e.grade, e.warns.length);
const bad = REF_ELEMENTS.map(x => x.type === 'psa' ? { ...x, x: 2750, y: 3250 } : x.type === 'pma' ? { ...x, x: 2760, y: 3300 } : x);
const b = evaluate(bad); console.log('BAD grade', b.grade, b.warns.slice(0, 6));
if (r.grade < 9 || e.grade !== 1) { console.error('FAIL'); process.exit(1); }
