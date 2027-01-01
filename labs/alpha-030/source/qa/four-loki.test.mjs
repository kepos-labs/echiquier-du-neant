import test from 'node:test';import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_MAPS,FOUR_STARTER_KITS,FOUR_EXPERIMENTAL_KITS,createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,fourIsCheck,applyFourAction,forfeitFourSeat,fourSquareAt} from '../public/echiquier/four-engine.mjs';
const seats=FOUR_SEATS,modes=['ffa','teams'],idx=c=>seats.indexOf(c),next=c=>seats[(idx(c)+1)%4],opp=c=>seats[(idx(c)+2)%4];
const at=(c,s)=>fourSquareAt(c,'defghijk'.indexOf(s[0]),Number(s.slice(1))-1),u=(seat,type,moved=false)=>({seat,type,moved});
const home={s:'h1',e:'n8',n:'g14',w:'a7'},away={s:'h2',e:'m8',n:'g13',w:'b7'},kings=Object.fromEntries(seats.map(c=>[home[c],u(c,'k')]));
const m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})}),sp=(spellId,from,to)=>({kind:'spell',spellId,from,to});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(x)===JSON.stringify(a));function run(g,a){const before=JSON.stringify(g),o=applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false,JSON.stringify(a));assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
function pos(c,mode,parts=[],opts={}){return createFourPosition({board:{...kings,...Object.fromEntries(parts.map(([square,owner,type,moved])=>[at(c,square),u(owner==='own'?c:owner==='enemy'?next(c):owner==='opp'?opp(c):owner,type,moved)])),...(opts.extraBoard??{})},mode,topology:opts.topology??'cross',turn:opts.turn??c,kits:{[c]:'loki',...opts.kits},rapid:opts.rapid??true,experimentalKits:true});}
const status=(g,c,id)=>fourPowerStatus(g,c).find(x=>x.id===id);
function kingStep(g){const c=g.turn,from=g.board[home[c]]?.seat===c?home[c]:away[c],to=from===home[c]?away[c]:home[c];return run(g,m(from,to)).state;}
function lap(g,c){for(let i=0;i<5&&g.turn!==c;i++)g=kingStep(g);assert.equal(g.turn,c);return g;}
test('closed pilot gate, complete Loki metadata and classic state compatibility',()=>{
 assert.deepEqual(Object.keys(FOUR_STARTER_KITS),['mag','volt','excalibur']);assert.throws(()=>newFourGame({kits:{s:'loki'}}));assert.ok(FOUR_EXPERIMENTAL_KITS.loki);
 const g=newFourGame({kits:{s:'loki'},experimentalKits:true});assert.deepEqual(fourPowerStatus(g).map(x=>[x.id,x.uses,x.cd,x.unlock]),[['decoy',3,3,2],['transposition',2,5,5],['disarm',1,0,12]]);
 assert.equal(Object.hasOwn(newFourGame(),'disarms'),false);assert.equal(Object.hasOwn(newFourGame({kits:{s:'ivara'},experimentalKits:true}),'lokiStripped'),false);
});
for(const c of seats)for(const mode of modes){
 test(`${c}/${mode}: lateral pawn guard is owner-oriented arm boundary, not interior or partner`,()=>{
  const target=at(c,'d5'),from=at(c,'e4'),g=pos(c,mode,[['d5','own','n'],['e4','enemy','p']],{turn:next(c)});for(const promotion of ['q','r','b','n'])refused(g,m(from,target,promotion));
  const inner=pos(c,mode,[['e5','own','n'],['f4','enemy','p']],{turn:next(c),topology:'ring'});assert.ok(has(inner,m(at(c,'f4'),at(c,'e5'))),'hole adjacency does not create passive wall');
  const rook=pos(c,mode,[['d5','own','n'],['e5','enemy','r']],{turn:next(c)});assert.ok(has(rook,m(at(c,'e5'),target)));
  const partner=pos(c,mode,[['d5','opp','n'],['e4','enemy','p']],{turn:next(c)});assert.ok(has(partner,m(from,target,'n')),'partner Loki protection not shared');
 });
 test(`${c}/${mode}: Decoy real immobile blocking token, capture nonreward, owner duration`,()=>{
  const tile=at(c,'e4'),enemyRook=at(c,'e6'),g=pos(c,mode,[['e6','enemy','r'],['d4','own','n']],{kits:{[next(c)]:'excalibur'}});let h=run(g,sp('decoy',tile,tile)).state;const token=h.board[tile];assert.equal(token.token,'decoy');assert.equal(token.expiresAt,2);assert.equal(status(h,c,'decoy').remaining,2);assert.equal(status(h,c,'decoy').wait,3);
  assert.ok(!has(h,m(enemyRook,at(c,'e3'))),'decoy blocks ray');const capture=run(h,m(enemyRook,tile));assert.equal(capture.state.board[tile].id,g.board[enemyRook].id);assert.ok(capture.events.some(e=>e.kind==='token-captured'&&e.piece.id===token.id));assert.ok(!capture.events.some(e=>e.kind==='capture'));assert.equal(capture.state.effects[g.board[enemyRook].id]?.parade,undefined);
  h=run(g,sp('decoy',tile,tile)).state;h=lap(h,c);assert.ok(h.board[tile]);assert.ok(!fourLegalActions(h).some(a=>a.from===tile&&a.kind==='move'));refused(h,sp('transposition',tile,at(c,'d4')));h=kingStep(h);h=lap(h,c);assert.equal(h.board[tile],undefined);
 });
 test(`${c}/${mode}: Transposition across blocker but only own eligible identities; Disarm per hostile clock`,()=>{
  const from=at(c,'e4'),to=at(c,'g6'),g=pos(c,mode,[['e4','own','r'],['g6','own','n'],['f5','enemy','p'],['f4','opp','n']]);const o=run(g,sp('transposition',from,to));assert.equal(o.state.board[to].id,g.board[from].id);assert.equal(o.state.board[from].id,g.board[to].id);refused(g,sp('transposition',from,at(c,'f4')));
  const king=at(c,'d2'),rook=at(c,'d6'),q=pos(c,mode,[['d6','enemy','r']],{extraBoard:{[home[c]]:undefined,[king]:u(c,'k')}});assert.equal(fourIsCheck(q,c),true);const d=run(q,sp('disarm',king,king)).state;assert.equal(fourIsCheck(d,c),false);assert.ok(!has(d,m(rook,at(c,'d3'))));assert.ok(has(d,m(rook,at(c,'d4'))));assert.equal(d.disarms[next(c)][c],2);assert.equal(d.disarms[opp(c)]?.[c],mode==='ffa'?2:undefined);
 });
}

