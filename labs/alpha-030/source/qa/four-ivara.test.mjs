import test from 'node:test';import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_MAPS,FOUR_STARTER_KITS,FOUR_EXPERIMENTAL_KITS,createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,fourIsCheck,applyFourAction,forfeitFourSeat,fourSquareAt} from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
const seats=FOUR_SEATS,modes=['ffa','teams'],index=c=>seats.indexOf(c),next=c=>seats[(index(c)+1)%4],opposite=c=>seats[(index(c)+2)%4];
const at=(c,s)=>fourSquareAt(c,'defghijk'.indexOf(s[0]),Number(s.slice(1))-1),unit=(seat,type,moved=false)=>({seat,type,moved});
const kings={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')},kingHome={s:'h1',e:'n8',n:'g14',w:'a7'},kingAway={s:'h2',e:'m8',n:'g13',w:'b7'};
const m=(from,to,promotion,enPassant)=>({kind:'move',from,to,...(promotion?{promotion}:{}),...(enPassant?{enPassant}:{})}),sp=(spellId,from,to)=>({kind:'spell',spellId,from,to}),zip=(from,to)=>({kind:'zipline',from,to});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(x)===JSON.stringify(a));
function run(g,a){const before=JSON.stringify(g),out=applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false,JSON.stringify(a));assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
function pos(c,mode,parts=[],opts={}){return createFourPosition({board:{...kings,...Object.fromEntries(parts.map(([square,owner,type,moved])=>[at(c,square),unit(owner==='own'?c:owner==='enemy'?next(c):owner==='opp'?opposite(c):owner,type,moved)])),...(opts.extraBoard??{})},mode,topology:opts.topology??'cross',turn:c,kits:{[c]:'ivara',...opts.kits},rapid:opts.rapid??true,experimentalKits:true,ep:opts.ep??{}});}
function finishLap(g,seat){for(let i=0;i<3&&g.turn!==seat;i++){const c=g.turn,from=g.board[kingHome[c]]?.seat===c?kingHome[c]:kingAway[c],to=from===kingHome[c]?kingAway[c]:kingHome[c];g=run(g,m(from,to)).state;}assert.equal(g.turn,seat);return g;}
const status=(g,c,id)=>fourPowerStatus(g,c).find(x=>x.id===id);
test('Ivara is complete but explicit local experiment only; public starters unchanged, metadata exact',()=>{
 assert.deepEqual(Object.keys(FOUR_STARTER_KITS),['mag','volt','excalibur']);assert.throws(()=>newFourGame({kits:{s:'ivara'}}));
 assert.ok(FOUR_EXPERIMENTAL_KITS.ivara);const g=newFourGame({kits:{s:'ivara'},experimentalKits:true});assert.deepEqual(fourPowerStatus(g).map(x=>[x.id,x.uses,x.cd,x.unlock]),[['sleep',3,3,2],['zipline',2,4,5],['artemis',1,0,12]]);
 assert.equal(Object.hasOwn(newFourGame(),'ziplinePairs'),false);assert.equal(Object.hasOwn(newFourGame({kits:{s:'nyx'},experimentalKits:true}),'ziplinePairs'),false);
});
for(const c of seats)for(const mode of modes){
 test(`${c}/${mode}: Maraude backward capture+attack, enemy half, no partner/royal capture or backward EP`,()=>{
  const from=at(c,'e8'),left=at(c,'d7'),right=at(c,'f7'),g=pos(c,mode,[['e8','own','p',true],['d7','enemy','n'],['f7','opp','p']]);
  assert.ok(has(g,m(from,left)));assert.equal(has(g,m(from,right)),mode==='ffa');assert.equal(run(g,m(from,left)).state.board[left].id,g.board[from].id);
  const near=pos(c,mode,[['e7','own','p'],['d6','enemy','n']]);refused(near,m(at(c,'e7'),at(c,'d6')));
  const targetKing=next(c),check=pos(c,mode,[['e8','own','p']],{extraBoard:{[kingHome[targetKing]]:undefined,[left]:unit(targetKing,'k')}});assert.equal(fourIsCheck(check,targetKing),true);refused(check,m(from,left));
  const partnerCheck=pos(c,mode,[['e8','own','p']],{extraBoard:{[kingHome[opposite(c)]]:undefined,[right]:unit(opposite(c),'k')}});assert.equal(fourIsCheck(partnerCheck,opposite(c)),mode==='ffa');
  const epVictim=at(c,'d8');const ep=pos(c,mode,[['e8','own','p'],['d8','enemy','p']],{ep:{[next(c)]:{owner:next(c),pawnId:next(c)+':'+epVictim,square:epVictim,passed:left}}});refused(ep,m(from,left,undefined,ep.board[epVictim].id));
 });
 test(`${c}/${mode}: Sleep and Artémis native, first blocker, hostile classes, victim timer and no capture/grave/Parade`,()=>{
  const g=pos(c,mode,[['e4','own','n'],['f5','enemy','p'],['g6','enemy','n'],['d5','opp','b'],['d3','enemy','r'],['f3',null,'n']]);const src=at(c,'e4'),target=at(c,'f5'),id=g.board[target].id;
  assert.ok(has(g,sp('sleep',src,target)));assert.equal(has(g,sp('sleep',src,at(c,'d5'))),mode==='ffa');refused(g,sp('sleep',src,at(c,'g6')));refused(g,sp('artemis',src,at(c,'d3')));refused(g,sp('artemis',src,at(c,'f3')));
  const sleepy=run(g,sp('sleep',src,target)).state;assert.ok(sleepy.effects[id].blind[c]>sleepy.turns[next(c)]);assert.ok(!fourLegalActions(sleepy).some(a=>a.from===target));
  const passed=run(sleepy,m(kingHome[next(c)],kingAway[next(c)])).state;assert.ok(!passed.effects[id]?.blind);
  g.effects[id]={parade:{[c]:g.turns[c]+1}};const out=run(g,sp('artemis',src,target));assert.equal(out.state.board[target],undefined);assert.equal(out.state.board[src].id,g.board[src].id);assert.equal(out.state.effects[id],undefined);assert.ok(!out.state.effects[g.board[src].id]?.parade);assert.ok(out.events.some(e=>e.kind==='destroy'&&e.piece.id===id));assert.ok(!out.events.some(e=>e.kind==='capture'));assert.deepEqual(out.state.grave,g.grave);assert.equal(status(out.state,c,'artemis').remaining,0);
 });
 test(`${c}/${mode}: Zipline two next personal turns, owner-only, blocker crossing, no EP/promotion or relay`,()=>{
  const a=at(c,'e4'),b=at(c,'e7'),p=at(c,'e3'),g=pos(c,mode,[['e3','own','p'],['e5','enemy','n'],['d4','opp','p']]);const cast=run(g,sp('zipline',a,b));let h=cast.state;assert.equal(h.ziplinePairs.length,1);assert.equal(h.ziplinePairs[0].owner,c);assert.equal(status(h,c,'zipline').remaining,1);assert.equal(status(h,c,'zipline').wait,4);
  assert.ok(!fourLegalActions(h).some(x=>x.kind==='zipline'));
  h=finishLap(h,c);assert.equal(h.ziplinePairs.length,1);h=run(h,m(p,a)).state;h=finishLap(h,c);assert.ok(has(h,zip(a,b)));const moved=run(h,zip(a,b));h=moved.state;assert.equal(h.board[b].id,g.board[p].id);assert.equal(h.board[a],undefined);assert.equal(h.board[b].moved,true);assert.ok(!h.ep[c]);assert.ok(moved.events.some(e=>e.kind==='zipline'));assert.ok(!moved.events.some(e=>e.kind==='capture'||e.kind==='teleport'));
  h=finishLap(h,c);assert.equal(h.ziplinePairs.length,0);refused(h,zip(b,a));
  const promo=pos(c,mode,[['e9','own','p']]);const z=run(promo,sp('zipline',at(c,'e10'),at(c,'e11'))).state;let k=finishLap(z,c);k=run(k,m(at(c,'e9'),at(c,'e10'))).state;k=finishLap(k,c);refused(k,zip(at(c,'e10'),at(c,'e11')));
 });
}

