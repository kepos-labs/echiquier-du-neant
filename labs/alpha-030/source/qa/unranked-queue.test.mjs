import test from 'node:test';import assert from 'node:assert/strict';
import {createUnrankedQueue} from '../server/unranked-queue.mjs';
function fixture(opts={}){let now=1000,n=0;const q=createUnrankedQueue({now:()=>now,id:()=>`fixture-${++n}`, ...opts});const session=x=>'synthetic-session-'+x;let aid=0;const action=()=>`action-${String(++aid).padStart(4,'0')}`;return {q,session,action,advance(ms){now+=ms},join(x,format='unlimited',a=action()){return q.join(session(x),{actionId:a,mode:'1v1',format})},get:x=>q.get(session(x)),cancel(x,a=action(),ticketId=q.get(session(x)).ticketId){return q.cancel(session(x),{actionId:a,ticketId})},confirm(x,a=action(),pairId=q.get(session(x)).pairId){return q.confirm(session(x),{actionId:a,pairId})}}}
const rejects=(fn,code)=>assert.throws(fn,e=>e.code===code);
test('compatible 1v1 formats pair FIFO; no opponent identity and no session paired twice',()=>{
 const f=fixture();assert.equal(f.join('a','5+3').status,'queued');assert.equal(f.join('b','15+10').status,'queued');assert.equal(f.get('a').position,1);
 const c=f.join('c','5+3');assert.equal(c.status,'reserved');assert.equal(f.get('a').pairId,c.pairId);assert.equal(f.get('b').status,'queued');
 const d=f.join('d','5+3');assert.equal(d.status,'queued');const e=f.join('e','5+3');assert.equal(e.pairId,f.get('d').pairId);assert.notEqual(e.pairId,c.pairId);
 assert.equal(JSON.stringify(c).includes(f.session('a')),false);assert.equal(JSON.stringify(f.get('a')).includes(f.session('c')),false);
 rejects(()=>f.join('a','unlimited'),'ACTIVE_TICKET');rejects(()=>f.q.join(f.session('x'),{actionId:f.action(),mode:'2v2',format:'5+3'}),'BAD_REQUEST');rejects(()=>f.join('x','mmr'),'BAD_REQUEST');
});
test('cancelled reservation returns partner at original FIFO place and stale action never pairs twice',()=>{
 const f=fixture(),a=f.action();f.join('a','5+3',a);f.join('b','5+3');const old=f.get('a').pairId;f.join('c','5+3');const cancelId=f.action(),cancelTicket=f.get('b').ticketId;assert.equal(f.cancel('b',cancelId,cancelTicket).status,'idle');
 assert.equal(f.get('a').status,'reserved');assert.equal(f.get('a').pairId,f.get('c').pairId);assert.notEqual(f.get('a').pairId,old);assert.equal(f.cancel('b',cancelId,cancelTicket).status,'idle');
 assert.equal(f.join('a','5+3',a).pairId,f.get('c').pairId);rejects(()=>f.join('a','15+10',a),'ACTION_ID_CONFLICT');
 f.join('d','15+10');assert.equal(f.cancel('d').status,'idle');assert.equal(f.get('d').status,'idle');
});
test('reservation requires two confirmations; reconnect snapshot exact; handoff expires without live room',()=>{
 const f=fixture();f.join('a');f.join('b');const r=f.get('a'),once=f.action();assert.equal(f.confirm('a',once).confirmed,true);assert.equal(f.get('b').confirmed,false);assert.equal(f.get('b').partnerConfirmed,true);
 assert.equal(f.confirm('a',once).status,'reserved');const b=f.confirm('b');assert.equal(b.status,'ready');assert.equal(f.get('a').status,'ready');assert.equal(f.get('a').pairId,r.pairId);
 assert.equal('roomCode' in b,false);rejects(()=>f.cancel('a'),'MATCH_READY');rejects(()=>f.join('b'),'ACTIVE_TICKET');f.advance(60000);assert.equal(f.get('a').status,'idle');assert.equal(f.get('b').status,'idle');assert.equal(f.confirm('a',once,r.pairId).status,'idle');
});
test('exact queue and reservation expiry, no-show does not repeatedly rematch',()=>{
 const f=fixture();const old=f.action();f.join('q','15+10',old);f.advance(120000);assert.equal(f.get('q').status,'idle');assert.equal(f.join('q','15+10',old).status,'idle');
 f.join('a');f.join('b');f.confirm('a');f.join('c');f.advance(30000);assert.equal(f.get('b').status,'idle');assert.equal(f.get('a').status,'reserved');assert.equal(f.get('a').pairId,f.get('c').pairId);
 f.advance(30000);assert.equal(f.get('a').status,'idle');assert.equal(f.get('c').status,'idle');
});
test('bounded synthetic sessions and accepted receipt history reject rather than silently evict',()=>{
 const f=fixture({maxSessions:2,maxReceipts:2});f.join('a');f.cancel('a');rejects(()=>f.join('a'),'ACTION_QUOTA');f.join('b');rejects(()=>f.join('c'),'SESSION_CAPACITY');assert.equal(f.get('b').status,'queued');
});
test('receipt budget never traps a queued or reserved participant from cancelling',()=>{
 const f=fixture({maxReceipts:1});f.join('a');f.join('b');assert.equal(f.get('a').status,'reserved');assert.equal(f.cancel('a').status,'idle');assert.equal(f.get('b').status,'queued');rejects(()=>f.join('a'),'ACTION_QUOTA');assert.equal(f.cancel('b').status,'idle');
});
test('delayed confirmation and cancellation cannot mutate a new reservation or a new ticket',()=>{
 const f=fixture();f.join('a');f.join('b');const old=f.get('a');f.join('c');f.cancel('b');const newer=f.get('a');assert.notEqual(newer.pairId,old.pairId);
 rejects(()=>f.q.confirm(f.session('a'),{actionId:f.action(),pairId:old.pairId}),'STALE_RESERVATION');assert.equal(f.get('a').confirmed,false);
 f.cancel('a');f.join('a','15+10');rejects(()=>f.q.cancel(f.session('a'),{actionId:f.action(),ticketId:old.ticketId}),'STALE_TICKET');assert.equal(f.get('a').status,'queued');
});

test('an arbiter failure leaves the second confirmation retryable without publishing a partial duel',()=>{
 let attempts=0;
 const f=fixture({openDuel:format=>{
  assert.equal(format,'5+3');
  if(++attempts===1)throw Object.assign(Error('arbiter unavailable'),{code:'DUEL_UNAVAILABLE'});
  return [{seat:'w'},{seat:'b'}];
 }});
 f.join('a','5+3');f.join('b','5+3');
 f.confirm('a');
 const confirmation=f.action(),pairId=f.get('b').pairId;
 rejects(()=>f.confirm('b',confirmation,pairId),'DUEL_UNAVAILABLE');
 assert.equal(f.get('a').partnerConfirmed,false);
 assert.equal(f.get('b').confirmed,false);
 assert.equal(f.get('b').duel,undefined);
 assert.deepEqual(f.confirm('b',confirmation,pairId).duel,{seat:'b'});
 assert.deepEqual(f.confirm('b',confirmation,pairId).duel,{seat:'b'});
 assert.deepEqual(f.get('a').duel,{seat:'w'});
 assert.equal(attempts,2);
});
