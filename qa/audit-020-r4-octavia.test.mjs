import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {applyIntent,encodeCanonical,replayJournal,stateDigest,projectPublic} from '../public/echiquier/match-codec.mjs';
const other=c=>c==='w'?'b':'w';
const square=(c,s)=>c==='w'?s:s.replace(/[a-h][1-8]/g,x=>x[0]+(9-Number(x[1])));
const fen=(pieces,c,turn)=>Array.from({length:8},(_,i)=>{let r='',z=0;for(const f of 'abcdefgh'){const s=f+(8-i),p=pieces[square(c,s)] ;if(p){if(z)r+=z;z=0;r+=c==='w'?p:p===p.toUpperCase()?p.toLowerCase():p.toUpperCase();}else z++;}return r+(z||'');}).join('/')+' '+turn+' - - 0 1';
function fixture(c,op,pieces,octaviaFirst=false){const turn=octaviaFirst?c:other(c);return E.newGame(c==='w'?'octavia':op,c==='b'?'octavia':op,fen({a1:'K',h8:'k',...pieces},c,turn),{rapid:true,seed:9});}
const M=(from,to)=>({kind:'move',from,to});
const S=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const fx=(g,c,s)=>g.fx[g.ids[square(c,s)]]||{};
const legal=(g,c,a,b)=>E.normalMoves(g,square(c,a)).some(x=>x.to===square(c,b));
function disarm(g,c,s){return projectPublic(g).board.find(x=>x.square===square(c,s))?.statuses.find(x=>x.kind==='disarm');}
async function journal(c,g){const initial=encodeCanonical(g),entries=[];return {
 async submit(i){i={...i,from:square(c,i.from),to:square(c,i.to)};const result=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'octavia-'+entries.length,intent:i});assert.ok(result.ok,JSON.stringify(i)+': '+result.code);entries.push(result.entry);g=result.state;return g;},
 async reject(i){i={...i,from:square(c,i.from),to:square(c,i.to)};const before=await stateDigest(g),result=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'octavia-rejected-'+entries.length,intent:i});assert.deepEqual(result,{ok:false,code:'ILLEGAL_ACTION'});assert.equal(await stateDigest(g),before);},
 async verify(){const restored=await replayJournal(initial,entries);assert.equal(await stateDigest(restored),await stateDigest(g));return g;}
};}
const setups={
 protea:{pieces:{e4:'r',f4:'B',d3:'R'},initial:[S('anchor','e4'),S('mallet','d4'),M('e4','e6'),M('a1','b1')],bonus:S('anchorRecall','e6','e4'),land:'e4',target:'f4',whiteWait:M('b1','a1')},
 wisp:{pieces:{e6:'r',f4:'B',d3:'R'},initial:[S('willo','e6'),S('mallet','d4')],bonus:S('willoRecall','e6','e4'),land:'e4',target:'f4',whiteWait:M('a1','b1')},
 chroma:{pieces:{e6:'n',d3:'R',g6:'B',c4:'B'},initial:[S('thorns','e6'),S('mallet','f5')],bonus:S('thornstep','e6','e5'),land:'e5',target:'g6',whiteWait:M('a1','b1'),enemyWait:M('h8','g7')},
};
// Chroma's knight is attacked by the bishop c4, enabling Thorn Step.
for(const c of ['w','b'])for(const [op,z] of Object.entries(setups))test(`${op} actual bonus arrival consumes no turn, disarms exactly upcoming main action, ${c}`,async()=>{
 let g=fixture(c,op,z.pieces),j=await journal(c,g);for(const i of z.initial)g=await j.submit(i);
 const t=g.turns[other(c)],ply=g.ply,seq=g.log.length;g=await j.submit(z.bonus);
 assert.equal(g.turns[other(c)],t);assert.equal(g.ply,ply);assert.equal(g.log.length,seq+1);assert.equal(g.chess.turn(),other(c));
 assert.equal(fx(g,c,z.land).silence,t+1,'bonus lasts only through the current main action');assert.equal(disarm(g,c,z.land)?.turns,1);assert.equal(legal(g,c,z.land,z.target),false);await j.reject(M(z.land,z.target));
 g=await j.submit(z.enemyWait??M('h8','g8'));g=await j.submit(z.whiteWait);assert.equal(g.turns[other(c)],t+1);assert.equal(disarm(g,c,z.land),undefined);assert.equal(legal(g,c,z.land,z.target),true,'next main action free; no second turn of silence');g=await j.submit(M(z.land,z.target));await j.verify();
});
for(const c of ['w','b'])test(`normal paid arrival retains exactly the next enemy main action, ${c}`,async()=>{
 let g=fixture(c,'volt',{e6:'r',f4:'B',d3:'R'},true),j=await journal(c,g);g=await j.submit(S('mallet','d4'));g=await j.submit(M('e6','e4'));assert.equal(fx(g,c,'e4').silence,g.turns[other(c)]+1);
 g=await j.submit(M('a1','b1'));assert.equal(disarm(g,c,'e4')?.turns,1);assert.equal(legal(g,c,'e4','f4'),false);g=await j.submit(M('h8','g8'));g=await j.submit(M('b1','a1'));assert.equal(disarm(g,c,'e4'),undefined);assert.equal(legal(g,c,'e4','f4'),true);await j.verify();
});
for(const c of ['w','b'])test(`forced Resonator pull retains exactly the immediately upcoming enemy main action, ${c}`,async()=>{
 let g=fixture(c,'volt',{d3:'R',b5:'B',a6:'r'},true),j=await journal(c,g);g=await j.submit(S('mallet','a2'));g=await j.submit(M('h8','g8'));g=await j.submit(S('resonator','a2','a4'));assert.equal(fx(g,c,'a5').silence,g.turns[other(c)]+1);assert.equal(legal(g,c,'a5','b5'),false);g=await j.submit(M('g8','h8'));g=await j.submit(M('d3','d2'));assert.equal(legal(g,c,'a5','b5'),true);await j.verify();
});
for(const c of ['w','b'])for(const amp of [false,true])test(`diagonal bonus arrival ${amp?'with':'without'} Amp, ${c}`,async()=>{
 let g=fixture(c,'wisp',{e7:'r',f5:'B',d3:'R'},true),j=await journal(c,g);g=await j.submit(S('mallet','d4'));g=await j.submit(S('willo','e7'));g=await j.submit(amp?S('amp','d4'):M('a1','b1'));const t=g.turns[other(c)];g=await j.submit(S('willoRecall','e7','e5'));
 assert.equal(fx(g,c,'e5').silence,amp?t+1:undefined);assert.equal(legal(g,c,'e5','f5'),!amp);g=await j.submit(M('h8','g8'));g=await j.submit(amp?M('a1','b1'):M('b1','a1'));assert.equal(legal(g,c,'e5','f5'),true);await j.verify();
});
for(const c of ['w','b'])test(`Mallet cannot shorten an already longer independent silence, ${c}`,()=>{
 const g=fixture(c,'wisp',{e6:'r',f4:'B',d3:'R'}),sp=(id,a,b=a)=>assert.ok(E.playSpell(g,id,square(c,a),square(c,b)));sp('willo','e6');sp('mallet','d4');const t=g.turns[other(c)];g.fx[g.ids[square(c,'e6')]]={...fx(g,c,'e6'),silence:t+4};sp('willoRecall','e6','e4');assert.equal(fx(g,c,'e4').silence,t+4);assert.equal(legal(g,c,'e4','f4'),false);
});
for(const c of ['w','b'])test(`Ember Immolation continues to ignore Maillet silence after actual paid arrival, ${c}`,async()=>{
 let g=fixture(c,'ember',{e6:'r',f4:'B',d3:'R'}),j=await journal(c,g);g=await j.submit(S('immolate','e6'));g=await j.submit(S('mallet','d4'));g=await j.submit(M('e6','e4'));g=await j.submit(M('a1','b1'));assert.equal(disarm(g,c,'e4'),undefined);assert.equal(legal(g,c,'e4','f4'),true);g=await j.submit(M('e4','f4'));await j.verify();
});
for(const c of ['w','b'])test(`Inaros Tour immunity preserved after actual forced Resonator pull, ${c}`,async()=>{
 let g=fixture(c,'inaros',{d3:'R',b5:'B',a6:'r'},true),j=await journal(c,g);g=await j.submit(S('mallet','a2'));g=await j.submit(M('h8','g8'));g=await j.submit(S('resonator','a2','a4'));assert.equal(disarm(g,c,'a5'),undefined);assert.equal(legal(g,c,'a5','b5'),true);g=await j.submit(M('a5','b5'));await j.verify();
});
