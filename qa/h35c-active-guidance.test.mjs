import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../public/echiquier/engine.mjs';
import {privateIntents,projectPublic} from '../public/echiquier/match-codec.mjs';
import {rollFor} from '../public/echiquier/wave8-actions.mjs';
const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const privateClient=file('server/ui/private-client.mjs'),solo=file('public/echiquier/game.mjs'),hud=file('public/echiquier/hud.mjs');
// Execute the actual pure label + help functions without browser state; do not
// duplicate their logic in the test. The public /roster contains principal spells only.
const namesLine=privateClient.match(/const actionName=id=>\{[^\r\n]+?\};/)[0];
const actionName=Function('meta',namesLine+';return actionName')({});
const hintBlock=privateClient.match(/function guidedBonusHint\(id,from\)\{[\s\S]*?\n\}/)[0];
const help=Function(hintBlock+';return guidedBonusHint')();
const ga=(w,fen,b='volt',opts={})=>E.newGame(w,b,fen+' w - - 0 1',{rapid:true,seed:9,...opts});
const sp=(g,id,a,b=a)=>assert.ok(E.playSpell(g,id,a,b),id+' '+a+b),mv=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+b);
const legal=(g,id)=>privateIntents(g).filter(i=>i.spellId===id);
const name=(g,id)=>E.availableSpells(g).find(s=>s.id===id)?.name;
function route(g,id,from,to){const options=legal(g,id);assert.ok(options.some(i=>i.from===from&&i.to===to));assert.equal(actionName(id),name(g,id));assert.ok(help(id,null));assert.ok(help(id,from));assert.match(solo,new RegExp("spell==='"+id+"'"));}
let g=ga('chroma','3r3k/8/8/8/3N4/8/8/K7');sp(g,'thorns','d4');mv(g,'h8','g8');route(g,'thornstep','d4','e4');assert.ok(legal(g,'thornstep').length===8);
g=ga('chroma','7k/8/8/8/3N4/8/8/K7');sp(g,'thorns','d4');mv(g,'h8','g8');assert.equal(legal(g,'thornstep').length,0,'bonus must not fabricate legal target when unattacked');
g=ga('protea','7k/8/8/8/3N4/8/8/K7');sp(g,'anchor','d4');mv(g,'h8','g8');assert.equal(legal(g,'anchorRecall').length,0,'occupied original anchor is not legal');mv(g,'d4','c6');mv(g,'g8','h8');route(g,'anchorRecall','c6','d4');
g=ga('wisp','7k/8/8/8/3N4/8/8/K7');sp(g,'willo','d4');mv(g,'h8','g8');route(g,'willoRecall','d4','d6');
g=ga('wisp','7k/8/3P4/8/3N4/8/8/K7');sp(g,'willo','d4');mv(g,'h8','g8');assert.equal(legal(g,'willoRecall').length,0,'marker occupied => no legal return');
g=ga('nova','7k/8/8/8/3N4/8/8/K7');sp(g,'antimatter','d4','e4');mv(g,'h8','g8');route(g,'orbmove','e4','d5');assert.equal(legal(g,'orbmove').some(i=>i.from==='d4'),false,'source is actual orb not placer');assert.match(help('orbmove',null),/case de l’orbe/);
g=ga('nekros','7k/8/8/8/8/8/8/K6R');g.grave.w.push({type:'b',color:'w',id:'w:c1'});assert.ok(legal(g,'shadows').some(i=>i.from==='grave:w:c1'&&i.to==='a2'));assert.match(help('shadows',null),/bouton.*Rappeler.*imposée/);assert.match(help('shadows','grave:w:c1'),/case de retour/);assert.ok(solo.includes('bouton de la pièce imposée'));
console.log('PASS actual bonus names and legal/blocked paths, source then destination, Nekros imposed recall');
const pawnLabel='Finir un coup classique de pion dans la moitié adverse';for(const src of [solo,hud,privateClient]){assert.ok(src.includes(pawnLabel));assert.ok(src.includes('D4/E4/D5/E5'));assert.ok(!src.includes('Pion en 5e rangée'));}
// Genuine solo seed as well as deterministic private test tape, both camp orientations.
for(const c of ['w','b'])for(const privateTape of [false,true]){const roll={dice:[2,3,4],challenge:'pawn',rewardSeed:1};const fen=c==='w'?'7k/8/8/3P4/8/8/8/K7 w - - 0 1':'7k/8/8/8/3p4/8/8/K7 b - - 0 1';let k;
 if(privateTape)k=E.newGame(c==='w'?'koumei':'volt',c==='b'?'koumei':'volt',fen,{rapid:true,seed:9,privateRollsV2:{w:c==='w'?Array.from({length:6},()=>({...roll})):[],b:c==='b'?Array.from({length:6},()=>({...roll})):[]}});
 else{for(let seed=0;seed<64;seed++){const trial=E.newGame(c==='w'?'koumei':'volt',c==='b'?'koumei':'volt',fen,{rapid:true,seed});const r=rollFor(trial);if(r.challenge==='pawn'&&!r.blessed){k=trial;break;}}assert.ok(k);}
 const pawn=c==='w'?'d5':'d4';sp(k,'omikuji',pawn);assert.equal(k.team[c].challenge.id,'pawn');assert.equal(projectPublic(k).players[c].challenge.id,'pawn');mv(k,c==='w'?'h8':'a1',c==='w'?'g8':'b1');mv(k,pawn,c==='w'?'d6':'d3');assert.equal(k.team[c].challenge,undefined);assert.equal(k.team[c].decrees.length,1);}
