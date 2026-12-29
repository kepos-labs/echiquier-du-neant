// Observe real casts in existing deterministic rule tests without changing their state.
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';

const root=pathToFileURL(process.cwd()+'/').href;
const engine=root+'public/echiquier/engine.mjs';
const presentation=root+'public/echiquier/presentation.mjs';
const evidence=new Map();
globalThis.__tacticalObserve=(frame,id,from,to,action,preview)=>{
 if(!action||!preview?.summary)return;
 const key=frame+':'+id;
 if(evidence.has(key))return;
 const match=new Error().stack.match(/qa[\\/](?:wave\d+|special|engine|terrain|audit|review09|full-roster-interactions)\.test\.mjs:(\d+):(\d+)/);
 if(!match)return;
 evidence.set(key,{test:match[0].replace(/:\d+:\d+$/,''),line:Number(match[1]),from,to,
  summary:preview.summary,focus:preview.focus||'',random:!!action.koumeiRoll});
};
registerHooks({resolve(spec,ctx,next){
 const r=next(spec,ctx);
 if(r.url===engine&&ctx.parentURL?.startsWith(root+'qa/')){
  const source=[
   'import * as E from '+JSON.stringify(engine+'?observer-original')+';',
   'import {actionPreview} from '+JSON.stringify(presentation)+';',
   'export * from '+JSON.stringify(engine+'?observer-original')+';',
   `export function playSpell(g,id,from,to=from){
     const frame=g.frames[g.chess.turn()],action=E.spellActions(g,id,from).find(a=>a.to===to);
     if(action){
      const preview=actionPreview(g,{action,spellId:id,to});
      const ok=E.playSpell(g,id,from,to);
      if(ok)globalThis.__tacticalObserve(frame,id,from,to,action,preview);
      return ok;
     }
     return E.playSpell(g,id,from,to);
   }`
  ].join('\n');
  return {url:'data:text/javascript;base64,'+Buffer.from(source).toString('base64'),shortCircuit:true};
 }
 return r;
}});
const files=fs.readdirSync('qa').filter(f=>/^(wave\d+|special|engine|terrain|audit|review09|full-roster-interactions)\.test\.mjs$/.test(f)).sort();
const log=console.log;
console.log=()=>{};
try{for(const f of files)await import(root+'qa/'+f);}
finally{console.log=log;}
process.stdout.write(JSON.stringify(Object.fromEntries(evidence)));
