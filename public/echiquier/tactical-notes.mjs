import {immolationActive} from './terrain.mjs?v=21.0';
// Interpret observed transitions only. The caller excludes random actions before simulation.
// Shared terminology for the Inspector, previews and tactical focus.
export const EFFECT_LABELS=Object.freeze({
 root:'Immobilisation',silence:'Capture interdite',abilitiesDisabled:'Pouvoirs bloqués',
 shield:'Bouclier absorbant',slow:'Portée limitée à 1 case',nyxRange:'Portée réduite d’une case',
 darkVerse:'Portée limitée à 2 cases (Verset sombre)',floodSlow:'Portée réduite d’une case (eau)',
 teamSlow:'Portée réduite d’une case',teamDisarm:'Portée limitée à 2 cases (Dame, Tour, Fou)',
 bonus:'Action gratuite',storage:'Stockage',return:'Retour'
});
const statusNames={shield:EFFECT_LABELS.shield,silence:EFFECT_LABELS.silence,petrified:'Pétrification',
 slow:EFFECT_LABELS.slow,floodSlow:EFFECT_LABELS.floodSlow,mark:'Marque',ink:'Encre',
 givre:'Givre',crystalUntil:'Cristal',radiationUntil:'Radiation',aegisUntil:'Égide',
 defy:'Défi',chromaEffigy:'Effigie',aqualames:'Aqualames',dynarGuard:'Voile de Dynar',
 ammoUntil:'Ravitaillement',cyteMark:'Repérage',riposte:'Riposte',anchor:'Ancre',
 sonar:'Sonar',gloom:'Sombre',guard:'Garde',triumph:'Triomphe'};
const cells=list=>list.join(', ');
const labels={
 jadeSong:'Chant',lastVerse:'Verset',activeBrother:'Frère actif',stars:'Étoiles',
 cadenceReady:'Cadence gratuite',cadenceCount:'Cadence',restraint:'Retenue',
 souls:'Âmes',pages:'Pages',sulfur:'Soufre',ice:'Glace',shards:'Éclats',lizzie:'Lizzie',
 adaptKind:'Adaptation',merulinaDissipated:'Méruline dissipée',venariPending:'Retour de Venari',
 laikaPending:'Retour de Laika',decompositionUsed:'Décomposition utilisée',
 solarFile:'Ligne solaire',solarUntil:'Fin du signal solaire',speed:'Vitesse',
 slow:EFFECT_LABELS.teamSlow,blessing:'Bénédiction',nightShield:'Protection nocturne',
 abilitiesDisabled:EFFECT_LABELS.abilitiesDisabled,ampliCenter:'Centre Ampli',ampliUntil:'Fin Ampli',
 peaceId:'Cible de Tranquillité',lastActionWasMove:'Contre-Temps',evadeUsed:'Esquive utilisée'
};
const names={grace:'Grâce',fury:'Fureur',light:'Clair',dark:'Sombre',sirius:'Sirius',orion:'Orion',
 p:'Pion',n:'Cavalier',b:'Fou',r:'Tour',q:'Dame',sentient:'Conculyste',demon:'Démon',laika:'Laika'};