test('Zipline static geography, separate owners, forced forfeit and royal safety',()=>{
 const g=pos('s','ffa',[],{topology:'archipelago'});refused(g,sp('zipline','e3','e5'));refused(g,sp('zipline','b2','d2'));
 const ring=pos('s','ffa',[],{topology:'ring'});refused(ring,sp('zipline','e6','f6'));
 let z=run(pos('s','ffa',[['e3','own','p']]),sp('zipline','e4','e7')).state;const lost=forfeitFourSeat(z,'s');assert.ok(lost.ok);assert.equal(lost.state.ziplinePairs.length,0);
 const pinned=pos('s','ffa',[['h3','own','p'],['h8','enemy','r']]);let h=run(pinned,sp('zipline','h4','e4')).state;h=finishLap(h,'s');h=run(h,m('h3','h4')).state;h=finishLap(h,'s');refused(h,zip('h4','e4'));
 const partner=pos('s','teams',[['g9','own','p'],['g8','enemy','r']]);let k=run(partner,sp('zipline','g10','e10')).state;k=finishLap(k,'s');k=run(k,m('g9','g10')).state;k=finishLap(k,'s');assert.equal(fourIsCheck(k,'n'),false);refused(k,zip('g10','e10'));
});

test('destroy cannot expose own or previously safe partner king, and does not erase the attack map when sleeping',()=>{
 const own=pos('s','ffa',[['f2','own','n'],['h4','enemy','p'],['h8','enemy','r']]);assert.equal(fourIsCheck(own,'s'),false);refused(own,sp('artemis','f2','h4'));
 const parts=[['e8','own','n'],['g10','enemy','p'],['g8','enemy','r']];const team=pos('s','teams',parts);assert.equal(fourIsCheck(team,'n'),false);refused(team,sp('artemis','e8','g10'));
 const ffa=pos('s','ffa',parts);const h=run(ffa,sp('artemis','e8','g10')).state;assert.equal(fourIsCheck(h,'n'),true);
 const check=pos('s','ffa',[['g7','own','n'],['h8','enemy','r']]);assert.equal(fourIsCheck(check,'s'),true);refused(check,sp('sleep','g7','h8'));
});