console.log('PASS Koumei both sides actual pawn challenge beyond fifth rank, solo seed and private committed synthetic tape');
g=ga('styanax','7k/8/8/8/3N4/3R4/8/K7');assert.equal(legal(g,'laststand').length,0);g=ga('styanax','7k/8/3p4/8/3N4/3R4/8/K7');assert.ok(legal(g,'laststand').some(i=>i.to==='d4'));
g=ga('qorvex','7k/8/8/8/3N4/8/8/K7');assert.equal(legal(g,'containment').length,0);assert.equal(legal(g,'crucible').length,4);g=ga('qorvex','7k/8/4p3/8/3N4/8/8/K7');assert.ok(legal(g,'containment').some(i=>i.from==='d4'&&i.to==='d5'));
g=ga('dagath','7k/8/8/8/3N4/8/8/K7');assert.equal(legal(g,'rakhali').length,0);g=ga('dagath','7k/8/3p4/8/3N4/8/8/K7');assert.ok(legal(g,'rakhali').length>0);
g=E.newGame('hydroid','octavia',undefined,{rapid:true,seed:9});sp(g,'tempest','d4','e4');sp(g,'mallet','d6');mv(g,'a2','a3');sp(g,'resonator','d6','d4');assert.equal(g.terrain.d4.kind,'flood');assert.equal(g.fx[g.ids.d4].token,'mallet');assert.equal(g.fx[g.ids.d4].floodSlow,undefined);
for(const [fen,remaining] of [['7k/8/8/3p4/3N4/8/8/K7',3],['7k/8/8/3p4/3Np3/8/8/K7',2]]){g=ga('baruuk',fen);sp(g,'lull','d4');assert.equal(g.team.w.restraint,remaining);}
assert.match(E.FRAMES.baruuk.desc,/Berceuse.*1 par cible.*2/);assert.match(E.FRAMES.hydroid.spells.find(x=>x.id==='tempest').desc,/hors jetons/);assert.match(E.FRAMES.styanax.spells.find(x=>x.id==='laststand').desc,/ou repousser au moins un ennemi/);assert.match(E.FRAMES.qorvex.spells.find(x=>x.id==='containment').desc,/au moins un ennemi/);assert.match(E.FRAMES.qorvex.spells.find(x=>x.id==='crucible').desc,/ligne vide/);assert.match(E.FRAMES.dagath.spells.find(x=>x.id==='rakhali').desc,/au moins une des cibles/);
console.log('PASS Styanax/Qorvex/Dagath positive and negative prerequisites, Qorvex empty beam, Hydroid Maillet exception, Baruuk restraint 1/2');
