// Local 1v1 queue. The arbiter supplies an optional synchronous duel admission.
import {randomUUID} from 'node:crypto';
const FORMATS=new Set(['unlimited','15+10','5+3']);
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys.slice().sort().join(',');
const invalid=code=>Object.assign(Error(code),{code});
const fail=code=>{throw invalid(code)};
const compatible=(a,b)=>a.mode===b.mode&&a.format===b.format;
const validSession=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{16,128}$/.test(s);
const validAction=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{8,80}$/.test(s);
export function createUnrankedQueue({now=Date.now,id=randomUUID,queueTtl=120000,reservationTtl=30000,readyTtl=60000,maxSessions=256,maxReceipts=64,openDuel=()=>null}={}){
 if(typeof now!=='function'||typeof id!=='function'||typeof openDuel!=='function'||![queueTtl,reservationTtl,readyTtl,maxSessions,maxReceipts].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Invalid local queue options');
 const sessions=new Map(),pairs=new Map();let sequence=0,lastNow=0;
 function time(){const n=now();if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid clock');lastNow=Math.max(lastNow,n);return lastNow;}
 function validate(session,body,type){if(!validSession(session))fail('BAD_SESSION');if(!exact(body,type==='join'?['actionId','mode','format']:type==='cancel'?['actionId','ticketId']:['actionId','pairId'])||!validAction(body.actionId)||type==='join'&&(body.mode!=='1v1'||!FORMATS.has(body.format))||type==='cancel'&&!validAction(body.ticketId)||type==='confirm'&&!validAction(body.pairId))fail('BAD_REQUEST');}
 function queued(){return [...sessions.entries()].filter(([,s])=>s.ticket&&!s.ticket.pairId).sort((a,b)=>a[1].ticket.order-b[1].ticket.order);}
 function pairWaiting(t){const waiting=queued();while(waiting.length){const [a,sa]=waiting.shift(),i=waiting.findIndex(([,s])=>compatible(sa.ticket,s.ticket));if(i<0)continue;const [b,sb]=waiting.splice(i,1)[0],pairId=id();const pair={id:pairId,members:[a,b],confirmed:new Set(),status:'reserved',deadline:t+reservationTtl};sa.ticket.pairId=pairId;sb.ticket.pairId=pairId;pairs.set(pairId,pair);}}
 function dissolve(pair,t,keep){pairs.delete(pair.id);for(const member of pair.members){const s=sessions.get(member);if(!s?.ticket||s.ticket.pairId!==pair.id)continue;if(keep(member)&&s.ticket.deadline>t)s.ticket.pairId=null;else s.ticket=null;}}
 function sweep(t){for(const pair of pairs.values())if(pair.deadline<=t)dissolve(pair,t,member=>pair.status==='reserved'&&pair.confirmed.has(member));for(const s of sessions.values())if(s.ticket&&!s.ticket.pairId&&s.ticket.deadline<=t)s.ticket=null;pairWaiting(t);}
 function view(session,t){const ticket=sessions.get(session)?.ticket;if(!ticket)return {status:'idle'};const base={mode:ticket.mode,format:ticket.format,ticketId:ticket.id};if(!ticket.pairId)return {...base,status:'queued',position:1+queued().filter(([,s])=>compatible(s.ticket,ticket)&&s.ticket.order<ticket.order).length,expiresInMs:ticket.deadline-t};const p=pairs.get(ticket.pairId);return {...base,status:p.status,pairId:p.id,confirmed:p.confirmed.has(session),partnerConfirmed:p.members.some(x=>x!==session&&p.confirmed.has(x)),expiresInMs:p.deadline-t,...(p.admissions?{duel:{...p.admissions[p.members.indexOf(session)]}}:{})};}
 function get(session){if(!validSession(session))fail('BAD_SESSION');const t=time();sweep(t);return view(session,t);}
 function act(session,body,type){validate(session,body,type);const t=time();sweep(t);let s=sessions.get(session);const fp=type==='join'?`${type}:${body.mode}:${body.format}`:`${type}:${type==='cancel'?body.ticketId:body.pairId}`;
  if(s?.receipts.has(body.actionId)){if(s.receipts.get(body.actionId)!==fp)fail('ACTION_ID_CONFLICT');return view(session,t);}
  if(!s){if(type!=='join')fail('NO_TICKET');if(sessions.size>=maxSessions)fail('SESSION_CAPACITY');s={ticket:null,receipts:new Map()};sessions.set(session,s);}
  // Reserve one terminal cancellation even after quota; another join is then impossible.
  if(s.receipts.size>=maxReceipts&&type!=='cancel')fail('ACTION_QUOTA');
  if(type==='join'){if(s.ticket)fail('ACTIVE_TICKET');s.ticket={id:id(),mode:body.mode,format:body.format,order:++sequence,deadline:t+queueTtl,pairId:null};}
  else{if(!s.ticket)fail('NO_TICKET');const p=s.ticket.pairId?pairs.get(s.ticket.pairId):null;
   if(type==='cancel'){if(body.ticketId!==s.ticket.id)fail('STALE_TICKET');if(p?.status==='ready')fail('MATCH_READY');if(p)dissolve(p,t,m=>m!==session);else s.ticket=null;}
   else{if(!p||p.id!==body.pairId)fail('STALE_RESERVATION');if(p.status!=='reserved')fail('NOT_RESERVED');if(p.confirmed.has(session))fail('ALREADY_CONFIRMED');
    if(p.confirmed.size===p.members.length-1){
     // Persist both seats before accepting the last confirmation. A failure leaves it retryable.
     p.admissions=openDuel(s.ticket.format);
     p.status='ready';
     p.deadline=t+readyTtl;
    }
    p.confirmed.add(session);}
  }
  s.receipts.set(body.actionId,fp);sweep(t);return view(session,t);
 }
 return Object.freeze({get,join:(s,b)=>act(s,b,'join'),cancel:(s,b)=>act(s,b,'cancel'),confirm:(s,b)=>act(s,b,'confirm')});
}
