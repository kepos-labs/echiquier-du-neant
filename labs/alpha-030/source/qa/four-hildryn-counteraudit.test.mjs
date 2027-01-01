import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFourPosition,fourLegalActions,applyFourAction,fourIsCheck} from '../public/echiquier/four-engine.mjs';
const seats=['s','e','n','w'], rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const u=(seat,type)=>({seat,type});const kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
function fixture(i,mode,pieces,kits={},turn='s',topology='cross'){
 const seat=s=>seats[(seats.indexOf(s)+i)%4];
 return createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.seat+':'+s,seat:seat(p.seat),type:p.type}])),mode,topology,turn:seat(turn),kits:Object.fromEntries(Object.entries({s:'hildryn',...kits}).map(([s,k])=>[seat(s),k])),experimentalKits:true,rapid:true});
}
const cast=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)}),move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
function play(g,a){const before=JSON.stringify(g),out=applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),false);assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
function until(g,seat){for(let j=0;j<4&&g.turn!==seat;j++){const a=fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);assert.ok(a);g=play(g,a).state;}assert.equal(g.turn,seat);return g;}
const status=(g,s,kind)=>(g.statusBook[g.board[s].id]??[]).find(x=>x.kind===kind);
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Hildryn first genuine crossing absorb consumed on enemy action, never reacquired, ${mode} ${i}`,()=>{
 const S=seats[i],R=s=>rot(s,i);let g=fixture(i,mode,{e6:u('s','n'),f6:u('s','n'),f10:u('e','r')});
 const crossing=play(g,move(i,'e6','f8'));g=crossing.state;assert.equal(g.frontierShield[S],true);assert.ok(crossing.events.some(e=>e.kind==='frontier-shield'));
 assert.equal(status(g,R('f8'),'absorb').until,3);
 const bounce=play(g,move(i,'f10','f8'));g=bounce.state;assert.equal(g.board[R('f8')].id,'s:e6');assert.equal(g.board[R('f10')].id,'e:f10');assert.ok(bounce.events.some(e=>e.effect==='absorbConsumed'));assert.ok(!bounce.events.some(e=>['capture','destroy','frontier-shield'].includes(e.kind)));assert.equal(g.frontierShield[S],true);
 g=until(g,S);const next=play(g,move(i,'f6','g8'));assert.equal(next.state.frontierShield[S],true);assert.equal(status(next.state,R('g8'),'absorb'),undefined);assert.ok(!next.events.some(e=>e.kind==='frontier-shield'));
});
const attackers=[['p','g4'],['n','h6'],['b','h7'],['r','j5'],['q','j5'],['k','g5']];
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Real Pillage capture-type matrix, guard extension only from actual Rhino absorption, ${mode} ${i}`,()=>{
 const R=s=>rot(s,i);
 for(const [type,from] of attackers)for(const shield of [false,true]){
  const pieces={f5:u('s','n'),f7:u('w','p'),[from]:u('e',type),...(type==='k'?{n8:null}:{})};
  let g=fixture(i,mode,pieces,{w:'rhino'},shield?'w':'s');
  if(shield){g=play(g,cast(i,'ironskin','f7')).state;assert.ok(status(g,R('f7'),'absorb'));}
  const pillage=play(g,cast(i,'pillage','f5','f7'));g=pillage.state;
  assert.equal(!!pillage.events.find(e=>e.effect==='stripProtection'),shield);assert.equal(status(g,R('f7'),'absorb'),undefined);
  const denied=['p','n','b'].includes(type)||shield&&type==='r',a=move(i,from,'f5');
  if(denied)refused(g,a);else{const o=play(g,a);assert.equal(o.state.board[R('f5')].id,'e:'+from);assert.ok(o.events.some(e=>e.kind==='capture'&&e.piece.id==='s:f5'));}
 }
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Aegis hard lock survives actual Pillage, no false royal attack change from lock alone ${mode} ${i}`,()=>{
 // Both Hildryns, E's static spell actually removes S's active invulnerability while source lock persists; N cap not applied in teams.
 const R=s=>rot(s,i),S=seats[i];let g=fixture(i,mode,{f5:u('s','n'),f7:u('e','n'),e6:u('n','r')},{e:'hildryn'});
 const casted=play(g,cast(i,'aegis','f5'));g=casted.state;
 assert.ok(status(g,R('f5'),'aegisLock'));assert.equal(!!status(g,R('e6'),'aegisCap'),mode==='ffa');
 const stripped=play(g,cast(i,'pillage','f7','f5'));g=stripped.state;
 assert.equal(status(g,R('f5'),'invulnerable'),undefined);assert.ok(status(g,R('f5'),'aegisLock'));assert.deepEqual(status(g,R('f7'),'typedGuard').value,['b','n','p','r']);
 assert.ok(!status(g,R('f7'),'aegisCap'));g=until(g,S);assert.equal(g.turn,S);assert.ok(!status(g,R('e6'),'aegisCap'));assert.ok(status(g,R('f5'),'aegisLock'));refused(g,move(i,'f5','g7'));
 g=until(play(g,move(i,'h1','h2')).state,S);assert.equal(status(g,R('f5'),'aegisLock'),undefined);assert.ok(fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(move(i,'f5','g7'))));
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Actual Fury prevents noCapture fallback but not successful Hildryn retreat; terrain ray vs terrain reach, ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),S=seats[i];
 for(const occupied of [false,true]){
  let g=fixture(i,mode,{e5:u('s','r'),e7:u('e','n'),f5:u('n','p'),...(occupied?{g5:u('s','p')}:{})},{e:'valkyr'},'e');
  g=play(g,move(i,'e7','f5')).state;g=until(g,S);assert.ok(status(g,R('f5'),'fury'));
  const intent=cast(i,'balefire','e5','f5');if(occupied)refused(g,intent);else{const o=play(g,intent);assert.equal(o.state.board[R('g5')].id,'e:e7');assert.equal(status(o.state,R('g5'),'fury'),undefined); /* expires at E's actual next start after S acts */assert.ok(!o.events.some(e=>e.effect==='noCapture'||e.kind==='capture'));}
 }
 let g=fixture(i,mode,{e5:u('s','r'),g5:u('e','p'),f4:u('w','n')},{w:'gara'},'w');
 // Actual solid wall f5 obstructs direct diagonal/orthogonal ray; route e5->f6->g5 still valid for unit-agnostic Pillage/Aegis.
 g=play(g,cast(i,'vitrify','f5','g4')).state;assert.ok(g.glassWalls.some(w=>w.square===R('f5')));
 refused(g,cast(i,'balefire','e5','g5'));assert.ok(play(g,cast(i,'pillage','e5','g5')).events.some(e=>e.effect==='typedGuard'));
 const aegis=play(g,cast(i,'aegis','e5'));assert.ok(status(aegis.state,R('g5'),'aegisCap'));
});
test('hard Aegis lock preserves a real rook attack on opposing king; independent king safety rejects Balefire opening partner ray',()=>{
 let g=fixture(0,'ffa',{f5:u('s','r'),n8:null,f10:u('e','k')});assert.equal(fourIsCheck(g,'e'),true);
 g=play(g,cast(0,'aegis','f5')).state;assert.ok(status(g,'f5','aegisLock'));assert.equal(fourIsCheck(g,'e'),true);
 // E rook h5 is blocked from allied king h14 by a west knight h8;
 // Balefire would move W knight left to g8, opening the rook ray.
 const partner=fixture(0,'teams',{g14:null,h14:u('n','k'),h5:u('e','r'),h8:u('w','n'),f8:u('s','r')});
 assert.equal(fourIsCheck(partner,'n'),false);refused(partner,cast(0,'balefire','f8','h8'));
});
// Cross-branch tests deliberately dormant until both complete kits are integrated.
// They become active automatically on the integrated roster; never silently skip there.
import {FOUR_KITS} from '../public/echiquier/four-engine.mjs';
const both=Boolean(FOUR_KITS.oberon);
test('Oberon/Hildryn merge: Renewal explicitly cleans Aegis slow only on genuine own arrival', {skip:!both},()=>{
 let g=fixture(0,'ffa',{f4:u('s','r'),e4:u('e','n')},{s:'oberon',e:'hildryn'});
 g=play(g,cast(0,'hallowed','f5')).state;g=play(g,cast(0,'aegis','e4')).state;g=until(g,'s');
 assert.ok(status(g,'f4','aegisCap'));assert.ok(status(g,'e4','aegisLock'));
 const arrival=play(g,move(0,'f4','f5'));assert.ok(arrival.events.some(e=>e.effect==='renewal'&&e.pieceId==='s:f4'));assert.equal(status(arrival.state,'f5','aegisCap'),undefined);assert.ok(status(arrival.state,'e4','aegisLock'));
 const outside=play(g,move(0,'f4','g4'));assert.ok(!outside.events.some(e=>e.effect==='renewal'));
 let forced=fixture(0,'ffa',{f4:u('s','p'),e4:u('e','n')},{s:'oberon',e:'hildryn',n:'mag'});forced=play(forced,cast(0,'hallowed','f6')).state;forced=play(forced,cast(0,'aegis','e4')).state;
 const pulled=play(forced,cast(0,'pull','f4','f6'));assert.equal(pulled.state.board.f6.id,'s:f4');assert.ok(status(pulled.state,'f6','aegisCap'));assert.ok(!pulled.events.some(e=>e.effect==='renewal'));
});
test('Oberon/Hildryn merge: exact purge retains positive protection and non-purgeable Aegis lock', {skip:!both},async()=>{
 const {purgeRenewal}=await import('../public/echiquier/four-status.mjs');const row=kind=>({pieceId:'p1',source:'e',kind,clock:'source-start',until:3,value:kind==='aegisCap'?1:true});
 const book={p1:['aegisLock','aegisCap','invulnerable','cyteMark','rangeReduction'].map(row),p2:[{...row('aegisCap'),pieceId:'p2'}]};const out=purgeRenewal(book,'p1');assert.deepEqual(out.p1.map(r=>r.kind),['aegisLock','invulnerable','cyteMark','rangeReduction']);assert.deepEqual(out.p2,book.p2);
});
