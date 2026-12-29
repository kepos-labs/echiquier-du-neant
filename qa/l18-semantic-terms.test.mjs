import assert from 'node:assert/strict';
import {FRAMES,newGame,playSpell,playMove,normalMoves,spellActions,info} from '../public/echiquier/engine.mjs';
import {groups} from './fixtures/l18-semantic-terms.mjs';
// Regression probes for distinctions WITHIN the same vocabulary, before reading descriptions.
const pos='4k3/8/8/2r5/8/2R5/P7/K7 w - - 0 1';
const opts={rapid:true,seed:9};
{
 const g=newGame('kullervo','volt','4k3/8/8/2r5/8/2N5/P7/K7 w - - 0 1',opts);
 assert.equal(playSpell(g,'recompense','a2','c3'),true);assert.equal(g.chess.get('a2'),undefined);assert.equal(g.fx[g.ids.c3].shield,true);assert.equal(g.fx[g.ids.c3].shieldUntil,6);
 assert.equal(playMove(g,'c5','c3'),true,'absorbable capture is legal and spends the turn');assert.equal(g.chess.get('c5').color,'b');assert.equal(g.chess.get('c3').color,'w');assert.equal(g.chess.turn(),'w');assert.equal(g.fx[g.ids.c3].shield,undefined);
}
{
 const g=newGame('harrow','volt',pos,opts);assert.equal(playSpell(g,'pact','c3','c3'),true);assert.ok(g.fx[g.ids.c3].defy>g.ply);assert.equal(playMove(g,'c5','c3'),false,'absolute protection rejects capture, not spends turn');assert.equal(g.chess.turn(),'b');assert.equal(playMove(g,'e8','f8'),true);assert.equal(playMove(g,'c3','c5'),false,'protected piece cannot capture on its next turn');
}
{
 const g=newGame('loki','volt',pos,opts);assert.equal(playSpell(g,'disarm','global','global'),true);const moves=normalMoves(g,'c5');assert.ok(moves.some(a=>a.to==='c3'),'range reduction still permits in-range capture');assert.ok(!moves.some(a=>a.to==='c8'),'long-range move blocked');
}
{
 const g=newGame('nokko','volt',pos,opts);assert.equal(playSpell(g,'sporesource','c3','c5'),true);const fx=g.fx[g.ids.c5];assert.ok(fx.silence>g.turns.b);assert.ok(!(g.team.b.abilitiesDisabled>g.turns.b));assert.equal(playMove(g,'c5','c3'),false,'piece capture restriction not team spell block');assert.ok(normalMoves(g,'c5').some(a=>a.to==='c4'));
}
{
 const g=newGame('protea','volt',pos,opts);g.team.w.cadenceReady=true;const d=FRAMES.protea.spells.find(x=>x.id==='fan'),s=info(g,d);assert.equal(s.free,true);assert.equal(s.bonus,false);assert.equal(playSpell(g,'fan','a8','b8'),true);assert.equal(g.slots.w.fan.remaining,s.remaining);assert.equal(g.chess.turn(),'b','charge gratuite does not grant another turn');assert.equal(g.ply,1);
}
console.log('PASS behavior contrasts: absorption vs absolute, range vs capture prohibition, personal vs team block, free charge vs action');
const numbers={deux:'2',trois:'3',quatre:'4',cinq:'5',six:'6',huit:'8'};
const normalized=text=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[’‘]/g,"'").replace(/\b(deux|trois|quatre|cinq|six|huit)\b/g,n=>numbers[n]).replace(/\s+/g,' ');
let passes=0,reviews=0;
for(const group of groups){console.log('\n'+group.name+' ('+group.severity+')');for(const [role,list] of [['same',group.members],['contrast',group.contrasts]])for(const entry of list){const sp=FRAMES[entry.frame]?.spells.find(x=>x.id===entry.power);assert.ok(sp,'unknown '+entry.frame+':'+entry.power);const desc=normalized(sp.desc);const missing=entry.required.filter(re=>!re.test(desc));const opposed=entry.forbidden.filter(re=>re.test(desc));const ok=!missing.length&&!opposed.length;ok?passes++:reviews++;console.log(`${ok?'PASS':'REVIEW'} ${role} ${entry.frame}:${entry.power} — ${entry.expect}`);if(!ok)console.log('  actuel : '+sp.desc+'\n  à revoir : '+[...missing.map(x=>'absence '+x),...opposed.map(x=>'contraste '+x)].join(' ; '));}}
console.log(`\nL18 semantic oracle: ${passes} PASS / ${reviews} REVIEW / ${passes+reviews} descriptions`);
// REVIEW demands human semantic inspection, not a mechanical rewrite: a regex may miss paraphrase or match explicit negation.
if(process.argv.includes('--strict')&&reviews)process.exitCode=1;