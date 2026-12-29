import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {encodeCanonical,applyIntent,replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';
const mirror=s=>s[0]+(9-Number(s[1]));
function lab(c,{raw={a1:'K',h8:'k'},turn='own',rapid=true,kit=3,halfmove=0,op='volt'}={}){
 const S=c==='w'?s=>s:mirror,enemy=c==='w'?'b':'w';
 const pieces=Object.fromEntries(Object.entries(raw).map(([s,p])=>[S(s),c==='w'?p:p===p.toUpperCase()?p.toLowerCase():p.toUpperCase()]));
 const fen=Array.from({length:8},(_,i)=>{let r='',n=0;for(const f of 'abcdefgh'){const p=pieces[f+(8-i)];if(p){if(n)r+=n;n=0;r+=p;}else n++;}return r+(n||'');}).join('/')+' '+(turn==='own'?c:enemy)+' - - '+halfmove+' 1';
 const g=E.newGame(c==='w'?'ember':op,c==='b'?'ember':op,fen,{rapid,seed:9,kitLevels:{[c]:kit}});
 for(const slot of Object.values(g.slots[enemy]))slot.remaining=0;
 return {g,c,enemy,S,corpse:(type='q')=>g.grave[c].push({id:c+':fixture-'+type,color:c,type}),fire:(s,owner=c,until=g.ply+4)=>g.terrain[S(s)]={kind:'fire',owner,until},noFireballs:()=>{g.slots[c].fireball.remaining=0;g.bonus[c]=0;},spell:(id,a,b=a)=>assert.ok(E.playSpell(g,id,a.startsWith('grave:')?a:S(a),S(b)),`${c} ${id} ${a} ${b}`),move:(a,b)=>assert.ok(E.playMove(g,S(a),S(b)),`${c} ${a}-${b}`)};
}
const kingsDraw=g=>assert.deepEqual(E.outcome(g),{type:'draw',reason:'Rois seuls'});
const alive=g=>{const before=E.snapshot(g);assert.equal(E.outcome(g),null);assert.deepEqual(E.snapshot(g),before,'outcome read-only');};
for(const c of ['w','b']){
 test(`${c} actual final capture, 4 → 5 Flames → resurrection`,()=>{
  const x=lab(c,{raw:{g6:'K',g8:'k',h8:'Q'},turn:'enemy'}),{g,S,enemy}=x;g.flames[c]=4;g.turns[c]=8;g.turns[enemy]=8;x.fire('g6');
  x.move('g8','h8');assert.equal(g.grave[c].length,1);assert.equal(g.grave[c][0].type,'q');assert.equal(g.flames[c],4);alive(g);
  x.spell('fireball','a4');assert.equal(g.flames[c],5);alive(g);x.move('h8','g8');
  x.spell('inferno','grave:'+g.grave[c][0].id,'b2');assert.equal(g.chess.get(S('b2')).type,'q');assert.equal(g.grave[c].length,0);assert.equal(g.slots[c].inferno.remaining,0);assert.equal(g.flames[c],0);
 });
 test(`${c} ongoing fire alone can earn enough: no Fireball charges or bonus`,()=>{
  const x=lab(c),{g}=x;x.noFireballs();x.corpse('p');x.fire('b1');alive(g);x.move('a1','b1');assert.equal(g.flames[c],1);alive(g);
  x.move('h8','g8');x.spell('inferno','grave:'+c+':fixture-p','d2');assert.equal(g.chess.get(x.S('d2')).type,'p');assert.equal(g.flames[c],1,'spent one and earned one again for King remaining on active fire');
 });
 test(`${c} a paid Fireball charge keeps future resurrection possible`,()=>{
  const x=lab(c),{g}=x;x.corpse('p');alive(g);x.spell('fireball','b1');x.move('h8','g8');x.move('a1','b1');assert.equal(g.flames[c],1);x.move('g8','h8');x.spell('inferno','grave:'+c+':fixture-p','d2');assert.equal(g.chess.get(x.S('d2')).type,'p');
 });
 test(`${c} banked Fireball bonus suffices even without charge`,()=>{
  const x=lab(c),{g}=x;x.noFireballs();x.corpse('p');g.bonus[c]=1;alive(g);x.spell('fireball','b1');assert.equal(g.chess.turn(),c);assert.equal(g.bonus[c],0);alive(g);x.move('a1','b1');assert.equal(g.flames[c],1);x.move('h8','g8');x.spell('inferno','grave:'+c+':fixture-p','d2');assert.equal(g.chess.get(x.S('d2')).type,'p');
 });
 test(`${c} temporal unlock, cooldown, temporary silence and spent bonus this turn do not erase future source`,()=>{
  const x=lab(c,{rapid:false}),{g}=x;x.corpse();assert.equal(E.spellActions(g,'fireball').length,0);assert.equal(E.spellActions(g,'inferno').length,0);alive(g);
  g.slots[c].fireball.readyAt=8;g.team[c].abilitiesDisabled=g.turns[c]+2;alive(g);
  x.noFireballs();g.bonus[c]=1;g.bonusAt[c]=g.turns[c];assert.equal(E.spellActions(g,'fireball').length,0);alive(g);
 });
 test(`${c} affordable Inferno retains old behavior even without any fire source`,()=>{
  const x=lab(c,{turn:'enemy'});x.noFireballs();x.corpse();x.g.flames[c]=5;alive(x.g);
 });
 test(`${c} insufficient resource and no source, including hostile or expired fire`,()=>{
  for(const fire of [null,'hostile','expired']){
   const x=lab(c),{g,enemy}=x;x.noFireballs();x.corpse();g.flames[c]=4;if(fire==='hostile')x.fire('d4',enemy);if(fire==='expired')x.fire('d4',c,g.ply);kingsDraw(g);
  }
 });
 test(`${c} no eligible corpse, consumed Inferno, or locked kit ends kings-only despite fire sources`,()=>{
  let x=lab(c);x.fire('b1');kingsDraw(x.g);
  x=lab(c);x.corpse('k');x.fire('b1');kingsDraw(x.g);
  x=lab(c);x.corpse();x.g.slots[c].inferno.remaining=0;x.g.flames[c]=5;x.fire('b1');kingsDraw(x.g);
  x=lab(c,{kit:2});x.corpse();x.g.flames[c]=5;x.fire('b1');kingsDraw(x.g);
 });
 test(`${c} normal repetition and fifty-move limits remain authoritative`,()=>{
  let x=lab(c,{halfmove:100});x.corpse('q');assert.match(E.outcome(x.g).reason,/50 coups/);
  x=lab(c);x.corpse('q');x.g.seen.set(E.privateRepetitionKey(x.g),3);assert.match(E.outcome(x.g).reason,/Triple/);
 });
}
test('non-Ember kings-only and independent existing material-return branches stay unchanged',()=>{
 const empty=E.newGame('volt','mag','7k/8/8/8/8/8/8/K7 w - - 0 1',{seed:9});kingsDraw(empty);
 const shadows=E.newGame('nekros','volt','7k/8/8/8/8/8/8/K7 w - - 0 1',{seed:9});shadows.grave.w=[{type:'n',color:'w',id:'w:lost'}];alive(shadows);shadows.slots.w.shadows.remaining=0;kingsDraw(shadows);
 const ghost=E.newGame('sevagoth','volt','7k/8/8/8/8/8/8/K7 w - - 0 1',{seed:9});alive(ghost);ghost.slots.w.summonshadow.remaining=0;kingsDraw(ghost);
});

// Independent referee witness: only the initial resource/terrain is synthetic;
// the last capture, funding, following move and resurrection are real intents.
for(const c of ['w','b'])test(`Ember kings-only funding and return canonically replayed / ${c}`,async()=>{
 const x=lab(c,{raw:{g6:'K',g8:'k',h8:'Q'},turn:'enemy'}),{S}=x;
 let g=x.g;g.flames[c]=4;x.fire('g6');g.seen=new Map([[E.privateRepetitionKey(g),1]]);
 const initial=encodeCanonical(g),entries=[];
 async function step(intent){
  const r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'ember-r4-'+c+'-'+entries.length,intent});
  assert.ok(r.ok,r.code);g=r.state;entries.push(r.entry);
 }
 await step({kind:'move',from:S('g8'),to:S('h8')});assert.equal(E.outcome(g),null);assert.equal(g.flames[c],4);const lost=g.grave[c][0];assert.equal(lost.type,'q');
 await step({kind:'spell',spellId:'fireball',from:S('a4'),to:S('a4')});assert.equal(g.flames[c],5);assert.equal(E.outcome(g),null);
 await step({kind:'move',from:S('h8'),to:S('g8')});
 await step({kind:'spell',spellId:'inferno',from:'grave:'+lost.id,to:S('b2')});assert.equal(g.ids[S('b2')],lost.id);assert.equal(g.flames[c],0);
 assert.equal(encodeCanonical(await replayJournal(initial,entries)),encodeCanonical(g));
 assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
});
