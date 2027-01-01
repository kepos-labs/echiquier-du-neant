// Bounded deterministic local performance/replay lab. No production service.
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import * as E from '../public/echiquier/four-engine.mjs';
const unit=(seat,type)=>({seat,type});
export function denseFixture(engine,topology='cross'){
 const holes=new Set(engine.FOUR_MAPS[topology].holes),anchor=holes.has('h7')?'e7':'h7';
 const board={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k'),[anchor]:unit('s','n')};let i=0;
 for(let x=4;x<=10;x++)for(let y=4;y<=10;y++){const s=String.fromCharCode(97+x)+y;if(!board[s]&&!holes.has(s))board[s]=unit(['e','n','w'][i++%3],'p');}
 return {board,topology,turn:'s',kits:{s:'nyx'},experimentalKits:true,rapid:true};
}
const badIntents=[{},null,{kind:'spell',spellId:'bolts',from:'h1',to:'h1'},{kind:'move',from:'h1',to:'h1'},{kind:'spell',spellId:'chaos',from:'h1',to:'h1',operation:'forged'},{kind:'spell',spellId:'fake',from:'h1',to:'h1'}];
export function digestReplay(engine){
 const h=createHash('sha256');let steps=0;
 for(const topology of engine.FOUR_TOPOLOGIES){
  const g=engine.createFourPosition(denseFixture(engine,topology)),a=engine.fourLegalActions(g),action=a.find(x=>x.spellId==='bolts');
  if(!action)throw Error('Missing stress action '+topology);h.update(JSON.stringify([g,a,engine.applyFourAction(g,action),badIntents.map(intent=>engine.applyFourAction(g,intent))]));
 }
 for(const topology of engine.FOUR_TOPOLOGIES)for(const mode of engine.FOUR_MODES)for(const firstSeat of engine.FOUR_SEATS){
  const r=engine.FOUR_SEATS.indexOf(firstSeat),kits=Object.fromEntries(engine.FOUR_SEATS.map((c,i)=>[c,['nyx','mag','volt','excalibur'][(i+r)%4]]));
  let g=engine.newFourGame({topology,mode,firstSeat,kits,experimentalKits:true,rapid:true});h.update(JSON.stringify(g));
  for(let i=0;i<4&&!engine.fourOutcome(g);i++){
   const legal=engine.fourLegalActions(g),spells=legal.filter(a=>a.kind==='spell'),intents=spells.length?spells:legal;
   h.update(JSON.stringify([legal,engine.fourPowerStatus(g),badIntents.map(intent=>engine.applyFourAction(g,intent))]));
   const result=engine.applyFourAction(g,intents[(i+r)%intents.length]);if(!result.ok)throw Error('Replay refused');h.update(JSON.stringify(result));g=result.state;steps++;
  }
 }
 return {sha256:h.digest('hex'),steps};
}
const percentile=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.ceil(q*a.length)-1)];
export function benchmark(engine,{samples=7,warmup=2}={}){
 const result=[];
 for(const topology of engine.FOUR_TOPOLOGIES){
  const input=denseFixture(engine,topology),create=[],legal=[],apply=[],before=createHash('sha256');let count=0,spells=0;
  for(let i=0;i<samples+warmup;i++){
   const t0=performance.now(),g=engine.createFourPosition(input),t1=performance.now(),actions=engine.fourLegalActions(g),t2=performance.now(),action=actions.find(a=>a.spellId==='bolts'),out=engine.applyFourAction(g,action),t3=performance.now();
   if(!out.ok)throw Error('Benchmark refused');count=actions.length;spells=actions.filter(a=>a.spellId==='bolts').length;
   if(i>=warmup){create.push(t1-t0);legal.push(t2-t1);apply.push(t3-t2);}
   if(i===warmup)before.update(JSON.stringify([g,actions,out]));
  }
  const pair=a=>({p50:+percentile(a,.5).toFixed(2),p95:+percentile(a,.95).toFixed(2)});
  result.push({topology,pieces:Object.keys(input.board).length,legal:count,bolts:spells,createMs:pair(create),enumerateMs:pair(legal),applyMs:pair(apply),sha256:before.digest('hex')});
 }
 return result;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const samples=Number(process.argv.find(a=>a.startsWith('--samples='))?.split('=')[1]??7);if(!Number.isInteger(samples)||samples<1||samples>30)throw Error('samples 1..30');
 if(process.argv.includes('--digest-only'))console.log(JSON.stringify(digestReplay(E)));else console.log(JSON.stringify({version:E.FOUR_ENGINE_VERSION,samples,rows:benchmark(E,{samples})},null,2));
}
