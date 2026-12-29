import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {applyIntent,encodeCanonical,replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';
const board='7k/8/8/r7/8/n7/7P/K7';
const mirror=b=>b.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
const spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const move=(from,to)=>({kind:'move',from,to});
async function submit(g,intent,entries){const r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'balloon-order-'+entries.length,intent});assert.ok(r.ok,`${JSON.stringify(intent)}: ${r.code}`);entries.push(r.entry);return r.state;}
for(const color of ['w','b'])for(const order of ['rook-first','knight-first'])test(`Plein Air grouped safe return (${color}, ${order})`,async()=>{
 const sq=s=>color==='w'?s:s[0]+(9-Number(s[1]));
 let g=E.newGame(color==='w'?'follie':'volt',color==='w'?'volt':'follie',(color==='w'?board:mirror(board))+' '+color+' - - 0 1',{rapid:true});
 const initial=encodeCanonical(g),entries=[],rook=g.ids[sq('a5')],knight=g.ids[sq('a3')];
 g=await submit(g,spell('sketch','mode:effigy',sq('b4')),entries);
 g=await submit(g,move(sq('h8'),sq('g8')),entries);
 g=await submit(g,spell('pleinair',sq(order==='rook-first'?'a5':'a3'),sq(order==='rook-first'?'a3':'a5')),entries);
 assert.equal(Object.keys(g.offboard).length,2);assert.equal(g.ids[sq('a5')],undefined);assert.equal(g.ids[sq('a3')],undefined);
 g=await submit(g,move(sq('g8'),sq('f8')),entries);
 assert.ok(E.spellActions(g,'balloonPop','global').some(a=>a.to==='global'),'the two original squares together keep both kings safe');
 const ply=g.ply,turn=g.chess.turn();g=await submit(g,spell('balloonPop','global'),entries);
 assert.equal(g.ids[sq('a5')],rook);assert.equal(g.ids[sq('a3')],knight);assert.equal(Object.keys(g.offboard).length,0);assert.equal(g.ply,ply);assert.equal(g.chess.turn(),turn);assert.equal(E.isCheck(g,'w'),false);assert.equal(E.isCheck(g,'b'),false);
 assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
});
test('Plein Air still refuses to pop when returning one rook checks its caster; no mutation',async()=>{
 let g=E.newGame('follie','volt',board+' w - - 0 1',{rapid:true});const entries=[];g=await submit(g,spell('sketch','mode:effigy','b4'),entries);g=await submit(g,move('h8','g8'),entries);g=await submit(g,spell('pleinair','a5'),entries);g=await submit(g,move('a3','b5'),entries);
 const before=encodeCanonical(g);assert.equal(E.spellActions(g,'balloonPop','global').length,0);const r=await applyIntent(g,{seat:'w',expectedSeq:entries.length,actionId:'illegal-pop',intent:spell('balloonPop','global')});assert.equal(r.ok,false);assert.equal(encodeCanonical(g),before);assert.equal(Object.keys(g.offboard).length,1);
});
// Hildryn's self-immobilization and shield use ply clocks. Only the Ventre
// suspends these clocks; Plein Air storage lets normal time pass.
for(const color of ['w','b'])test(`Ventre suspends authentic Aegis clock and returns exact identity (${color})`,async()=>{
 const sq=s=>color==='w'?s:s[0]+(9-Number(s[1]));const b='4k3/8/8/3n4/3R4/8/8/4K3';
 let g=E.newGame(color==='w'?'grendel':'hildryn',color==='w'?'hildryn':'grendel',(color==='w'?b:mirror(b))+' '+(color==='w'?'b':'w')+' - - 0 1',{rapid:true});
 const initial=encodeCanonical(g),entries=[],id=g.ids[sq('d5')];
 g=await submit(g,spell('aegis',sq('d5')),entries);assert.equal(g.fx[id].aegisUntil,4);assert.ok(E.stunnedAt(g,sq('d5')));
 g=await submit(g,spell('feast',sq('d4'),sq('d5')),entries);assert.equal(g.offboard[id].storedPly,1);assert.equal(g.offboard[id].fx.aegisUntil,4);assert.equal(g.fx[id],undefined);
 for(const [a,b] of [['e8','f8'],['e1','f1'],['f8','e8'],['f1','e1'],['e8','f8']])g=await submit(g,move(sq(a),sq(b)),entries);
 assert.equal(g.ply,7);assert.equal(g.ids[sq('d5')],id);assert.equal(g.offboard[id],undefined);assert.equal(g.fx[id].aegisUntil,10);assert.ok(E.stunnedAt(g,sq('d5')));
 g=await submit(g,move(sq('e1'),sq('f1')),entries);assert.equal(E.normalMoves(g,sq('d5')).length,0);
 g=await submit(g,move(sq('f8'),sq('e8')),entries);g=await submit(g,move(sq('f1'),sq('e1')),entries);assert.equal(g.ply,10);assert.equal(E.stunnedAt(g,sq('d5')),false);assert.ok(E.normalMoves(g,sq('d5')).length>0);
 assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
});
for(const color of ['w','b'])test(`Balloon storage does not freeze Aegis clock or duplicate identity (${color})`,async()=>{
 const sq=s=>color==='w'?s:s[0]+(9-Number(s[1]));const b='4k3/8/8/3n4/3R4/8/8/4K3';
 let g=E.newGame(color==='w'?'follie':'hildryn',color==='w'?'hildryn':'follie',(color==='w'?b:mirror(b))+' '+color+' - - 0 1',{rapid:true});
 const initial=encodeCanonical(g),entries=[],id=g.ids[sq('d5')];g=await submit(g,spell('sketch','mode:effigy',sq('e5')),entries);
 g=await submit(g,spell('aegis',sq('d5')),entries);assert.equal(g.fx[id].aegisUntil,5);
 g=await submit(g,spell('pleinair',sq('d5')),entries);assert.equal(g.offboard[id].type,'balloon');assert.equal(g.offboard[id].fx.aegisUntil,5);assert.equal(g.fx[id],undefined);
 for(const [a,b] of [['e8','f8'],['e1','f1'],['f8','e8']])g=await submit(g,move(sq(a),sq(b)),entries);
 assert.equal(g.ply,6);assert.equal(g.ids[sq('d5')],id);assert.equal(g.offboard[id],undefined);assert.ok(!(g.fx[id].aegisUntil>g.ply));assert.equal(E.stunnedAt(g,sq('d5')),false);
 assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
});
for(const color of ['w','b'])test(`Ventre returns on alternative square when Atlas walls occupy released origin (${color})`,async()=>{
 const sq=s=>color==='w'?s:s[0]+(9-Number(s[1]));const b='4k3/8/8/3n4/3R4/8/8/4K3';let g=E.newGame(color==='w'?'grendel':'atlas',color==='w'?'atlas':'grendel',(color==='w'?b:mirror(b))+' '+color+' - - 0 1',{rapid:true});const initial=encodeCanonical(g),entries=[],id=g.ids[sq('d5')];
 for(const a of [spell('feast',sq('d4'),sq('d5')),move(sq('e8'),sq('f8')),move(sq('e1'),sq('f1')),spell('tectonics',sq('d5'),sq('e5')),move(sq('f1'),sq('e1')),move(sq('f8'),sq('e8'))])g=await submit(g,a,entries);
 assert.equal(g.ply,6);assert.equal(g.terrain[sq('d5')].kind,'wall');assert.equal(g.ids[sq('d5')],undefined);const dest=Object.keys(g.ids).find(s=>g.ids[s]===id);assert.ok(dest);assert.notEqual(dest,sq('e5'));assert.equal(Math.max(Math.abs(dest.charCodeAt(0)-'d'.charCodeAt(0)),Math.abs(Number(dest[1])-Number(sq('d5')[1]))),1);assert.equal(g.offboard[id],undefined);assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
});
test('Atlas cannot put a wall on a real Plein Air reserved square; rejection remains pure',async()=>{let g=E.newGame('follie','atlas','4k3/8/8/3n4/3R4/8/8/4K3 w - - 0 1',{rapid:true});const initial=encodeCanonical(g),entries=[],id=g.ids.d5;for(const a of [spell('sketch','mode:effigy','e5'),move('e8','f8'),spell('pleinair','d5')])g=await submit(g,a,entries);assert.equal(g.offboard[id].square,'d5');assert.equal(E.spellActions(g,'tectonics','d5').some(a=>a.to==='c5'),false);assert.equal(E.spellActions(g,'tectonics','c4').some(a=>a.to==='c5'),true);const before=encodeCanonical(g),r=await applyIntent(g,{seat:'b',expectedSeq:entries.length,actionId:'illegal-wall',intent:spell('tectonics','d5','c5')});assert.equal(r.ok,false);assert.equal(encodeCanonical(g),before);g=await submit(g,spell('tectonics','c4','c5'),entries);g=await submit(g,spell('balloonPop','global'),entries);assert.equal(g.ids.d5,id);assert.equal(Object.keys(g.offboard).length,0);assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));});
