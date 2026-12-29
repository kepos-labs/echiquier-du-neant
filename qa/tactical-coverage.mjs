import * as E from '../public/echiquier/engine.mjs';
import {actionPreview} from '../public/echiquier/presentation.mjs';
// Bounded, synthetic positions. This is a sample, not exhaustive coverage.
export const positions=[
 undefined,
 '7k/2p2r2/2n1p3/3p4/2R1P3/2N1B3/3P4/K7 w - - 0 1',
 '4k3/3p4/2n1b3/3p4/3R1P2/2N5/2P5/4K3 w - - 0 1'
];
export function sample(){
 return Object.keys(E.FRAMES).map(frame=>{
  const powers=new Map();
  for(const [position,fen] of positions.entries()){
   const g=E.newGame(frame,'volt',fen,{rapid:true,seed:9});
   for(const sp of E.FRAMES[frame].spells){
    const actions=E.spellActions(g,sp.id);
    // One representative per distinct source, capped to keep this quick.
    const action=actions[0];
    if(!action)continue;
    const p=actionPreview(g,{action,spellId:sp.id,to:action.to});
    const old=powers.get(sp.id)||{id:sp.id,seen:false,focus:false,random:false,legal:false};
    old.legal=true;
    if(!old.proof&&p?.summary)old.proof={position,from:action.from,to:action.to,summary:p.summary};
    old.seen ||= !!p?.summary;
    old.focus ||= !!p?.focus;
    old.random ||= !!action.koumeiRoll;
    if(p)old.preview=true;
    powers.set(sp.id,old);
   }
  }
  return {frame,passive:E.FRAMES[frame].desc,powers:E.FRAMES[frame].spells.map(sp=>({...sp,...(powers.get(sp.id)||{id:sp.id,seen:false,focus:false,random:false,legal:false})}))};
 });
}
