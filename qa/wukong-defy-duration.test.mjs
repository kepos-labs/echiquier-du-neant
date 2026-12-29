import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {pieceStatuses,actionPreview} from '../public/echiquier/presentation.mjs';
import {attacked,boardMap,captureAllowed} from '../public/echiquier/terrain.mjs';
import {encodeCanonical,decodeCanonical} from '../public/echiquier/match-codec.mjs';
const lab=(c='w')=>{const g=c==='w'?E.newGame('wukong','volt','k7/8/8/3r4/3Q4/8/P7/4K3 w - - 0 1',{rapid:true}):E.newGame('volt','wukong','4k3/p7/8/3q4/3R4/8/8/K7 b - - 0 1',{rapid:true});g.fx[g.ids[c==='w'?'d4':'d5']]={twin:true};return g;};
const mv=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+'→'+b);
const can=(g,a,b)=>E.normalMoves(g,a).some(x=>x.to===b);
for(const c of ['w','b'])test('Defy precise two-round protection then one turn capture restriction '+c,()=>{
 const g=lab(c),s=c==='w'?'d4':'d5',target=c==='w'?'d5':'d4',king=c==='w'?'a8':'a1',king2=c==='w'?'b8':'b1',shift=c==='w'?'e4':'e5',pawn=c==='w'?'a2':'a7',pawn2=c==='w'?'a3':'a6';
 const a=E.spellActions(g,'defy',s).find(x=>x.to===s);assert.ok(a);assert.ok(actionPreview(g,{action:a,spellId:'defy',to:s}));
 assert.ok(E.playSpell(g,'defy',s,s));assert.equal(g.fx[g.ids[s]].defy,4);assert.equal(can(g,target,s),false);assert.equal(pieceStatuses(g,s).some(x=>x.kind==='disarm'),false);
 mv(g,king,king2);assert.equal(can(g,s,target),true);assert.equal(pieceStatuses(g,s).some(x=>x.kind==='disarm'),false);
 mv(g,pawn,pawn2);assert.equal(can(g,target,s),false);mv(g,king2,king);
 assert.equal(g.fx[g.ids[s]].defy>g.ply,false);assert.equal(can(g,s,target),false);assert.ok(can(g,s,shift));
 assert.ok(attacked(g,boardMap(g.chess),target,c));assert.equal(captureAllowed(g,boardMap(g.chess),s,target,true),false);
 assert.ok(pieceStatuses(g,s).some(x=>x.kind==='disarm'));mv(g,pawn2,c==='w'?'a4':'a5');mv(g,king,king2);assert.ok(can(g,s,target));assert.equal(pieceStatuses(g,s).some(x=>x.kind==='disarm'),false);
});
test('deferred restriction is canonical, repeat key sensitive and pending UI explicit',()=>{
 const g=E.newGame('wukong','volt',undefined,{rapid:true,seed:4});const s=Object.keys(g.ids).find(x=>g.fx[g.ids[x]]?.twin);assert.ok(s);assert.ok(E.playSpell(g,'defy',s,s));
 const id=g.ids[s],before=encodeCanonical(g),decoded=decodeCanonical(before);assert.equal(encodeCanonical(decoded),before);
 assert.ok(pieceStatuses(g,s).some(x=>x.label.includes('capture interdite à venir')));
 const k=E.privateRepetitionKey(g);delete g.fx[id].defySilenceAt;assert.notEqual(k,E.privateRepetitionKey(g));
});

test('mono-cible, unrelated silence and Sonar bypass preserved',()=>{
 const g=lab('w');g.fx[g.ids.a2]={twin:true};const r=g.fx[g.ids.d4];r.silence=2;assert.ok(E.playSpell(g,'defy','d4','d4'));assert.equal(g.fx[g.ids.a2].defy,undefined);assert.equal(g.fx[g.ids.d4].silence,2);mv(g,'a8','b8');assert.equal(can(g,'d4','d5'),false);
 const z=E.newGame('wukong','banshee','k7/8/8/3r4/3Q4/8/P7/4K3 w - - 0 1',{rapid:true});z.fx[z.ids.d4]={twin:true,sonar:9,sonarOwner:'b'};assert.ok(E.playSpell(z,'defy','d4','d4'));assert.equal(can(z,'d5','d4'),true);
});
test('Follie storage preserves old clock and never reactivates an expired restriction',()=>{
 const g=E.newGame('wukong','follie','k7/8/8/3r4/3Q4/8/PP6/4K3 w - - 0 1',{rapid:true});const id=g.ids.d4;g.fx[id]={twin:true,ink:20,inkOwner:'b'};
 assert.ok(E.playSpell(g,'defy','d4','d4'));assert.ok(E.playSpell(g,'pleinair','d4','d4'));assert.ok(g.offboard[id]);assert.equal(g.offboard[id].fx.defySilenceAt,4);const encoded=encodeCanonical(g);assert.equal(encodeCanonical(decodeCanonical(encoded)),encoded);
 mv(g,'a2','a3');mv(g,'a8','b8');mv(g,'b2','b3');
 const s=Object.keys(g.ids).find(k=>g.ids[k]===id);assert.ok(s);assert.equal(pieceStatuses(g,s).some(x=>x.kind==='disarm'),false);
});

test('Follie early bonus return preserves original deadline on the next owner turn',()=>{
 const g=E.newGame('wukong','follie','k7/8/8/3r4/3Q4/8/PP6/4K3 w - - 0 1',{rapid:true});const id=g.ids.d4;g.fx[id]={twin:true,ink:20,inkOwner:'b'};
 assert.ok(E.playSpell(g,'defy','d4','d4'));assert.ok(E.playSpell(g,'pleinair','d4','d4'));mv(g,'a2','a3');assert.equal(g.ply,3);
 assert.ok(E.playSpell(g,'balloonPop','global','global'));assert.equal(g.ply,3);assert.equal(g.ids.d4,id);
 assert.equal(g.fx[id].defy,4);assert.equal(g.fx[id].defySilenceAt,4);assert.equal(can(g,'d5','d4'),false);
 mv(g,'a8','b8');assert.equal(g.ply,4);assert.equal(can(g,'d4','d5'),false);assert.ok(pieceStatuses(g,'d4').some(x=>x.kind==='disarm'));
});
