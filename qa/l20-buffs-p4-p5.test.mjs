import assert from 'node:assert/strict';
import {newGame,normalMoves,spellActions,privateRepetitionKey,FRAMES} from '../public/echiquier/engine.mjs';
import {applyIntent,encodeCanonical,replayJournal,decodeCanonical} from '../public/echiquier/match-codec.mjs';
import {rollFor} from '../public/echiquier/wave8-actions.mjs';
const cases=[
 {frame:'gauss',spell:'kinetic',key:'kinetic',board:'7k/1r6/8/8/1P6/5N2/8/K7',attacker:'b7'},
 {frame:'caliban',spell:'progeny',key:'triumph',board:'7k/8/8/3n4/1B6/5B2/8/K7',attacker:'d5',type:{special:'sentient'}},
 {frame:'mirage',spell:'eclipse',key:'eclipse',board:'7k/1r6/8/8/1N6/5N2/8/K7',attacker:'b7',type:{token:'clone'}},
 {frame:'koumei',spell:'omikuji',key:'omamori',board:'7k/8/8/p7/1P6/5N2/8/K7',attacker:'a5'},
];
const mirror=board=>board.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
const mv=(from,to)=>({kind:'move',from,to});
async function scenario(spec,c,mode='local'){
 const w=c==='w',enemy=w?'b':'w',sq=s=>w?s:s[0]+(9-Number(s[1]));
 const tape=Array.from({length:6},()=>({dice:mode==='blessed'?[6,6,2]:[1,1,1],challenge:'pawn',rewardSeed:0}));
 const g0=newGame(w?spec.frame:'volt',w?'volt':spec.frame,(w?spec.board:mirror(spec.board))+' '+c+' - - 0 1',{rapid:true,seed:7,...(mode==='local'?{}:{privateRollsV2:{[c]:tape,[enemy]:[]}})});
 let g=g0;const target=sq('b4'),other=sq('f3'),attacker=sq(spec.attacker),id=g.ids[target],otherId=g.ids[other];
 if(spec.type){g.fx[id]={...spec.type};g.fx[otherId]={...spec.type};}
 g.seen=new Map([[privateRepetitionKey(g),1]]);const initial=encodeCanonical(g),entries=[];
 const act=async(intent)=>{const r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:`buff-${c}-${mode}-${entries.length}`,intent});assert.ok(r.ok,`${spec.frame} ${c} ${JSON.stringify(intent)} ${r.code}`);g=r.state;entries.push(r.entry);};
 const can=()=>normalMoves(g,attacker).some(m=>m.to===target);
 const roll=spec.frame==='koumei'?rollFor(g):null;
 assert.ok(spellActions(g,spec.spell,target).some(a=>a.to===target));
 await act({kind:'spell',spellId:spec.spell,from:target,to:target});
 assert.equal(g.fx[otherId]?.[spec.key],undefined,'other piece must remain unprotected');
 assert.equal(g.ply,1);assert.equal(can(),false,'response 1 protected');
 if(roll){assert.deepEqual(g.log[0].dice,roll.dice);assert.equal(g.rollIndex,1);if(roll.blessed){assert.equal(g.team[c].decrees.length,1);}else{assert.deepEqual(g.team[c].challenge,{id:roll.challenge,until:5,rewardSeed:roll.rewardSeed});assert.deepEqual(g.team[c].decrees,[]);}}
 await act(mv(sq('h8'),sq('g8')));await act(mv(sq('a1'),sq('a2')));
 assert.equal(g.ply,3);assert.equal(can(),false,'response 2 protected');assert.equal(g.fx[id][spec.key],4);
 await act(mv(sq('g8'),sq('h8')));assert.equal(g.ply,4);assert.ok(!(g.fx[id]?.[spec.key]>g.ply),'expired at start of caster second next turn');await act(mv(sq('a2'),sq('a1')));
 assert.equal(g.ply,5);assert.equal(can(),true,'response 3 no longer protected');
 await act(mv(attacker,target));assert.notEqual(g.ids[target],id,'real capture after expiration');
 assert.equal(encodeCanonical(await replayJournal(initial,entries)),encodeCanonical(g));assert.equal(encodeCanonical(decodeCanonical(encodeCanonical(g))),encodeCanonical(g));
 console.log('PASS',spec.frame,c,mode);
}
for(const spec of cases)for(const c of ['w','b']){await scenario(spec,c);if(spec.frame==='koumei'){await scenario(spec,c,'cold');await scenario(spec,c,'blessed');}}
// Existing resurrection branch: captured typed Conculyste automatically chosen, no protection on summoned or surviving unit.
for(const c of ['w','b']){
 const w=c==='w',sq=s=>w?s:s[0]+(9-Number(s[1]));const board='7k/8/8/3r4/8/3B1B2/8/K7';
 let g=newGame(w?'caliban':'volt',w?'volt':'caliban',(w?board:mirror(board))+' '+(w?'b':'w')+' - - 0 1',{rapid:true,seed:7});
 const lost=g.ids[sq('d3')],survivor=g.ids[sq('f3')];g.fx[lost]={special:'sentient'};g.fx[survivor]={special:'sentient'};g.seen=new Map([[privateRepetitionKey(g),1]]);
 const r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:0,actionId:'capture',intent:mv(sq('d5'),sq('d3'))});assert.ok(r.ok,r.code);g=r.state;
 assert.equal(g.grave[c][0].id,lost);assert.equal(spellActions(g,'progeny',sq('f3')).length,0,'revival takes priority');
 const cast=await applyIntent(g,{seat:c,expectedSeq:1,actionId:'revive',intent:{kind:'spell',spellId:'progeny',from:sq('b1'),to:sq('b1')}});assert.ok(cast.ok,cast.code);g=cast.state;
 assert.equal(g.ids[sq('b1')],lost);assert.equal(g.fx[lost].special,'sentient');assert.equal(g.fx[lost].triumph,undefined);assert.equal(g.fx[survivor].triumph,undefined);console.log('PASS Caliban resurrection',c);
}
for(const {frame,spell} of cases)assert.match(FRAMES[frame].spells.find(p=>p.id===spell).desc,/début de ton 2e prochain tour/);
