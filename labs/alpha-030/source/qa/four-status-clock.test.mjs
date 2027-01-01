import test from 'node:test';
import assert from 'node:assert/strict';
import {newFourGame,FOUR_SEATS} from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt,expireStatuses,statusKey,dropStatusSeat,rangeFor,canCaptureByStatus} from '../public/echiquier/four-status.mjs';
const g0=()=>newFourGame({topology:'cross',mode:'ffa'});
const p=(g,c,type='p')=>Object.values(g.board).find(x=>x.seat===c&&x.type===type);
const step=(g,c)=>{const h=structuredClone(g);h.turns[c]++;return h;};
function grant(book,g,target,source,kind,{clock='victim-end',duration=1,value=true}={}){
 return putStatus(book,g,{pieceId:target.id,source,kind,clock,duration,value});
}
test('victim-end effects are separate and last until that victim completes its own turn, not a third camp',()=>{
 const g=g0(),v=p(g,'e');let b=grant({},g,v,'s','noCapture');b=grant(b,g,v,'w','noCapture',{duration:2});
 assert.equal(statusAt(b,g,v.id,'noCapture').length,2);
 const b2=expireStatuses(b,step(g,'s'),'end','s');assert.deepEqual(b2,b);
 const e1=step(g,'e');const b3=expireStatuses(b2,e1,'end','e');assert.deepEqual(statusAt(b3,e1,v.id,'noCapture').map(x=>x.source),['w']);
 assert.deepEqual(expireStatuses(b3,step(e1,'e'),'end','e'),{});
});
test('source-start expiration survives caster commit and two other seats; expires before caster next action',()=>{
 const g=g0(),v=p(g,'s');let b=grant({},g,v,'s','guard',{clock:'source-start',duration:1,value:['p','n','b']});
 const s1=step(g,'s');b=expireStatuses(b,s1,'end','s');assert.equal(statusAt(b,s1,v.id,'guard').length,1);
 b=expireStatuses(b,step(s1,'e'),'start','e');assert.equal(statusAt(b,s1,v.id,'guard').length,1);
 assert.deepEqual(expireStatuses(b,s1,'start','s'),{});
});
test('range and capture statuses compose conservatively; removing a source preserves another',()=>{
 const g=g0(),v=p(g,'n','r');let b=grant({},g,v,'s','rangeCap',{duration:2,value:2});
 b=grant(b,g,v,'e','rangeReduction',{duration:1,value:1});b=grant(b,g,v,'w','noCapture');
 assert.equal(rangeFor(b,g,v.id,13),2);assert.equal(canCaptureByStatus(b,g,v.id),false);
 b=dropStatusSeat(b,g,'s');assert.equal(rangeFor(b,g,v.id,13),12);assert.equal(canCaptureByStatus(b,g,v.id),false);
 b=dropStatusSeat(b,g,'n');assert.deepEqual(b,{});
});
test('relative repetition key includes source/victim clock semantics and value, not monotonic timestamps',()=>{
 const g=g0(),v=p(g,'e');let b=grant({},g,v,'s','rangeCap',{duration:2,value:2});
 let h=step(g,'s');assert.deepEqual(statusKey(b,g),statusKey(b,h));
 const v1=step(g,'e');assert.notDeepEqual(statusKey(b,g),statusKey(b,v1));
 const other=grant({},g,v,'s','rangeCap',{duration:2,value:3});assert.notDeepEqual(statusKey(b,g),statusKey(other,g));
 const owner=grant({},g,v,'s','rangeCap',{clock:'source-start',duration:2,value:2});assert.notDeepEqual(statusKey(b,g),statusKey(owner,g));
});
test('unknown status, missing piece, invalid source/clock/value and invalid guards are denied',()=>{
 const g=g0(),v=p(g,'e');for(const opts of [{kind:'magic'},{source:'x'},{pieceId:'absent'},{duration:0},{clock:'global'},{kind:'rangeCap',value:0},{kind:'guard',value:['k']}]){
  assert.throws(()=>putStatus({},g,{pieceId:v.id,source:'s',kind:'noCapture',clock:'victim-end',duration:1,value:true,...opts}));
 }
});
test('status follows stable piece identity after forced relocation and refuses deleted or neutral targets',()=>{
 const g=g0(),v=p(g,'e');const square=Object.keys(g.board).find(s=>g.board[s].id===v.id);
 const original=grant({},g,v,'s','immobile'),before=JSON.stringify(original);const moved=structuredClone(g);delete moved.board[square];moved.board.g6={...v,moved:true};
 assert.equal(statusAt(original,moved,v.id,'immobile').length,1);assert.equal(JSON.stringify(original),before);assert.notDeepEqual(statusKey(original,moved),statusKey(original,g));
 delete moved.board.g6;assert.deepEqual(expireStatuses(original,moved,'end','s'),{});
 const neutral=structuredClone(g);neutral.board[square].seat=null;assert.deepEqual(expireStatuses(original,neutral,'start','s'),{});
});