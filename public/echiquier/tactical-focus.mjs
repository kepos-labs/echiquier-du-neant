// Text for the short board hint. Only compare the states already simulated by presentation.
import {boardMap,pinnedPawn} from './terrain.mjs?v=22.0';
import {EFFECT_LABELS} from './tactical-notes.mjs?v=22.0';

const cells=list=>list.join(', ');
const brotherName={sirius:'Sirius',orion:'Orion'};

export function tacticalFocus(g,next,a,before,after,markers,zones,statuses){
 if(a.kind==='normal')return '';
 const c=g.chess.turn(),side=next.team[c];
 const marked=kind=>markers.filter(m=>m.kind===kind).map(m=>m.square);
 const changed=kind=>zones.find(z=>z.kind===kind)?.squares||[];
 const landing=id=>after.get(id);
 switch(g.frames[c]){
  case 'mag':{
   const pos=boardMap(next.chess),old=boardMap(g.chess);
   const pinned=Object.keys(pos).filter(s=>pos[s].color!==c&&pinnedPawn(next,pos,s)&&
    !pinnedPawn(g,old,before.get(next.ids[s])));
   const moves=(a.moves||[]).filter(m=>landing(m.id)).map(m=>m.from+' → '+landing(m.id));
   if(pinned.length)return [...moves,'Polarité : avance bloquée en '+cells(pinned)].join(' · ');
   break;
  }
  case 'frost':{
   if(a.kind==='avalanche'){
    const roots=marked('root'),friends=roots.filter(s=>next.chess.get(s).color===c);
    const enemies=roots.filter(s=>next.chess.get(s).color!==c);
    const groups=[];
    const group=(label,squares)=>{const durations=new Map();for(const s of squares){const turns=statuses?.(next,s).find(x=>x.kind==='root')?.turns;const duration=Number.isInteger(turns)&&turns>0?`${turns} tour${turns===1?' personnel':'s personnels'}`:'';if(!durations.has(duration))durations.set(duration,[]);durations.get(duration).push(s);}for(const [duration,targets] of durations)groups.push(label+' : '+cells(targets)+(duration?' · '+duration:''));};
    group(EFFECT_LABELS.root+' alliée',friends);
    group(EFFECT_LABELS.root+' adverse',enemies);
    return groups.join(' · ');
   }
   const wall=changed('wall');
   if(wall.length)return 'Mur en '+cells(wall)+' · '+Math.ceil((next.terrain[wall[0]].until-next.ply)/2)+' tours';
   break;
  }
  case 'follie':{
   const reserved=marked('stored').filter(s=>next.offboard[g.ids[s]]?.type==='balloon');
   if(reserved.length)return (reserved.length===1?'Case réservée : ':'Cases réservées : ')+cells(reserved);
   if(a.kind==='balloonPop'){
    const returns=Object.values(g.offboard).filter(e=>e.type==='balloon'&&e.owner===c).map(e=>landing(e.id)).filter(Boolean);
    if(returns.length)return EFFECT_LABELS.return+' en '+cells(returns)+' · '+EFFECT_LABELS.bonus+' (éclatement)';
   }
   if(a.springRebound&&a.moves?.length&&landing(a.moves[0].id))return 'Tremplin en '+a.moves[0].to+' · Arrivée en '+landing(a.moves[0].id);
   break;
  }
  case 'grendel':{
   const count=Object.values(next.offboard).filter(e=>e.type==='belly'&&e.owner===c).length;
   if(a.kind==='feast'&&next.offboard[g.ids[a.to]]?.type==='belly')
    return 'Ventre '+count+'/2 · '+a.to+(next.ids[a.to]?' occupée':' libre')+' · Compteurs suspendus';
   if(a.kind==='nourish'){
    const targets=Object.keys(next.ids).filter(s=>next.fx[next.ids[s]]?.riposte>next.ply);
    const changes=targets.length?['Riposte en '+cells(targets)]:[];
    const old=g.slots[c],slots=next.slots[c];
    if(slots.feast.remaining&&slots.feast.readyAt<old.feast.readyAt)changes.push('Festin −'+(old.feast.readyAt-slots.feast.readyAt)+' t');
    if(slots.regurgitate.unlockAt<old.regurgitate.unlockAt)changes.push('Régurgitation T'+(slots.regurgitate.unlockAt+1));
    return changes.join(' · ');
   }
   if(a.kind==='regurgitate'){
    const dest=landing(a.bellyRelease?.id);
    if(dest||a.bellyDestroy)return 'Ventre '+count+'/2 · '+(dest?'Retour de la proie en '+dest:'Proie pion détruite');
   }
   break;
  }
  case 'hydroid':{
   if(a.kind==='tentacledeluge'){
    const drowned=(a.destroy||[]).filter(s=>!landing(g.ids[s]));
    const lines=[];
    if(drowned.length)lines.push('Pions détruits : '+cells(drowned));
    if(marked('root').length)lines.push(EFFECT_LABELS.root+' en '+cells(marked('root')));
    return lines.join(' · ');
   }
   if(a.kind==='tidalsurge'){
    const push=a.moves.find(m=>m.force&&landing(m.id));
    if(push){
     const s=landing(push.id),f=next.fx[push.id];
     const result=['Repousse '+push.from+' → '+s];
     if(g.fx[push.id]?.shield&&!f?.shield)result.push('Bouclier perdu');
     if(f?.floodSlow>next.turns[push.p.color])result.push(EFFECT_LABELS.floodSlow);
     return result.join(' · ');
    }
   }
   break;
  }
  case 'siriusorion':{
   const auto=a.moves?.find(m=>m.auto&&landing(m.id));
   const parts=[brotherName[side.activeBrother]+' actif',a.kind==='clash'?g.team[c].stars.length+' étoiles consommées':'Étoiles '+side.stars.length+'/4'];
   if(auto)parts.push('Pas auto '+auto.from+' → '+landing(auto.id));
   return parts.join(' · ');
  }
 }
 return '';
}
