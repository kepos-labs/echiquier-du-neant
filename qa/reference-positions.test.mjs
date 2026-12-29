import assert from 'node:assert/strict';
import {newGame,playMove,playSpell,normalMoves,spellActions,availableSpells,outcome} from '../public/echiquier/engine.mjs';
import {encodeCanonical} from '../public/echiquier/match-codec.mjs';
import {references} from './fixtures/a16-reference-positions.mjs';

// Expected values live ONLY in the handwritten fixture; no engine-derived golden values.
const actualPiece=(g,s)=>{const p=g.chess.get(s);return p?p.color+p.type:null;};
function execute(c){
 const g=newGame(...c.frames,c.fen,{rapid:true,seed:12345,...c.options});
 for(const a of c.steps){
  const before=encodeCanonical(g);
  const committed=a.kind==='move'?playMove(g,a.from,a.to,a.promotion):playSpell(g,a.spellId,a.from,a.to);
  assert.equal(committed,a.ok,`commit ${a.kind} ${a.spellId??''} ${a.from}→${a.to}`);
  if(!a.ok)assert.equal(encodeCanonical(g),before,'rejected action must leave the entire canonical state unchanged');
 }
 const e=c.expect;
 if(e.queryOnly){const before=encodeCanonical(g);normalMoves(g);for(const sp of availableSpells(g))spellActions(g,sp.id);assert.equal(encodeCanonical(g),before,'queries must not mutate canonical state');}
 for(const [sq,want] of Object.entries(e.pieces||{}))assert.equal(actualPiece(g,sq),want,`piece ${sq}`);
 for(const [sq,id] of Object.entries(e.ids||{}))assert.equal(g.ids[sq],id,`identity ${sq}`);
 for(const [side,n] of Object.entries(e.grave||{}))assert.equal(g.grave[side].length,n,`grave ${side}`);
 for(const [side,spells] of Object.entries(e.slots||{}))for(const [id,n] of Object.entries(spells))assert.equal(g.slots[side][id].remaining,n,`charges ${side}:${id}`);
 for(const [sq,kind] of Object.entries(e.terrain||{}))assert.equal(g.terrain[sq]?.kind,kind,`terrain ${sq}`);
 if(e.offboard)assert.deepEqual(Object.values(g.offboard).map(({id,type})=>({id,type})),e.offboard,'offboard identity/type');
 for(const field of ['turns','flames','bonus'])for(const [side,n] of Object.entries(e[field]||{}))assert.equal(g[field][side],n,`${field} ${side}`);
 for(const field of ['ply','rollIndex'])if(Object.hasOwn(e,field))assert.equal(g[field],e[field],field);
 if(Object.hasOwn(e,'seat'))assert.equal(g.chess.turn(),e.seat,'next seat');
 if(Object.hasOwn(e,'ep'))assert.equal(g.chess.fen({forceEnpassantSquare:true}).split(' ')[3],e.ep,'en-passant right');
 if(Object.hasOwn(e,'castle'))assert.equal(g.chess.fen().split(' ')[2],e.castle,'castle right');
 if(Object.hasOwn(e,'outcome'))assert.deepEqual(outcome(g),e.outcome,'terminal outcome');
}
const requested=process.argv.slice(2);
const cases=references.filter(c=>!requested.length||requested.includes(c.id));
if(!cases.length)throw Error('Unknown reference position ID');
let failures=0;
for(const c of cases){try{execute(c);console.log(`PASS ${c.id} ${c.rule}`);}catch(e){failures++;console.error(`FAIL ${c.id} ${c.rule}: ${e.message}\n  Oracle: ${c.why}\n  FEN: ${c.fen}`);}}
console.log(`A16 independent references: ${cases.length-failures}/${cases.length} PASS, ${failures} FAIL`);
if(failures)process.exitCode=1;
