import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}), kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const r=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,kit,pieces,turn='s'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).map(([s,p])=>[r(s,i),{...p,seat:seat(p.seat,i)}])), mode,topology:'cross',turn:seat(turn,i),kits:{[seat('s',i)]:kit,[seat('e',i)]:'lavos',[seat('n',i)]:'lavos',[seat('w',i)]:'classic'},experimentalKits:true,rapid:true});}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),B=seat('e',i),N=seat('n',i),sp=(spellId,from,to=from,target)=>({kind:'spell',spellId,from:R(from),to:R(to),...(target?{target:R(target)}:{})}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)});
 test(mode+' '+i+' Gyre Coil anchoring LOS stops after hostile alchemy, target on tile legal',()=>{
  let g=fixture(i,mode,'gyre',{e3:u('s','r'),f5:u('e','n')});const coil=sp('coil','e5','f5');assert.ok(has(g,coil));
  g.alchemical[R('e4')]={owner:B,expiresAt:2};const before=JSON.stringify(g);
  assert.equal(has(g,coil),false,'hostile intermediate tile blocks anchor ray');
  assert.equal(E.applyFourAction(g,coil).ok,false);assert.equal(JSON.stringify(g),before);
  g.alchemical[R('e4')].owner=N;assert.equal(has(g,coil),mode==='teams');
  delete g.alchemical[R('e4')];g.alchemical[R('e5')]={owner:B,expiresAt:2};const out=act(g,coil);assert.equal(out.state.board[R('e5')].seat,B);assert.ok(out.state.alchemical[R('e5')]);
 });
 test(mode+' '+i+' real Lavos Vial -> Voruna airborne Raksh/Ulfrun ignore intermediate stop and may land on stop',()=>{
  let g=fixture(i,mode,'voruna',{e3:u('s','n'),e4:u('e','n'),f5:u('e','p')},'e');
  g=act(g,sp('vial','e4','e6')).state;g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;assert.equal(g.turn,S);
  assert.ok(g.alchemical[R('e4')]&&g.alchemical[R('e5')]);
  for(const id of ['raksh','ulfrun']){
   const a=sp(id,'e3','e5','f5'),out=act(g,a),h=out.state;
   assert.equal(h.board[R('e5')].id,g.board[R('e3')].id);assert.deepEqual(h.alchemical,g.alchemical);
   assert.equal(h.board[R('f5')]?.seat,id==='raksh'?B:undefined);
  }
  const rotor=fixture(i,mode,'gyre',{e3:u('s','n'),e5:u('e','p')});rotor.alchemical[R('e4')]={owner:B,expiresAt:2};assert.ok(has(rotor,sp('rotor','e5')));
 });
}