test('Decoy expiry is blocked by newly unsafe king, retried when safe, never becomes a statue on forfeit',()=>{
 const g=pos('s','ffa',[['h6','enemy','r']],{extraBoard:{h1:u('s','k')}});let h=run(g,sp('decoy','h3','h3')).state;assert.equal(fourIsCheck(h,'s'),false);h=lap(h,'s');h=run(h,m('h1','h2')).state;h=lap(h,'s');assert.ok(h.board.h3,'expiry deferred before new check');assert.equal(fourIsCheck(h,'s'),false);h=run(h,m('h2','g2')).state;h=lap(h,'s');assert.equal(h.board.h3,undefined,'safe expiry succeeds');
 let f=run(pos('s','ffa'),sp('decoy','e4','e4')).state;f=forfeitFourSeat(f,'s').state;assert.equal(f.board.e4,undefined);
});
test('Nyx strips Loki lateral protection until real relocation, token never becomes a power target/anchor',()=>{
 const base=pos('s','ffa',[['d5','own','r'],['e4','enemy','p'],['e5','enemy','p']],{turn:'e',kits:{e:'nyx'}});refused(base,m('e4','d5','n'));let h=run(base,sp('bolts','d5','d5')).state;h=lap(h,'s');h=run(h,m('h1','h2')).state;assert.equal(h.turn,'e');assert.ok(has(h,m('e4','d5','n')));
 h=run(base,sp('bolts','d5','d5')).state;h=lap(h,'s');h=run(h,m('d5','d6')).state;assert.equal(h.lokiStripped[base.board.d5.id],undefined);refused(h,m('e5','d6','n'));
});

