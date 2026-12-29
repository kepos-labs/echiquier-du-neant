import assert from 'node:assert/strict';
import {newGame,normalMoves,spellActions,availableSpells,outcome,playMove,playSpell,FRAMES} from '../public/echiquier/engine.mjs?v=20.0';
import {encodeCanonical,decodeCanonical} from '../public/echiquier/match-codec.mjs?v=20.0';
import {createAiReplaySession} from '../public/echiquier/ai-replay.mjs?v=20.0';
import {verifyAiReplay} from '../public/echiquier/ai-replay-verifier.mjs?v=20.0';
// Bounded deterministic coverage: every roster entry starts White against Volt,
// rapid kit, six actions with a power preference. No claim of pairwise or full spell coverage.
let actions=0,spells=0;
for(const w of Object.keys(FRAMES)){
 const g=newGame(w,'volt',undefined,{seed:7,rapid:true});
 const s=createAiReplaySession({game:g,mode:'cpu',matchId:'audit-'+w,now:()=> '2026-12-28T00:00:00.000Z'});
 for(let i=0;i<6&&!outcome(g);i++){
  const canon=encodeCanonical(g);assert.equal(encodeCanonical(decodeCanonical(canon)),canon,w+' pre-state '+i);
  const seat=g.chess.turn(),opts=availableSpells(g).flatMap(sp=>spellActions(g,sp.id).map(a=>[sp.id,a]));
  const a=opts[(i*13)%opts.length];let intent,ok;
  if(a){intent={kind:'spell',spellId:a[0],from:a[1].from,to:a[1].to};ok=playSpell(g,intent.spellId,intent.from,intent.to);spells++;}
  else{const moves=normalMoves(g),m=moves[(i*13)%moves.length];intent={kind:'move',from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})};ok=playMove(g,intent.from,intent.to,intent.promotion);}
  assert.ok(ok,w+' generated instruction '+JSON.stringify(intent));
  assert.ok(s.recordCommittedAction(g,{seat,intent}).ok,w+' replay commit '+i);
  const post=encodeCanonical(g);assert.equal(encodeCanonical(decodeCanonical(post)),post,w+' post-state '+i);actions++;
 }
 const verdict=verifyAiReplay(s.getMatch());assert.ok(verdict.ok,w+' replay '+JSON.stringify(verdict));
}
assert.ok(actions>=Object.keys(FRAMES).length*4);assert.ok(spells>Object.keys(FRAMES).length);
console.log(`PASS ${Object.keys(FRAMES).length} White frames vs Volt, ${actions} committed actions (${spells} spells), canonical round-trip and complete same-engine replay for each trajectory`);
