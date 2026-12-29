import assert from 'node:assert/strict';
import {ENGINE_REVISION} from '../public/echiquier/match-schema.mjs?v=20.0';
import {newGame,privateRepetitionKey,FRAMES} from '../public/echiquier/engine.mjs?v=20.0';
import {applyIntent,encodeCanonical,replayJournal,decodeCanonical,PRIVATE_ENGINE_VERSION} from '../public/echiquier/match-codec.mjs?v=20.0';
const opts={rapid:true,seed:1934};
const move=(from,to)=>({kind:'move',from,to});const doom=s=>({kind:'spell',spellId:'doom',from:s,to:s});
async function scenario(c,kind){
 const white=c==='w',enemy=white?'b':'w',mark=white?'f5':'f4',target=white?'d6':'d3',carrier=white?'d4':'d5',mushroom=white?'c6':'c3',king=white?'h8':'h1',kingStep=white?'g8':'g1';
 const sideFrame=kind==='saved'?'nokko':kind==='token'?'nokko':kind==='golem'?'atlas':kind==='venari'?'khora':kind==='shield'?'rhino':'volt';
 const fen=white?`7k/8/${kind==='saved'?'2nn4':'3n4'}/5p2/3R4/8/8/K7 w - - 0 1`:`k7/8/8/3r4/5P2/${kind==='saved'?'2NN4':'3N4'}/8/7K b - - 0 1`;
 let game=newGame(white?'dagath':sideFrame,white?sideFrame:'dagath',fen,opts);const targetId=game.ids[target],markedId=game.ids[mark];
 if(kind==='saved')game.fx[game.ids[mushroom]]={token:'mushroom_dawn',expires:20};
 if(kind==='token')game.fx[targetId]={token:'mushroom_dawn',expires:20};
 if(kind==='golem')game.fx[targetId]={golem:true};
 if(kind==='venari')game.fx[targetId]={venari:true};
 if(kind==='shield')game.fx[targetId]={shield:true,shieldUntil:20};
 game.seen=new Map([[privateRepetitionKey(game),1]]);const initial=encodeCanonical(game),entries=[];assert.equal(PRIVATE_ENGINE_VERSION,ENGINE_REVISION);
 const apply=async(intent)=>{const r=await applyIntent(game,{seat:game.chess.turn(),expectedSeq:entries.length,actionId:`doom-${c}-${kind}-${entries.length}`,intent});assert.ok(r.ok,kind+' '+c+' '+r.code);game=r.state;entries.push(r.entry);};
 await apply(doom(mark));assert.equal(game.fx[markedId].mark,6);assert.equal(game.fx[markedId].markOwner,c);await apply(move(king,kingStep));await apply(move(carrier,target));
 assert.equal(game.chess.turn(),enemy,'capture action spends turn');
 if(kind==='saved'){
  assert.equal(game.ids[mushroom],targetId,'H34: captured unit survives on mushroom with same identity');assert.equal(game.team[enemy].decompositionUsed,true);assert.equal(game.grave[enemy].length,0,'H34: no captured record');assert.equal(game.chess.get(target).color,c);
  assert.equal(game.fx[markedId].mark,6,'saved target must not consume Destin');assert.equal(game.fx[markedId].markOwner,c);assert.equal(game.fx[markedId].slow,undefined,'saved target must not trigger Destin');
  // The actual loss of the same piece on the following attacker turn DOES consume mark.
  await apply(move(kingStep,king));await apply(move(target,mushroom));assert.equal(game.grave[enemy].length,1);assert.equal(game.grave[enemy][0].id,targetId);assert.equal(game.fx[markedId].mark,undefined);assert.equal(game.fx[markedId].markOwner,undefined);assert.equal(game.fx[markedId].slow,game.turns[enemy]+2);
 }else if(kind==='real'||kind==='venari'){
  assert.equal(game.ids[target],game.ids[carrier]??(white?'w:d4':'b:d5'));assert.equal(game.fx[markedId].mark,undefined);assert.equal(game.fx[markedId].slow,game.turns[enemy]+2,'existing eligible actual loss consumes mark');
  if(kind==='real'){assert.equal(game.grave[enemy].length,1);assert.equal(game.grave[enemy][0].id,targetId);}else assert.equal(game.team[enemy].venariPending,game.turns[enemy]+3,'do not replace existing eligibility with broader actual predicate');
 }else{
  assert.equal(game.fx[markedId].mark,6,'existing token/golem/excluded shield cases retain mark');assert.equal(game.fx[markedId].slow,undefined);if(kind==='shield'){assert.equal(game.ids[target],targetId);assert.equal(game.grave[enemy].length,0);}
 }
 const final=encodeCanonical(game);assert.equal(encodeCanonical(await replayJournal(initial,entries)),final,'replay exact same engine');assert.equal(encodeCanonical(decodeCanonical(final)),final);return entries.length;
}
for(const c of ['w','b']){for(const kind of ['saved','real','token','golem','venari','shield']){await scenario(c,kind);console.log('PASS Destin '+c+' '+kind);}}
assert.match(FRAMES.dagath.spells.find(s=>s.id==='doom').desc,/perte|perd|effectivement/);assert.match(FRAMES.dagath.spells.find(s=>s.id==='doom').desc,/Décomposition/);assert.match(FRAMES.nokko.desc,/Destin/);
console.log('PASS H34 Destin loss-only, saved Nokko retained then real loss triggers, mirrored and replay deterministic');