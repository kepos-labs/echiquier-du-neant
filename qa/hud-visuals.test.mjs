import assert from 'node:assert/strict';
import test from 'node:test';
import {prioritizeStatuses,selectStatusChips,selectStatusOverlays,formatCompactTerrain,formatDurationLong} from '../public/echiquier/hud-visuals.mjs';

const kinds=['stone','root','rift','absolute','absorb','disarm','expose','range','smoke','conditional','mark'];
const tokens=Object.freeze(kinds.slice().reverse().map(kind=>Object.freeze({kind,icon:kind,turns:2})));

test('All known status archetypes prioritized editorially without mutation, unknown last, stable same-kind order',()=>{
 const snapshot=JSON.stringify(tokens);
 assert.deepEqual(prioritizeStatuses(tokens).map(f=>f.kind),kinds);
 assert.equal(JSON.stringify(tokens),snapshot);
 const unknown={kind:'__proto__',icon:'?'};
 assert.deepEqual(prioritizeStatuses([unknown,...tokens]).map(f=>f.kind),[...kinds,'__proto__']);
 const first={kind:'mark',label:'Première'},second={kind:'mark',label:'Seconde'};
 assert.deepEqual(prioritizeStatuses([first,second]),[first,second]);
});

test('At most two status micro-badges, overflow counts every hidden token and overlays are deduplicated',()=>{
 assert.deepEqual(selectStatusChips([]),[]);
 assert.deepEqual(selectStatusChips([{kind:'mark',icon:'M',count:3}]),[{kind:'mark',text:'M×3'}]);
 assert.equal(selectStatusChips(tokens.slice(0,2)).length,2);
 assert.deepEqual(selectStatusChips(tokens),[{kind:'stone',text:'stone 2'},{kind:'overflow',text:'+10'}]);
 assert.deepEqual(selectStatusOverlays([tokens.at(-1),tokens.at(-1),...tokens]),['stone','root']);
});

test('Stacked terrain keeps a visible count and represents established permanent tokens without inventing a clock',()=>{
 assert.equal(formatCompactTerrain([]),'');
 assert.equal(formatCompactTerrain([{icon:'◇',turns:null}]),'◇∞');
 assert.equal(formatCompactTerrain([{icon:'◇',turns:2},{icon:'✦',turns:4}]),'◇2 +1');
 assert.equal(formatDurationLong(1),'1 tour');
 assert.equal(formatDurationLong(2),'2 tours');
});