test('Decoy receives own lateral protection but no other passives, no capture reward, no Sleep/Artémis/Nyx target',()=>{
 let h=run(pos('s','ffa',[['e4','enemy','p']]),sp('decoy','d5','d5')).state;refused(h,m('e4','d5','n'));
 h=run(pos('s','ffa',[['e6','enemy','r']],{kits:{e:'excalibur'}}),sp('decoy','e4','e4')).state;refused(h,sp('blind','e6','e4'));const blade=run(h,sp('blade','e6','e4'));assert.ok(blade.events.some(e=>e.kind==='token-captured'));assert.ok(!blade.events.some(e=>e.kind==='capture'));assert.equal(blade.state.effects[h.board.e6.id]?.parade,undefined);
 h=run(pos('s','ffa',[['f6','enemy','n']],{kits:{e:'ivara'}}),sp('decoy','e5','e5')).state;refused(h,sp('sleep','f6','e5'));refused(h,sp('artemis','f6','e5'));
 h=run(pos('s','ffa',[['d4','own','n'],['f4','enemy','r']],{kits:{e:'nyx'}}),sp('decoy','e4','e4')).state;refused(h,sp('bolts','e4','e4'));refused(h,sp('chaos','n8','n8'));
 h=run(pos('s','ffa',[['d4','own','n'],['d5','enemy','n']],{kits:{e:'mag'}}),sp('decoy','e4','e4')).state;refused(h,sp('crush','d4','e4'));
});
test('Disarm persists on hostile promoted slider, expires per victim and combines independent sources',()=>{
 let h=pos('s','ffa',[['e4','enemy','p',true]]);h=run(h,sp('disarm','h1','h1')).state;h=run(h,m('e4','d4','r')).state;assert.equal(h.disarms.e.s,2);h=lap(h,'s');h=kingStep(h);assert.equal(h.turn,'e');refused(h,m('d4','d1'));assert.ok(has(h,m('d4','d2')));h=run(h,m('d4','d2')).state;assert.equal(h.disarms.e,undefined);assert.equal(h.disarms.n.s,2);assert.equal(h.disarms.w.s,2);
 h=pos('s','teams',[],{kits:{n:'loki'}});h=run(h,sp('disarm','h1','h1')).state;h=kingStep(h);h=run(h,sp('disarm','g14','g14')).state;assert.deepEqual(h.disarms.e,{s:2,n:3});h=kingStep(h);h=kingStep(h);h=kingStep(h);assert.deepEqual(h.disarms.e,{n:3});
});
test('Decoy placement cannot occupy static relay or dynamic zipline endpoint; geomap hole/obstacle denied',()=>{
 const arc=pos('s','ffa',[],{topology:'archipelago'});refused(arc,sp('decoy','e3','e3'));refused(arc,sp('decoy','c2','c2'));
 const obstacle=pos('s','ffa',[],{topology:'obstacles'});refused(obstacle,sp('decoy','a1','a1'));
 let h=pos('s','ffa',[],{kits:{s:'ivara',e:'loki'}});h=run(h,sp('zipline','e4','e7')).state;refused(h,sp('decoy','e4','e4'));refused(h,sp('decoy','e7','e7'));
});
test('Transposition invalidates Nyx stripped Loki identity even when both units remain on guarded lateral file',()=>{
 const g=pos('s','ffa',[['d5','own','r'],['k5','own','n'],['e4','enemy','p'],['l4','enemy','p']],{turn:'e',kits:{e:'nyx'}});let h=run(g,sp('bolts','d5','d5')).state;h=lap(h,'s');h=run(h,sp('transposition','d5','k5')).state;assert.equal(h.board.k5.id,g.board.d5.id);assert.equal(h.lokiStripped[g.board.d5.id],undefined);refused(h,m('e4','d5','n'));refused(h,m('l4','k5'));
});

for(const mode of modes)test(`${mode}: decoy expiry protects all previously safe royals including unrelated/partner king`,()=>{
 let h=pos('s',mode,[['g8','enemy','r']]);assert.equal(fourIsCheck(h,'n'),true);h=run(h,sp('decoy','g10','g10')).state;assert.equal(fourIsCheck(h,'n'),false);h=lap(h,'s');h=kingStep(h);h=lap(h,'s');assert.ok(h.board.g10);assert.equal(fourIsCheck(h,'n'),false);h=kingStep(h);h=kingStep(h);assert.equal(h.turn,'n');const king=h.board.g14?.seat==='n'?'g14':'g13';h=run(h,m(king,king==='g14'?'f14':'f13')).state;h=lap(h,'s');assert.equal(h.board.g10,undefined);
});
test('Disarm uses real attack map and combines Nyx range reduction after cap',()=>{
 let h=pos('s','ffa',[['d6','enemy','r'],['d5','w','r']],{kits:{w:'nyx'}});h=run(h,sp('disarm','h1','h1')).state;h=kingStep(h);h=kingStep(h);assert.equal(h.turn,'w');h=run(h,sp('bolts','d6','d6')).state;h=kingStep(h);assert.equal(h.turn,'e');assert.ok(has(h,m('d6','e6')));refused(h,m('d6','f6'));
});
test('Decoy has no Knight attack geometry even when hostile royal is at a Knight-adjacent square',()=>{
 const g=pos('s','ffa',[],{extraBoard:{n8:undefined,f6:u('e','k')}});const h=run(g,sp('decoy','e4','e4')).state;assert.equal(fourIsCheck(h,'e'),false);
});

test('lateral protection checks actual en-passant victim square, no phantom promotion capture',()=>{
 let h=pos('s','ffa',[['d2','own','p'],['e4','enemy','p']]);h=run(h,m('d2','d4')).state;assert.ok(h.ep.s);const victim=h.ep.s.pawnId;for(const promotion of ['q','r','b','n'])refused(h,{kind:'move',from:'e4',to:'d3',promotion,enPassant:victim});
});

test('Transposition explicit across an archipelago void is not a map relay; source removal clears global disarm',()=>{
 const g=pos('s','ffa',[['e4','own','r']],{topology:'archipelago',extraBoard:{b1:u('s','n')}});const out=run(g,sp('transposition','b1','e4'));assert.equal(out.state.board.e4.id,g.board.b1.id);assert.equal(out.state.board.b1.id,g.board.e4.id);assert.ok(!out.events.some(e=>e.kind==='teleport'));
 const h=run(pos('s','ffa'),sp('disarm','h1','h1')).state;assert.ok(h.disarms.e.s);const lost=forfeitFourSeat(h,'s');assert.ok(lost.ok);assert.deepEqual(lost.state.disarms,{});
});
