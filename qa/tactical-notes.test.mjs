import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {actionPreview} from '../public/echiquier/presentation.mjs';
const lab=(w,f)=>E.newGame(w,'volt',f+' 0 1',{rapid:true,seed:9});
function check(g,id,from,to,pattern){
 const a=E.spellActions(g,id,from).find(x=>x.to===to);assert.ok(a,id);
 const saved=E.snapshot(g),p=actionPreview(g,{action:a,spellId:id,to});
 assert.match(p.focus||p.summary,pattern);
 assert.deepEqual(E.snapshot(g),saved);
 return p;
}
{
 const g=lab('limbo','7k/8/8/3n4/3R4/8/8/K7 w - -');
 check(g,'banish','d5','d5',/Faille|rift/i);
}
{
 const g=E.newGame('jade','volt',undefined,{rapid:true,seed:9});
 check(g,'symphony','d2','b4',/Chant|Fureur|Grâce/);
}
{
 const g=lab('dante','7k/8/8/8/3P4/8/8/K7 w - -');
 check(g,'lightverse','d4','d4',/Verset|Clair/);
}
{
 const g=E.newGame('nova','volt',undefined,{rapid:true,seed:9});
 check(g,'antimatter','a2','a3',/Orbe/);
}
console.log('PASS H31 domain notes: Rift, Jade modes, Dante verses, Nova orb; pure previews');

{
 const g=E.newGame('koumei','volt',undefined,{rapid:true,seed:7});
 const a=E.spellActions(g,'kumihimo')[0],p=actionPreview(g,{action:a,spellId:'kumihimo'});
 assert.match(p.summary,/dés/);assert.equal(p.focus,undefined);
 assert.deepEqual(p.zones,[]);assert.deepEqual(p.markers,[]);
}
{
 const g=E.newGame('protea','volt',undefined,{rapid:true,seed:9});
 const a=E.spellActions(g,'anchor')[0],p=actionPreview(g,{action:a,spellId:'anchor'});
 assert.match(p.focus,/Cadence|Ancre/);
}

{
 const g=E.newGame('vauban','volt',undefined,{rapid:true,seed:9});
 const a=E.spellActions(g,'bastille')[0],p=actionPreview(g,{action:a,spellId:'bastille'});
 assert.match(p.focus,/Bastille/);
}
{
 const g=E.newGame('equinox','volt',undefined,{rapid:true,seed:9});
 const a=E.spellActions(g,'mend')[0],p=actionPreview(g,{action:a,spellId:'mend'});
 assert.match(p.focus,/Protection nocturne/);
}
{
 const g=E.newGame('mirage','volt',undefined,{rapid:true,seed:9});
 const a=E.spellActions(g,'prism')[0],p=actionPreview(g,{action:a,spellId:'prism'});
 assert.match(p.summary,/Clone|Dame/);
}

{
 const {readFileSync}=await import('node:fs');
 const evidence=JSON.parse(readFileSync(new URL('./tactical-test-evidence.json',import.meta.url),'utf8'));
 const frames=Object.entries(E.FRAMES);
 assert.equal(frames.length,67);
 for(const [id,frame] of frames){
  assert.ok(frame.desc?.length,id+' passive description');
  for(const sp of frame.spells)assert.ok(sp.desc?.length,id+':'+sp.id);
 }
 for(const [key,proof] of Object.entries(evidence)){
  assert.ok(proof.test&&proof.line>0&&proof.summary,key);
  if(proof.random)assert.match(proof.summary,/dés/);
 }
 console.log('PASS H31 descriptions and recorded test evidence');
}
