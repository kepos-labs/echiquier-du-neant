import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,turn='s',kits={s:'baruuk',e:'nezha'},rapid=true,topology='cross'){return F.createFourPosition({board:Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}])),mode,topology,turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,rapid});}
const m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>F.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,intent){const before=JSON.stringify(g),out=F.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function until(g,turn){for(let j=0;j<4&&g.turn!==turn;j++){const a=F.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,turn);return g;}
const rows=(g,id,kind)=>g.statusBook?.[id]?.filter(r=>r.kind===kind)??[];
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`actual Fire Walker and Serene uses victim's fire immunity, not caster ${mode}/${i}`,()=>{
 const s=seat('s',i);let g=fixture(i,mode,{f5:['s','n'],f6:['e','n'],g6:['e','n']},'e');g.restraints[s]=0;g=act(g,sp(i,'firewalker','g6','i6')).state;g=until(g,s);
 assert.ok(g.fires[rot('g6',i)]&&g.fires[rot('h6',i)]);const out=act(g,sp(i,'serenestorm','f5','f6'));assert.equal(out.state.board[rot('h6',i)]?.id,'e:f6');assert.equal(rows(out.state,'e:f6','immobile').length,0);
 // A Nezha victim can also retreat through flames laid by a different Nezha.
 g=fixture(i,mode,{f5:['s','n'],f6:['w','n'],e6:['e','n']},'e',{s:'baruuk',e:'nezha',w:'nezha'});g.restraints[s]=0;g=act(g,sp(i,'firewalker','e6','c6')).state;g=until(g,s);const other=act(g,sp(i,'serenestorm','f5','f6'));assert.equal(other.state.board[rot('d6',i)]?.id,'w:f6');assert.equal(rows(other.state,'w:f6','immobile').length,0);
 // Same board with nonimmune victim: no landing in fire; genuine 2-turn freeze.
 g=fixture(i,mode,{f5:['s','n'],f6:['w','n'],e6:['e','n']},'e',{s:'baruuk',e:'nezha'});g.restraints[s]=0;g=act(g,sp(i,'firewalker','e6','c6')).state;g=until(g,s);const blocked=act(g,sp(i,'serenestorm','f5','f6'));assert.equal(blocked.state.board[rot('f6',i)]?.id,'w:f6');assert.equal(rows(blocked.state,'w:f6','immobile').length,1);
 // Selection is still caster-side terrain: Baruuk cannot see/reach past its own blocked fire line.
 g=fixture(i,mode,{f5:['s','n'],f7:['w','n'],f6:['e','n']},'e',{s:'baruuk',e:'nezha'});g.restraints[s]=0;g=act(g,sp(i,'firewalker','f6','h6')).state;g=until(g,s);assert.equal(has(g,sp(i,'serenestorm','f5','f6')),false);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Nyx pair purges actual Elude and Halo/Pact/Hysteria independently, no false resource or drawback removal ${mode}/${i}`,()=>{
 for(const [kit,spellId,from,to,kind] of [['nezha','halo','g6','g6','halo'],['harrow','pact','g6','g6','absoluteGuard'],['valkyr','hysteria','g7','g6','invulnerable']]){
  const s=seat('s',i),n=seat('n',i);let g=fixture(i,mode,{f5:['s','n'],[from]:['n','p'],e6:['w','r']},'s',{s:'baruuk',n:kit,w:'nyx'});
  g=act(g,sp(i,'elude','f5')).state;g=until(g,n);g=act(g,sp(i,spellId,from,to)).state;assert.ok(rows(g,'s:f5','elude').length&&rows(g,'n:'+from,kind).length);
  const out=act(g,sp(i,'bolts','f5','g6'));assert.equal(rows(out.state,'s:f5','elude').length,0);assert.equal(rows(out.state,'n:'+from,kind).length,0);assert.equal(out.state.restraints[s],3);assert.ok(!out.events.some(e=>e.kind==='resource'||e.kind==='capture'));if(kit==='harrow')assert.ok(rows(out.state,'n:'+from,'noCapture').length);
 }
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Serene cannot force even Nezha through actual Gara glass, Halo bounce leaves Retenue unchanged ${mode}/${i}`,()=>{
 const s=seat('s',i);for(const kit of ['nezha','classic']){let g=fixture(i,mode,{f5:['s','n'],f6:['e','n'],g5:['n','n']},'n',{s:'baruuk',e:kit,n:'gara'});g.restraints[s]=0;g=act(g,sp(i,'vitrify','g6','h5')).state;g=until(g,s);const out=act(g,sp(i,'serenestorm','f5','f6'));assert.equal(out.state.board[rot('f6',i)].id,'e:f6');assert.equal(rows(out.state,'e:f6','immobile').length,1);assert.equal(F.fourCell(out.state,rot('g6',i)),'glass');}
 let g=fixture(i,mode,{f5:['s','r'],f6:['e','n']},'e',{s:'baruuk',e:'nezha'});g=act(g,sp(i,'halo','f6')).state;g=until(g,s);const out=act(g,m(i,'f5','f6'));assert.equal(out.state.restraints[s],4);assert.ok(out.events.some(e=>e.effect==='haloConsumed'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='resource'));assert.ok(rows(out.state,'s:f5','immobile').length);
});
test('Native Baruuk/Nezha/Gara/Valkyr exact formation, 64 openings and 256 actual classical actions',()=>{
 const ids=['baruuk','nezha','gara','valkyr'];for(const topology of F.FOUR_TOPOLOGIES)for(const mode of F.FOUR_MODES)for(let i=0;i<4;i++){
  const kits=Object.fromEntries(F.FOUR_SEATS.map((c,j)=>[c,ids[(i+j)%4]])),firstSeat=F.FOUR_SEATS[i];let g=F.newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.deepEqual(g.kits,kits);assert.deepEqual(g.restraints,Object.fromEntries(F.FOUR_SEATS.filter(c=>kits[c]==='baruuk').map(c=>[c,4])));assert.deepEqual(g.fires,{});assert.deepEqual(g.glassWalls,[]);assert.ok(F.FOUR_SEATS.every(c=>!F.fourIsCheck(g,c)));
  for(let turn=0;turn<4;turn++){const a=F.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);assert.equal(g.result,null);
 }
});