test('Artémis destroys genuine en-passant victim identity and effects without a capture receipt',()=>{
 const g=createFourPosition({board:{...kings,i3:unit('s','n'),m5:unit('e','p')},mode:'ffa',topology:'cross',turn:'e',kits:{s:'ivara',n:'nyx'},experimentalKits:true,rapid:true});let h=run(g,m('m5','k5')).state;
 const id=h.board.k5.id;assert.equal(h.ep.e.pawnId,id);h=run(h,m('g14','g13')).state;h=run(h,m('a7','b7')).state;assert.equal(h.turn,'s');h.effects[id]={blind:{n:2}};h.statusBook=putStatus(h.statusBook,h,{pieceId:id,source:'n',kind:'noCapture',clock:'victim-end',duration:1,value:true});
 const out=run(h,sp('artemis','i3','k5'));assert.equal(out.state.ep.e,undefined);assert.equal(out.state.effects[id],undefined);assert.equal(out.state.statusBook[id],undefined);assert.ok(out.events.some(e=>e.kind==='destroy'));assert.ok(!out.events.some(e=>e.kind==='capture'));
});

for(const mode of modes)test(`${mode}: hostile or partner pawn occupies dynamic anchor but cannot use another Ivara's route`,()=>{
 let h=pos('s',mode,[['f4','e','p']]);h=run(h,sp('zipline','e4','e7')).state;h=run(h,m('f4','e4')).state;h=run(h,m('g14','g13')).state;h=run(h,m('a7','b7')).state;h=run(h,m('h1','h2')).state;assert.equal(h.turn,'e');assert.equal(h.board.e7,undefined);refused(h,zip('e4','e7'));
 let n=pos('s',mode,[['e8','n','p']]);n=run(n,sp('zipline','e4','e7')).state;n=run(n,m('n8','m8')).state;n=run(n,m('e8','e7')).state;n=run(n,m('a7','b7')).state;n=run(n,m('h1','h2')).state;n=run(n,m('m8','n8')).state;assert.equal(n.turn,'n');assert.equal(n.board.e4,undefined);refused(n,zip('e7','e4'));
});

