import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}), kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const r=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,kits,pieces,turn='s'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[r(s,i),{...p,seat:seat(p.seat,i)}])), mode,topology:'cross',turn:seat(turn,i),kits:Object.fromEntries(E.FOUR_SEATS.map((s,j)=>[seat(s,i),kits[j]])),experimentalKits:true,rapid:true});}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),B=seat('e',i),N=seat('n',i),W=seat('w',i),sp=(spellId,from,to=from,target)=>({kind:'spell',spellId,from:R(from),to:R(to),...(target?{target:R(target)}:{})}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)});
 test(mode+' '+i+' actual Moisson/alchemy/blessed/fire reserve mutually with no accidental mutation',()=>{
  let g=fixture(i,mode,['sevagoth','lavos','oberon','nezha'],{f3:u('s','n'),e4:u('e','n'),g5:u('w','n')});
  g=act(g,sp('reap','e5')).state;assert.ok(g.reaps[R('e5')]);assert.ok(!has(g,sp('vial','e4','e6')));
  g=act(g,sp('vial','e4','g4')).state;assert.ok(g.alchemical[R('e4')]&&g.alchemical[R('f4')]);
  assert.ok(!has(g,sp('hallowed','f5'))&&!has(g,sp('hallowed','f4')));
  g=act(g,sp('hallowed','g6')).state;assert.equal(g.blessedZones.length,3);
  assert.ok(!has(g,sp('firewalker','g5','g7')));
  g=act(g,m('a7','a8')).state;assert.equal(g.turn,S);
  assert.ok(g.reaps[R('e5')]);for(const x of ['e4','f4','f6','g6','h6'])assert.ok(!has(g,sp('reap',x)),x);
 });
 test(mode+' '+i+' Cathode real arrival triggers hostile Reap, Coil forced does not trigger on third seat',()=>{
  let g=fixture(i,mode,['sevagoth','gyre','classic','classic'],{f3:u('s','n'),e4:u('e','n')});
  g=act(g,sp('reap','e5')).state;const out=act(g,sp('cathode','e4','e5'));
  assert.equal(out.state.reaps[R('e5')],undefined);assert.equal(rows(out.state,R('e5'),'noCapture').length,1);assert.equal(rows(out.state,R('e5'),'cathode').length,1);
  if(mode==='ffa'){
   g=fixture(i,mode,['sevagoth','gyre','classic','classic'],{f3:u('s','n'),e4:u('e','n'),f5:u('w','p')});
   g=act(g,sp('reap','e5')).state;const forced=act(g,sp('coil','e5','f5'));assert.equal(forced.state.board[R('e5')].seat,W);assert.ok(forced.state.reaps[R('e5')]);assert.ok(!forced.events.some(e=>e.kind==='reap-triggered'));
  }
 });
 test(mode+' '+i+' Gyre marked knight taking mobile Shadow never refund/arc; mark persists; no souls',()=>{
  let g=fixture(i,mode,['gyre','sevagoth','classic','classic'],{k5:u('s','n'),m8:u('e','p')});
  g.powerSlots[S].coil.remaining=1;g=act(g,sp('cathode','k5','k6')).state;g=act(g,sp('summonshadow','m7')).state;
  g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;
  const out=act(g,m('k6','m7'));assert.equal(out.state.board[R('m7')].seat,S);assert.equal(out.state.powerSlots[S].coil.remaining,1);assert.equal(rows(out.state,R('m7'),'cathode').length,1);
  assert.equal(rows(out.state,R('m8'),'noCapture').length,0);assert.equal(out.state.souls[B],0);assert.ok(out.events.some(e=>e.kind==='token-captured'));
 });
 test(mode+' '+i+' Voruna cannot target Shadow with Raksh or Ulfrun but ordinary capture is legal and no souls',()=>{
  let g=fixture(i,mode,['voruna','sevagoth','classic','classic'],{k6:u('s','n')},'e');
  g=act(g,sp('summonshadow','m7')).state;g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;
  assert.ok(!E.fourLegalActions(g).some(x=>['raksh','ulfrun'].includes(x.spellId)&&x.target===R('m7')));
  const out=act(g,m('k6','m7'));assert.equal(out.state.souls[B],0);assert.ok(out.events.some(e=>e.kind==='token-captured'));
 });
 test(mode+' '+i+' Renewal only purges eligible hostile malus, leaves unrelated guard and dynamic aura',()=>{
  let g=fixture(i,mode,['oberon','sevagoth','ash','classic'],{e4:u('s','r'),g6:u('e','n')});
  g=act(g,sp('hallowed','e5')).state;g=act(g,sp('gloom','g6')).state;
  g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;
  const id=g.board[R('e4')].id,put=(kind,value,source=B)=>{g.statusBook=putStatus(g.statusBook,g,{pieceId:id,source,kind,clock:'victim-end',duration:2,value});};
  put('noCapture',true);put('vampire',true);put('typedGuard',['p'],S);
  const out=act(g,m('e4','e5')),h=out.state;assert.equal(rows(h,R('e5'),'noCapture').length,0);assert.equal(rows(h,R('e5'),'vampire').length,0);assert.equal(rows(h,R('e5'),'typedGuard').length,1);
  assert.ok(h.gloom[h.board[R('g6')].id]);assert.ok(out.events.some(e=>e.effect==='renewal'));
 });
}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),B=seat('e',i),N=seat('n',i),W=seat('w',i),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from:R(from),to:R(to)}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)});
 test(mode+' '+i+' actual Chroma bonus into hostile Moisson never consumes trap or turn',()=>{
  let g=fixture(i,mode,['chroma','sevagoth','ash','lavos'],{e4:u('s','n'),e6:u('e','r')});
  g=act(g,sp('thorns','e4')).state;g=act(g,sp('reap','f4')).state;g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;
  const a={kind:'bonus',bonusId:'thornstep',from:R('e4'),to:R('f4')},out=act(g,a),h=out.state;
  assert.equal(h.turn,S);assert.equal(h.ply,g.ply);assert.ok(h.reaps[R('f4')]);assert.equal(rows(h,R('f4'),'noCapture').length,0);
  assert.ok(!out.events.some(e=>e.kind==='reap-triggered'));
 });
 test(mode+' '+i+' first safe Gloom expiry then alchemy deferred prevents newly checking another sovereign',()=>{
  let g=fixture(i,mode,['sevagoth','ash','lavos','classic'],{g5:u('s','p'),h5:u('w','r')});
  const p=g.board[R('g5')];g.gloom[p.id]={owner:S,expiresAt:0};g.alchemical[R('h3')]={owner:N,expiresAt:0};g.ready=false;
  const out=E.settleFourTurn(g);assert.equal(out.state.gloom[p.id],undefined);assert.equal(E.fourIsCheck(out.state,S),false);assert.ok(out.state.alchemical[R('h3')]);
  g=act(out.state,m('g5','g6')).state;const next=act(g,m('n8','n9'));
  assert.ok(next.events.some(e=>e.kind==='alchemical-expiry-deferred'&&e.square===R('h3')));
  assert.equal(E.fourIsCheck(next.state,S),false);
 });
 test(mode+' '+i+' canonical alchemy arrival before farther Moisson never triggers farther mark',()=>{
  let g=fixture(i,mode,['sevagoth','classic','lavos','classic'],{f4:u('s','n'),e5:u('n','n'),e3:u('w','r')});
  g=act(g,sp('reap','e6')).state;g=act(g,m('n8','n9')).state;g=act(g,sp('vial','e5','g5')).state;
  assert.ok(!has(g,m('e3','e6')));const out=act(g,m('e3','e5'));assert.ok(out.state.reaps[R('e6')]);assert.ok(!out.events.some(e=>e.kind==='reap-triggered'));assert.equal(out.state.board[R('e5')].seat,W);
 });
}