const personalClocks=new Set(['venariPending','laikaPending','solarUntil','speed','slow','abilitiesDisabled']);
const clocks=new Set(['venariPending','laikaPending','solarUntil','speed','slow','blessing','nightShield','abilitiesDisabled','ampliUntil']);
function describe(k,v,g,c){
 if(v==null)return 'terminé';
 if(k==='stars')return v.length+'/4';
 if(clocks.has(k)){
  const personal=personalClocks.has(k);
  const remaining=v-(personal?g.turns[c]:g.ply);
  if(remaining<=0)return 'terminé';
  const unit=personal?(remaining===1?'tour personnel':'tours personnels'):(remaining===1?'demi-coup':'demi-coups');
  return 'encore '+remaining+' '+unit;
 }
 if(typeof v==='boolean')return v?'oui':'non';
 if(Array.isArray(v))return String(v.length);
 return names[v]||String(v);
}
export function extendedTacticalFocus(g,next,a,before,after,markers,zones,terrainToken){
 if(a.kind==='normal'||a.koumeiRoll)return '';
 const side=g.chess.turn(),result=[];
 if(g.frames[side]==='zephyr'){
  const seam=(a.moves||[]).some(m=>{
   const path=[m.from,...(m.path||[m.to])];
   return path.some((s,i)=>i&&/^[a-h][1-8]$/.test(s)&&/^[a-h][1-8]$/.test(path[i-1])&&Math.abs(s.charCodeAt(0)-path[i-1].charCodeAt(0))===7);
  });
  if(seam)result.push('Couture a/h franchie');
 }
 for(const c of ['w','b']){
  const old=g.team[c],now=next.team[c];
  for(const [k,label] of Object.entries(labels)){
   if(JSON.stringify(old[k])===JSON.stringify(now[k])||now[k]===undefined)continue;
   const value=k==='peaceId'?after.get(now[k]):now[k];
   if(value===undefined)continue;
   result.push((c===side?'':'Adversaire · ')+label+' : '+describe(k,value,next,c));
  }
 }
 if(a.kind==='banish'||a.kind==='cataclysm'){
  const rift=[];
  for(const [id,s] of after)if(next.fx[id]?.rift>next.ply&&!(g.fx[id]?.rift>g.ply))rift.push(s);
  if(rift.length)result.unshift('Entrée dans la Faille : '+rift.join(', '));
 }
 // Report only terrain that changed. Keep the short hint bounded.
 for(const z of zones){const groups=new Map();for(const s of z.squares){const label=z.kind==='amp'?'Zone Ampli':terrainToken(next.terrain[s],next.ply)?.label||'Terrain';if(!groups.has(label))groups.set(label,[]);groups.get(label).push(s);}for(const [label,squares] of groups)result.push(label+' en '+cells(squares));}
 const changes=new Map();
 function add(label,s){
  if(!changes.has(label))changes.set(label,new Set());
  changes.get(label).add(s);
 }
 const clock=(k,p,state)=>['silence','petrified','slow','floodSlow'].includes(k)?state.turns[p.color]:state.ply;
 const active=(f,k,p,state)=>k==='shield'?!!f.shield:
  k==='anchor'?!!f.anchor&&f.anchorUntil>state.turns[p.color]:f[k]>clock(k,p,state);
 for(const [id,s] of after){
  const p=next.chess.get(s),oldSquare=before.get(id),oldPiece=oldSquare&&g.chess.get(oldSquare);
  if(!p||!oldPiece)continue;
  const old=g.fx[id]||{},now=next.fx[id]||{};
  for(const [k,label] of Object.entries(statusNames)){
   const control=['silence','slow','nyxRange','darkVerse','floodSlow','aegisUntil'].includes(k);
   const was=active(old,k,oldPiece,g)&&!(control&&immolationActive(g,oldSquare,oldPiece)),is=active(now,k,p,next)&&!(control&&immolationActive(next,s,p));
   if(was===is)continue;
   add((is?'Début : ':'Fin : ')+label,s);
  }

 }
 for(const [label,squares] of changes)result.push(label+' en '+cells([...squares]));
 for(const [s,tile] of Object.entries(g.terrain)){
  if(!next.terrain[s])result.push('Fin : '+(terrainToken(tile,g.ply)?.label||'Terrain')+' en '+s);
 }
 for(const [id,e] of Object.entries(next.offboard)){
  if(!g.offboard[id])result.push(EFFECT_LABELS.storage+' : '+(e.type==='belly'?'Ventre':'Ballon')+' en '+e.square);
 }
 for(const [id,e] of Object.entries(g.offboard)){
  if(!next.offboard[id]&&after.has(id))result.push(EFFECT_LABELS.return+' en '+after.get(id));
 }

 const roots=markers.filter(m=>m.kind==='root').map(m=>m.square);
 if(roots.length)result.push(EFFECT_LABELS.root+' en '+roots.join(', '));
 if(a.bonus&&result.length)result.push(EFFECT_LABELS.bonus);
 return result.slice(0,3).join(' · ');
}