test('Zipline reserves shared anchors until actual owner start, even after its second next turn ended',()=>{
 let h=pos('s','ffa',[],{kits:{e:'ivara'}});h=run(h,sp('zipline','e4','e7')).state;refused(h,sp('zipline','e4','e6'));h=finishLap(h,'s');h=run(h,m('h1','h2')).state;h=finishLap(h,'s');h=run(h,m('h2','h1')).state;
 assert.equal(h.turn,'e');assert.equal(h.turns.s,3);assert.equal(h.ziplinePairs.length,1);refused(h,sp('zipline','e4','e6'));
 h=finishLap(h,'s');assert.equal(h.ziplinePairs.length,0);h=run(h,m('h1','h2')).state;assert.ok(has(h,sp('zipline','e4','e6')));
});

test('Zipline ordinary-placement symmetry, T5 gate, cooldown and Mag advance lock',()=>{
 const g=pos('s','ffa');const a=run(g,sp('zipline','e4','e7')).state,b=run(g,sp('zipline','e7','e4')).state;assert.deepEqual(a,b);
 const locked=pos('s','ffa',[],{rapid:false});assert.equal(status(locked,'s','zipline').unlockWait,4);refused(locked,sp('zipline','e4','e7'));
 let h=pos('s','ffa',[['e3','own','p'],['d4','enemy','r'],['f4','enemy','n']],{kits:{e:'mag'}});h=run(h,sp('zipline','e4','e7')).state;h=finishLap(h,'s');h=run(h,m('e3','e4')).state;h=finishLap(h,'s');refused(h,zip('e4','e7'));
});
test('Artémis destruction bypasses pawn capture-only Parade but is not a capture itself',()=>{
 const g=pos('s','ffa',[['e4','own','p'],['f5','enemy','n']]);const id=g.board.f5.id;g.effects[id]={parade:{s:1}};refused(g,m('e4','f5'));const out=run(g,sp('artemis','e4','f5'));assert.equal(out.state.board.f5,undefined);assert.equal(out.state.board.e4.id,g.board.e4.id);assert.ok(out.events.some(e=>e.kind==='destroy'));assert.ok(!out.events.some(e=>e.kind==='capture'));assert.equal(out.state.effects[id],undefined);
});
test('Ivara explicit Sleep royal source exception, neither spell from immobilized source',()=>{
 const g=pos('s','ffa',[['e4','own','r'],['f5','enemy','p']]);g.effects[g.board.e4.id]={blind:{e:1}};refused(g,sp('sleep','e4','f5'));refused(g,sp('artemis','e4','f5'));
 const royal=pos('s','ffa',[['f6','enemy','n']],{extraBoard:{h1:undefined,d4:unit('s','k')}});assert.ok(has(royal,sp('sleep','d4','f6')));assert.ok(run(royal,sp('sleep','d4','f6')).state.effects[royal.board.f6.id].blind.s);refused(royal,sp('artemis','d4','f6'));
 const check=pos('s','ffa',[['f5','n','p']],{extraBoard:{h1:undefined,e4:unit('s','k')}});assert.equal(fourIsCheck(check,'s'),true);refused(check,sp('sleep','e4','f5'));
});
