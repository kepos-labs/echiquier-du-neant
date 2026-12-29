import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {applyIntent,encodeCanonical,decodeCanonical,replayJournal} from '../public/echiquier/match-codec.mjs';
const mirror=b=>b.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
const sq=(c,s)=>c==='w'?s:s[0]+(9-Number(s[1]));
const move=(from,to)=>({kind:'move',from,to});
const spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
function lab(c,enemy,board,turn=c,clock='unlock',remaining=2){
 const g=E.newGame(c==='w'?'nekros':enemy,c==='w'?enemy:'nekros',`${c==='w'?board:mirror(board)} ${turn} - - 0 1`,{rapid:true,seed:47});
 g.slots[c].shadows={remaining,unlockAt:clock==='unlock'?13:0,readyAt:clock==='unlock'?13:6};
 return g;
}
function runner(g){
 g.seen=new Map([[E.privateRepetitionKey(g),1]]);const initial=encodeCanonical(g),entries=[];return {get g(){return g;},async act(intent){const r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'profane-'+entries.length,intent});assert.ok(r.ok,JSON.stringify(intent)+' '+r.code);entries.push(r.entry);g=r.state;},async verify(){const final=encodeCanonical(g);assert.equal(encodeCanonical(decodeCanonical(final)),final);assert.equal(encodeCanonical(await replayJournal(initial,entries)),final);}};
}
function checkClock(g,c,clock,discount,remaining=2){
 const normal=clock==='unlock'?13:6;assert.deepEqual(g.slots[c].shadows,{remaining,unlockAt:clock==='unlock'?normal-discount:0,readyAt:normal-discount});
}
for(const c of ['w','b'])for(const clock of ['unlock','cooldown'])test(`${c} Profanation/${clock}: Nokko restoration is not loss, later actual loss counts exactly once`,async()=>{
 const enemy=c==='w'?'b':'w',s=x=>sq(c,x),g=lab(c,'nokko','7k/8/3n4/8/3R4/8/8/K7',enemy,clock),id=g.ids[s('d6')],r=runner(g);
 // The mushroom is truly cast before the attack; no hand-injected save flags.
 await r.act(spell('dawncap',s('c6')));assert.equal(r.g.fx[r.g.ids[s('c6')]].token,'mushroom_dawn');
 await r.act(move(s('d4'),s('d6')));assert.equal(r.g.ids[s('c6')],id);assert.equal(r.g.team[enemy].decompositionUsed,true);assert.equal(r.g.grave[enemy].length,0);checkClock(r.g,c,clock,0);
 await r.act(move(s('h8'),s('g8')));await r.act(move(s('d6'),s('c6')));assert.equal(r.g.grave[enemy][0].id,id);checkClock(r.g,c,clock,1);await r.verify();
});
for(const c of ['w','b'])for(const clock of ['unlock','cooldown'])test(`${c} Profanation/${clock}: Wukong Immortel preserves identity, later actual loss counts exactly once`,async()=>{
 const enemy=c==='w'?'b':'w',s=x=>sq(c,x),g=lab(c,'wukong',c==='w'?'5k2/8/3q2B1/8/3R4/8/8/K7':'5k2/8/3q4/6B1/3R4/8/8/K7',c,clock),id=g.ids[s('d6')];
 // The support Queen is typed as the Jumeau, as in standard Wukong formation.
 g.fx[id]={twin:true};const r=runner(g),returned=c==='w'?'e8':'e2',bishop=c==='w'?'g6':'g4';
 await r.act(move(s('d4'),s('d6')));assert.equal(r.g.ids[returned],id);assert.equal(r.g.team[enemy].immortalUsed,true);assert.equal(r.g.grave[enemy].length,0);checkClock(r.g,c,clock,0);
 await r.act(move(s('f8'),s('g8')));await r.act(move(bishop,returned));assert.equal(r.g.grave[enemy][0].id,id);checkClock(r.g,c,clock,1);await r.verify();
});
const kinds=[
 {name:'pawn',frame:'volt',piece:'p',count:0,grave:true},
 {name:'knight',frame:'volt',piece:'n',count:1,grave:true},
 {name:'bishop',frame:'volt',piece:'b',count:1,grave:true},
 {name:'rook',frame:'volt',piece:'r',count:1,grave:true},
 {name:'queen',frame:'volt',piece:'q',count:1,grave:true},
 {name:'sentient',frame:'caliban',piece:'b',fx:{special:'sentient'},count:1,grave:true},
 {name:'clone',frame:'mirage',piece:'n',fx:{token:'clone'},count:0,grave:false},
 {name:'golem',frame:'atlas',piece:'n',fx:{golem:true},count:0,grave:false},
 {name:'shadow',frame:'nekros',piece:'n',fx:{shadow:8},count:0,grave:false},
 {name:'sevashadow',frame:'sevagoth',piece:'n',fx:{sevaShadow:true},count:0,grave:false},
 {name:'venari',frame:'khora',piece:'n',fx:{venari:true},count:0,grave:false},
 {name:'shield',frame:'rhino',piece:'n',fx:{shield:true,shieldUntil:6},count:0,grave:false},
];
for(const c of ['w','b'])for(const clock of ['unlock','cooldown'])for(const k of kinds)test(`${c}/${clock}: ${k.name} capture eligibility and no charge refund`,async()=>{
 const enemy=c==='w'?'b':'w',s=x=>sq(c,x),g=lab(c,k.frame,`7k/8/3${k.piece}4/8/3R4/8/8/K7`,c,clock),id=g.ids[s('d6')];if(k.fx)g.fx[id]={...k.fx};const r=runner(g);await r.act(move(s('d4'),s('d6')));assert.equal(r.g.grave[enemy].some(x=>x.id===id),k.grave);checkClock(r.g,c,clock,k.count);await r.verify();
});
for(const c of ['w','b'])for(const clock of ['unlock','cooldown'])test(`${c}/${clock}: exhausted Shadows gain neither charge nor clock adjustment`,async()=>{
 const g=lab(c,'volt','7k/8/3n4/8/3R4/8/8/K7',c,clock,0),r=runner(g);await r.act(move(sq(c,'d4'),sq(c,'d6')));checkClock(r.g,c,clock,0,0);await r.verify();
});
for(const c of ['w','b'])test(`${c}: capture cannot advance Shadows before the next own turn`,async()=>{
 const g=lab(c,'volt','7k/8/3n4/8/3R4/8/8/K7');g.slots[c].shadows={remaining:1,readyAt:1,unlockAt:1};const r=runner(g);await r.act(move(sq(c,'d4'),sq(c,'d6')));assert.deepEqual(r.g.slots[c].shadows,{remaining:1,readyAt:1,unlockAt:1});await r.verify();
});
test('current Nekros text communicates effective capture, restored units and non-material exclusions',()=>{
 const text=E.FRAMES.nekros.desc;assert.match(text,/effective|perd réellement/);assert.match(text,/restaurée|sauvée/);assert.match(text,/Venari/);assert.match(text,/Ombre/);
});
