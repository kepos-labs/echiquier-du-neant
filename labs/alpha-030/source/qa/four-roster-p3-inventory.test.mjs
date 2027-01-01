import test from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_FILES,FOUR_STARTER_KITS,createFourPosition,newFourGame,fourCell,fourSquareAt,fourLegalActions} from '../public/echiquier/four-engine.mjs';
import {FRAMES,newGame,spellActions,playSpell} from '../public/echiquier/engine.mjs';
import {lessons} from '../public/echiquier/academy-p3.mjs';
import {inventoryP3} from '../tools/four-p3-inventory.mjs';
import {FOUR_P3_CANDIDATES,planLokiActions,planIvaraActions} from '../public/echiquier/four-kit-p3-candidates.mjs';
const modes=['ffa','teams'],index=c=>FOUR_SEATS.indexOf(c),next=c=>FOUR_SEATS[(index(c)+1)%4],opposite=c=>FOUR_SEATS[(index(c)+2)%4];
const at=(c,s)=>fourSquareAt(c,'defghijk'.indexOf(s[0]),Number(s.slice(1))-1),unit=(seat,type)=>({seat,type});
const kings={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
// Independent fixture geometry and eligibility for pure candidate contract checks.
// This context is not a native full-kit dispatcher and never simulates spell effects.
function context({unready=[],blinded=[],pinned=[]}={}){
 const status=['transposition','sleep','artemis'].map(id=>({id,remaining:unready.includes(id)?0:1,wait:0,unlockWait:0}));
 const coords=s=>[FOUR_FILES.indexOf(s[0]),Number(s.slice(1))];
 const offset=(s,dx,dy)=>{const [x,y]=coords(s),a=x+dx,b=y+dy;return a>=0&&a<14&&b>=1&&b<=14?FOUR_FILES[a]+b:null;};
 const rank=(c,s)=>{const [x,y]=coords(s);return [y,14-x,15-y,x+1][index(c)];};
 return {offset,DIAG:[[1,1],[1,-1],[-1,-1],[-1,1]],traversable:(g,s)=>['empty','piece','statue'].includes(fourCell(g,s)),enemy:(g,a,b)=>g.active.includes(a)&&g.active.includes(b)&&a!==b&&(g.mode==='ffa'||index(a)%2!==index(b)%2),powerStatus:()=>status,blinded:(g,p)=>blinded.includes(p.id),pawnLanding:(p,s)=>p.type!=='p'||rank(p.seat,s)>1&&rank(p.seat,s)<11,ownAdvanceLegal:(g,p,from,to)=>p.type!=='p'||!pinned.includes(p.id)||rank(p.seat,to)<=rank(p.seat,from)};
}
function pos(c,mode,parts,topology='cross'){
 return createFourPosition({board:{...kings,...Object.fromEntries(parts.map(([square,owner,type])=>[at(c,square),unit(owner==='own'?c:owner==='enemy'?next(c):owner==='opposite'?opposite(c):owner,type)]))},topology,mode,turn:c,rapid:true});
}
const seen=(plans,id,from,to,operation)=>plans.some(p=>p.intent.spellId===id&&p.intent.from===from&&p.intent.to===to&&(!operation||p.operation===operation));

test('P3 inventory: 24 exact kits, 72 power rules, 24 passive rules, all 120 actual 1v1 fixtures and 768 deferred native plans',()=>{
 const v=inventoryP3();assert.equal(v.counts.nativeFullKitsValidated,0);assert.equal(v.counts.fixtures1v1,120);assert.equal(v.counts.plannedNativeCases,768);
 for(const f of v.frames){assert.ok(f.evidence.every(e=>Object.keys(e.delta).length>0));assert.ok(f.rules.every(r=>r.nativePlan.length===8&&r.nativeStatus==='DEFERRED'&&r.adaptation.blocker.length>0));}
});
test('P3 candidate planners are NOT registered; current native engine rejects each incomplete kit in four rotations and both modes',()=>{
 const v=inventoryP3();for(const f of v.frames)for(const mode of modes)for(const seat of FOUR_SEATS){assert.equal(Object.hasOwn(FOUR_STARTER_KITS,f.id),false);assert.throws(()=>newFourGame({mode,firstSeat:seat,kits:{[seat]:f.id}}));}
 const g=newFourGame();assert.ok(!fourLegalActions(g).some(a=>a.kind==='spell'));
 for(const k of Object.values(FOUR_P3_CANDIDATES)){assert.equal(k.admissible,false);assert.ok(k.missing.length);for(const s of k.spells){const ref=FRAMES[k.id].spells.find(x=>x.id===s.id);assert.deepEqual([s.name,s.uses,s.cd,s.unlock],[ref.name,ref.uses,ref.cd,ref.unlock]);}}
});
test('1v1 evidence: Artémis is destruction (even shielded target, no grave) and Sleep supports royal/stunned source unlike conservative pilot',()=>{
 const step=lessons.find(x=>x.id==='ivara').steps.find(x=>x.id==='ivara-artemis'),g=step.createGame(),a=step.solution;
 g.fx[g.ids[a.to]]={shield:true,shieldUntil:g.ply+8,parade:4};assert.ok(playSpell(g,a.spellId,a.from,a.to));assert.ok(!g.chess.get(a.to));assert.deepEqual(g.grave,{w:[],b:[]});
 const royal=newGame('ivara','volt','7k/8/6p1/8/4K3/8/8/8 w - - 0 1',{rapid:true});assert.ok(spellActions(royal,'sleep','e4').some(x=>x.to==='g6'));
 const s=lessons.find(x=>x.id==='ivara').steps.find(x=>x.id==='ivara-sleep'),h=s.createGame();h.frozen[h.ids[s.solution.from]]={color:'w',until:1};assert.ok(spellActions(h,'sleep',s.solution.from).some(x=>x.to===s.solution.to));
});
for(const c of FOUR_SEATS)for(const mode of modes){
 test(`${c}/${mode}: candidate Loki swap across blocker, own only, pawn/immobilisation/charge gates`,()=>{
  const g=pos(c,mode,[['e4','own','r'],['g7','own','b'],['f5','enemy','n'],['f4','opposite','n'],['e2','own','p'],['e11','own','r']]);const from=at(c,'e4'),to=at(c,'g7'),pawn=at(c,'e2'),promo=at(c,'e11'),before=JSON.stringify(g);
  const actions=planLokiActions(g,c,context());assert.ok(seen(actions,'transposition',from,to,'swap'));assert.ok(seen(actions,'transposition',to,from,'swap'));assert.ok(!seen(actions,'transposition',from,at(c,'f4')));assert.ok(!seen(actions,'transposition',pawn,promo));
  assert.ok(actions.every(p=>p.intent.from!==p.intent.to&&g.board[p.intent.from].seat===c&&g.board[p.intent.to].seat===c&&g.board[p.intent.from].type!=='k'&&g.board[p.intent.to].type!=='k'));
  assert.ok(!seen(planLokiActions(g,c,context({blinded:[g.board[to].id]})),'transposition',from,to));assert.deepEqual(planLokiActions(g,c,context({unready:['transposition']})),[]);
  assert.ok(!seen(planLokiActions(g,c,context({pinned:[g.board[pawn].id]})),'transposition',pawn,from));assert.equal(JSON.stringify(g),before);
 });
 test(`${c}/${mode}: candidate Ivara clear diagonal, alliance/statue/major/range and distinct destroy op`,()=>{
  const g=pos(c,mode,[['e4','own','n'],['f5','enemy','p'],['g6','enemy','n'],['d5','opposite','b'],['f3',null,'n'],['g2','enemy','b'],['d3','enemy','r']]);const from=at(c,'e4'),target=at(c,'f5'),oppo=at(c,'d5'),rook=at(c,'d3'),before=JSON.stringify(g);const actions=planIvaraActions(g,c,context());
  for(const [id,op] of [['sleep','blind'],['artemis','destroy']]){assert.ok(seen(actions,id,from,target,op));assert.equal(seen(actions,id,from,oppo),mode==='ffa');assert.ok(!seen(actions,id,from,at(c,'g6')),'ray stops at first pawn');assert.ok(!seen(actions,id,from,at(c,'f3')),'statue not hostile');assert.ok(!seen(actions,id,from,at(c,'g2')),'statue blocks beyond');}
  assert.ok(seen(actions,'sleep',from,rook));assert.ok(!seen(actions,'artemis',from,rook));assert.ok(actions.every(a=>g.board[a.intent.from].type!=='k'&&g.board[a.intent.to].type!=='k'));
  assert.ok(!planIvaraActions(g,c,context({blinded:[g.board[from].id]})).some(a=>a.intent.from===from));assert.ok(!planIvaraActions(g,c,context({unready:['artemis']})).some(a=>a.intent.spellId==='artemis'));
  const far=pos(c,mode,[['e4','own','n'],['i8','enemy','p']]);assert.ok(!seen(planIvaraActions(far,c,context()),'sleep',from,at(c,'i8')));
  const hole=pos(c,mode,[['e7','own','r'],['h4','enemy','p']],'ring');assert.ok(!seen(planIvaraActions(hole,c,context()),'sleep',at(c,'e7'),at(c,'h4')));assert.equal(JSON.stringify(g),before);
 });
}
