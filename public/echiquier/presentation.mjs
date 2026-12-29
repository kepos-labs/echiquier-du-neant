import {extendedTacticalFocus,EFFECT_LABELS} from './tactical-notes.mjs?v=22.0';
import {tacticalFocus} from './tactical-focus.mjs?v=22.0';
// Read-only presentation adapters. Legal actions are evaluated by engine.mjs, never by the renderer.
import {stunnedAt,info,FRAMES,classifyFrame,simulateLegalOption} from './engine.mjs?v=22.0';
import {reach,boardMap,attacked,other,kingInCheck,pieceKind,specialLimit,SQ,cheb,terrainPseudoMoves,immolationActive,defyCaptureBlocked} from './terrain.mjs?v=22.0';
const square=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);
export const xy=s=>[s.charCodeAt(0)-97,8-Number(s[1])];
const active=(value,clock)=>Number(value)>clock;
export const duration=(until,ply)=>until==null?null:Math.max(1,Math.ceil((until-ply)/2));
// Labels and semantic shapes encode effect classes independently of energy color.
const tiles={
 wall:['wall','▥','Mur de glace','Bloque les déplacements et les lignes des deux camps.'],
 glass:['wall','▥','Mur de verre','Bloque les déplacements et les lignes des deux camps.'],
 anvil:['wall','▥','Enclume de papier','Mur bloquant ; sa disparition peut immobiliser un pion adverse voisin.'],
 pillar:['wall','▥','Pilier Chyrinka','Mur bloquant ; peut irradier les ennemis adjacents.'],
 mine:['trap','✦','Mine entravante','Arrête la première pièce adverse qui entre ou traverse.'],
 web:['trap','✦','Toile','Arrête et immobilise la première pièce adverse non royale touchée, hors Tisseuse.'],
 alchemical:['trap','✦','Case alchimique','Arrête les pièces adverses qui entrent ou traversent.'],
 threadSlow:['thread-slow','⊘','Fil d’Entrave','Interdit la capture à la première pièce adverse non royale qui entre ou traverse ; ne stoppe pas son trajet.'],
 threadStasis:['thread-stasis','⊓','Fil de Stase','Immobilise la première pièce adverse non royale qui termine son coup dessus.'],
 threadBarrage:['thread-barrage','⛔','Fil de Barrage','STOP : intercepte et immobilise la première pièce adverse non royale qui entre ou traverse.'],
 ice:['slide','»','Case gelée','Une pièce non immunisée qui s’y arrête peut glisser d’une case dans son sens de déplacement ; les Cavaliers ne glissent pas.'],
 spring:['slide','»','Tremplin d’encre','Une pièce alliée peut rebondir de 1 à 2 cases libres dans la même direction.'],
 fire:['hazard','▲','Feu','Empêche l’occupation et la traversée sauf immunité au feu (Ember, Nezha, Temple, Démons et feu allié d’Uriel).'],
 noStop:['hazard','⊘','Éventail de grenades','Les adversaires peuvent traverser, mais ne peuvent pas terminer leur mouvement sur la case.'],
 flood:['hazard','≈','Case inondée','Les adversaires non royaux qui y arrivent (même par déplacement forcé) perdent leurs protections et subissent une portée réduite au prochain tour personnel, sauf Cavaliers et assimilés pour la portée. Hydroid ignore ces malus.'],
 corrosion:['hazard','⊘','Corrosion','Seuls les pions adverses ne peuvent pas terminer leur déplacement ici, sauf immunité.'],
 portal:['portal','↔','Trou de ver','Une pièce qui termine son coup ici rejoint l’autre portail si la sortie permet son arrivée.'],
 zipline:['portal','↔','Tyrolienne','Un pion allié peut rejoindre l’autre extrémité sans capture.'],
 orb:['mark','●','Orbe d’antimatière','Peut être déplacé par une action gratuite au tour prévu.'],
 photon:['mark','⊕','Frappe à photons','À l’expiration, vise le pion adverse resté sur cette case.'],
 blackhole:['zone','◉','Ergosphère','Attire les ennemis non royaux adjacents lors des activations prévues.'],
 bastille:['zone','▧','Bastille','Interdit l’accès des pièces adverses à la zone.'],
 infested:['zone','▧','Voracité','Les pions alliés sur la zone contrôlent aussi la case droit devant.'],
 cage:['zone','▧','Cage de Strangledôme','Ne permet pas aux pièces adverses de franchir la frontière de la cage, sauf exception.'],
 haste:['zone','»','Réservoir de Hâte','Augmente la portée de déplacement sans capture de l’allié qui y commence son tour, selon son type.'],
 vitality:['zone','⛨','Réservoir de Vitalité','Protège les alliés qui y séjournent contre les captures de pions adverses.'],
 reap:['zone','⊘','Moisson','La première pièce adverse non royale qui s’y arrête ne peut plus capturer au prochain tour concerné.'],
 blessed:['zone','▧','Sol béni','Protège les alliés présents contre certains contrôles et les déplacements forcés adverses.'],
 lightwell:['zone','▧','Sanctuaire de lumière','Zone de protection évolutive contre les captures par pions.'],
 jadeWell:['zone','▧','Puits de lumière','Purge les malus des alliés et les protections des ennemis qui s’y arrêtent.']
};
export function terrainToken(tile,ply){if(!tile)return null;const key=tile.kind==='thread'?({slow:'threadSlow',stasis:'threadStasis',barrage:'threadBarrage'})[tile.mode]:tile.kind==='reservoir'?tile.mode:tile.kind;const [kind,icon,label,rule]=tiles[key]||['zone','◇','Terrain','Consulter le pouvoir qui a créé cet effet.'];return {kind,icon,label,rule,owner:tile.owner,turns:duration(tile.until,ply),exit:tile.exit};}
export function terrainTokens(g,s){return [terrainToken(g.terrain[s],g.ply),g.corrosion?.[s]?.until>g.ply?terrainToken({...g.corrosion[s],kind:'corrosion'},g.ply):null].filter(Boolean);}
const statusRule={root:'Ne peut pas se déplacer durant son immobilisation ; conserve normalement les cases qu’elle attaque.',disarm:'Ne peut pas capturer pendant cet effet, sauf immunité ; conserve sa carte d’attaques.',range:'La portée est limitée à un maximum ou réduite (minimum 1 pour une réduction) ; les cases attaquées peuvent changer selon le type et les immunités.',rift:'Les captures ne traversent pas les plans de la Faille ; la case reste occupée.',stone:'Immobilisée et incapturable ; bloque les lignes mais n’attaque plus.',absorb:'La prochaine capture classique peut être annulée, sauf contournement de protection.',absolute:'Protégée contre les captures ordinaires pendant l’effet, sous réserve des exceptions du moteur.',conditional:'Protégée contre certaines catégories de capture ; consulter le pouvoir correspondant.',smoke:'Seules les captures depuis une case adjacente sont permises.',expose:'Exposée : certaines protections de capture peuvent être contournées.',mark:'Marque active ; consulter le pouvoir qui l’a appliquée.'};
export function geometryInfo(g,s){const p=g.chess.get(s);if(!p)return null;const kind=pieceKind(g,s,p),f=g.fx[g.ids[s]]||{};if(f.razor>g.ply)return reach(g,s,p,2)>=2?'Ailes rasoirs : mouvements de Cavalier et Roi.':'Ailes rasoirs : mouvements de Roi (saut de Cavalier bloqué par la portée).';const special=['sentient','demon','merulina','seraph','weaver'].includes(kind);if(special||['twin','sirius','orion'].includes(kind)){const caps=special?[specialLimit(kind,1,0),specialLimit(kind,1,1)]:kind==='twin'?[3,2]:kind==='sirius'?[1,7]:[4,1];return 'Portée orthogonale : '+reach(g,s,p,caps[0])+' · diagonale : '+reach(g,s,p,caps[1])+' cases (trajectoire libre).';}if(['q','r','b'].includes(kind)){const limit=reach(g,s,p);return limit<7?'Portée maximale : '+limit+' cases sur ses lignes.':'Déplacement sur ses lignes libres.';}if(['n','venari','shadow','laika'].includes(kind))return 'Déplacement de Cavalier (saut).';if(kind==='golem')return 'Déplacement d’une case, comme le Roi, sans être royal.';return null;}
export function pieceKindLabel(kind){return ({p:'Pion',n:'Cavalier',b:'Fou',r:'Tour',q:'Dame',k:'Roi',sentient:'Conculyste',demon:'Démon',merulina:'Méruline',seraph:'Séraphin',weaver:'Tisseuse',twin:'Jumeau',sirius:'Sirius',orion:'Orion',laika:'Laika',venari:'Venari',golem:'Golem',shadow:'Ombre',clone:'Clone',decoy:'Leurre',molt:'Mue',prism:'Prisme',mallet:'Maillet',turret:'Tourelle',mushroom_amanite:'Amanite',mushroom_dawn:'Bonnet de l’Aube',oversphere:'Oversphère',effigy:'Autoportrait'})[kind]||'Invocation';}
export function pieceLabel(g,s){const p=g.chess.get(s);return p?pieceKindLabel(pieceKind(g,s,p)):'case vide';}
const clocks={petrified:'turn',silence:'turn',slow:'turn',nyxRange:'turn',darkVerse:'turn',floodSlow:'turn'};
const statusRegistry=[
 ['petrified','stone','▦','Pétrification'],['rift','rift','◇','Faille'],['shield','absorb','⬡',EFFECT_LABELS.shield],['eclipse','absolute','◎','Éclipse'],['defy','absolute','◎','Défi'],['aegisUntil','absolute','◎','Égide'],['smoke','smoke','◌','Camouflage'],['parade','conditional','⛨','Parade'],['guard','conditional','⛨','Garde'],['triumph','conditional','⛨','Triomphe'],['kinetic','conditional','⛨','Blindage'],['wellGuard','conditional','⛨','Puits de vie'],['omamori','conditional','⛨','Omamori'],['frontGuard','conditional','⛨','Miroir frontal'],['pillageHeavy','conditional','⛨','Pillage'],['dynarGuard','conditional','⛨','Voile de Dynar'],['splinter','conditional','⛨','Tempête d’éclats'],['elude','conditional','⛨','Esquive'],['silence','disarm','⊘',EFFECT_LABELS.silence],['slow','range','⇥',EFFECT_LABELS.slow],['nyxRange','range','⇥',EFFECT_LABELS.nyxRange],['darkVerse','range','⇥',EFFECT_LABELS.darkVerse],['floodSlow','range','⇥',EFFECT_LABELS.floodSlow],['sonar','expose','⊕','Sonar'],['radiationUntil','expose','⊕','Radiation'],['crystalUntil','expose','⊕','Cristal'],['givre','mark','●','Givre'],['ink','mark','●','Encre'],['sulfurMark','mark','●','Soufre'],['cyteMark','mark','●','Repérage'],['curseUntil','mark','●','Malédiction'],['laikaLinkUntil','mark','●','Lien de Laika'],['talons','mark','●','Serres'],['thrall','mark','●','Servitude'],['vampire','mark','●','Vampire d’énergie'],['trap','mark','●','Piège'],['ammoUntil','mark','●','Ravitaillement'],['cathodeUntil','mark','●','Grâce cathodique']];
export function pieceStatuses(g,s){const p=g.chess.get(s);if(!p)return [];const f=g.fx[g.ids[s]]||{},out=[],immolated=immolationActive(g,s,p);if(immolated)out.push({kind:"mark",icon:"♨",label:"Immolation",turns:null,rule:"Produit 1 Flamme à la fin de ton tour. Ignore immobilisation, capture interdite, réduction de portée et déplacement forcé adverse ; reste capturable."});if(stunnedAt(g,s)&&!f.token)out.push({kind:'root',icon:'⊓',label:EFFECT_LABELS.root,turns:g.frozen[g.ids[s]]?g.frozen[g.ids[s]].until-g.turns[p.color]:null});
 for(const [key,kind,icon,label] of statusRegistry){if(immolated&&(kind==="disarm"||kind==="range"||key==="aegisUntil"))continue;let clock=clocks[key]==='turn'?g.turns[p.color]:key==='parade'?g.turns[p.color==='w'?'b':'w']:g.ply;if(key==='shield'?f.shield:active(f[key],clock))out.push({kind,icon,label,turns:key==='shield'?duration(f.shieldUntil,g.ply):clocks[key]==='turn'||key==='parade'?f[key]-clock:duration(f[key],clock)});}
 if(active(f.razor,g.ply))out.push({kind:'mark',icon:'↗',label:'Ailes rasoirs',turns:duration(f.razor,g.ply),rule:"Forme transformée : mouvements de Cavalier et Roi à la place de ceux de la Dame, sauf limites de portée. Les purges de protection ne terminent pas la transformation."});
 if(active(f.razorGuardUntil,g.ply))out.push({kind:'conditional',icon:'◇',label:'Garde anti-pions (Ailes rasoirs)',turns:duration(f.razorGuardUntil,g.ply),rule:"Empêche les captures par pions, sauf contournement de protection. Peut être purgée sans terminer la transformation."});
 if(f.defySilenceAt>g.ply)out.push({kind:'mark',icon:'◷',label:'Défi : capture interdite à venir',turns:duration(f.defySilenceAt,g.ply),rule:'Le Jumeau pourra se déplacer, mais ne pourra pas capturer pendant le tour immédiatement après sa protection.'});
 if(defyCaptureBlocked(g,s)&&!immolated&&!(f.silence>g.turns[p.color]))out.push({kind:'disarm',icon:'⊘',label:EFFECT_LABELS.silence,turns:1});
 if(active(f.aqualames,g.ply))out.push({kind:'mark',icon:'≈',label:'Aqualames',turns:duration(f.aqualames,g.ply),rule:'Aura active jusqu’à la fin du tour adverse. Un ennemi non royal qui y termine son coup sur une case voisine orthogonale ne peut pas capturer à son prochain tour, sauf immunité.'});
 if(f.spores)out.push({kind:'mark',icon:'●',label:'Spores',count:f.spores});return out.map(f=>({...f,rule:f.rule??statusRule[f.kind]}));}
// Called only after the current legal options have rejected the selection.
export function refusalHint(g,s,from=null,spell=null,step=false){
 const side=g.chess.turn();
 if(spell){
  if(step)return s+' : choix indisponible à cette étape. Suis les cases éclairées.';
  // A source is not the eventual destination. Attraction is the only rule
  // diagnosed here, and its own-pawn exclusion does not depend on a roll.
  if(spell==='pull'&&g.frames[side]==='mag'){
   const source=from??s,pawn=square(source)?g.chess.get(source):null;
   const slot=info(g,FRAMES.mag.spells[0]);
   if(pawn?.type==='p'&&pawn.color===side&&slot?.remaining&&!slot.wait&&!slot.lockedShop&&!slot.disabled)
    return source+' : Attraction cible un pion adverse, pas ton pion.';
  }
  return s+' : cible indisponible pour ce pouvoir. Choisis une case éclairée.';
 }
 const p=g.chess.get(s);
 if(p?.color===side){
  const f=g.fx[g.ids[s]]||{};
  if(f.brother&&g.team[side].activeBrother!==f.brother)return s+' : ce frère est inactif.';
  if(!f.token&&stunnedAt(g,s))return s+' : pièce immobilisée.';
  return s+' : aucun coup classique disponible pour cette pièce.';
 }
 if(!from)return s+(p?' : pièce adverse. Choisis une de tes pièces.':' : case vide. Choisis une de tes pièces.');
 const hint=from+' → '+s+' : coup indisponible.',pos=boardMap(g.chess),check=kingInCheck(g,pos,side);
 if(check)return hint+' Ton Roi est en échec.';
 // Only prove check on uncomplicated starter positions, with no pending
 // terrain/status transitions that could invalidate a board-only diagnosis.
 // The motor remains authoritative; complex positions keep the generic hint.
 const plain=Object.values(g.frames).every(id=>['mag','volt','excalibur'].includes(id))&&
  ![g.terrain,g.corrosion,g.offboard,g.frozen,g.team.w,g.team.b].some(x=>Object.keys(x||{}).length)&&
  !g.stun&&Object.values(g.fx).every(f=>Object.keys(f||{}).every(k=>k==='hasMoved'));
 const mover=pos[from];
 if(plain&&mover?.color===side&&square(s)&&!pos[s]){
  // Same attack predicate and transit square as terrainPseudoMoves' roque
  // gate. Check rights, rook, empty route and moved flags before explaining it.
  const rank=side==='w'?'1':'8',east=s==='g'+rank,west=s==='c'+rank;
  if(mover.type==='k'&&from==='e'+rank&&(east||west)){
   const transit=(east?'f':'d')+rank,rook=(east?'h':'a')+rank,right=side==='w'?(east?'K':'Q'):(east?'k':'q');
   const path=(east?['f','g']:['d','c','b']).map(file=>file+rank);
   if(g.chess.fen({forceEnpassantSquare:true}).split(' ')[2].includes(right)&&
      pos[rook]?.type==='r'&&pos[rook].color===side&&!g.fx[g.ids[from]]?.hasMoved&&!g.fx[g.ids[rook]]?.hasMoved&&
      path.every(cell=>!pos[cell])){
    const cross={...pos,[transit]:mover};delete cross[from];
    if(attacked(g,cross,transit,other(side)))return hint+' Roque impossible : la case traversée '+transit+' est attaquée.';
   }
  }else if(['r','b','q','n'].includes(mover.type)&&
    terrainPseudoMoves(g,from,s=>stunnedAt(g,s)).some(m=>m.from===from&&m.to===s&&m.flags==='n')){
   const next={...pos,[s]:mover};delete next[from];
   if(kingInCheck(g,next,side))return hint+' Ce déplacement exposerait ton Roi à un échec.';
  }
 }
 return hint+' Choisis une case éclairée.';
}


// Compare by identity so pushed pieces and their effects follow their actual landing.
function describePreview(g,next,before,after,zones,a){
 const details=[],actor=g.chess.turn();
 const clockLabel=(until,turns)=>Number.isFinite(until)&&until>next.ply&&turns!=null?`${turns} tour${turns===1?'':'s'} (encore ${until-next.ply} demi-coup${until-next.ply===1?'':'s'})`:'';
 const interception={effigy:'Autoportrait détruit',merulina:'Méruline devient Cavalier',shield:'Bouclier brisé : capture absorbée',halo:'Halo brisé : capture absorbée',evade:'Esquive'};
 if(interception[a.captureResolution])details.push(interception[a.captureResolution]);
 for(const [id,s] of before){
  const to=after.get(id);
  if(!to){
   const store=next.offboard[id]?.type;
   const label=store?EFFECT_LABELS.storage+' : '+(store==='belly'?'Ventre':'Ballon'):(a.captures||[]).some(p=>p.id===id)?'Capture':'Retrait';
   details.push(label+' en '+s);
  }else if(to!==s)details.push(pieceLabel(g,s)+' '+s+' → '+to);
 }
 const changes=new Map();
 function group(label,s){
  if(!changes.has(label))changes.set(label,new Set());
  changes.get(label).add(s);
 }
 for(const [id,s] of after){
  const old=before.get(id);
  if(!old){
   const revived=a.kind==='inferno'&&g.grave[actor].some(p=>p.id===id);
   const expires=a.kind==='mallet'&&next.fx[id]?.token==='mallet'?next.fx[id].expires:null;
   const clock=clockLabel(expires,duration(expires,next.ply));
   details.push((revived?'Ressuscite : ':'')+pieceLabel(next,s)+' en '+s+(clock?' · '+clock:''));
  }
  if(old&&g.fx[id]===undefined&&next.fx[id]===undefined&&!g.frozen[id]&&!next.frozen[id]&&!immolationActive(g,old)&&!immolationActive(next,s))continue;
  const previous=new Set(old?pieceStatuses(g,old).map(x=>x.label):[]);
  const current=new Set(pieceStatuses(next,s).map(x=>x.label));
  for(const label of current)if(!previous.has(label))group(label,s);
  for(const label of previous)if(!current.has(label))group('Fin : '+label,s);
 }
 for(const zone of zones){
  if(zone.kind==='amp'){const until=next.team[actor].ampliUntil;details.push('Zone Ampli : '+zone.squares.length+' cases · '+clockLabel(until,duration(until,next.ply)));continue;}
  for(const s of zone.squares){const tile=next.terrain[s],token=terrainToken(tile,next.ply);if(!token)continue;const clock=['ice','cage'].includes(tile.kind)?clockLabel(tile.until,token.turns):'';group(token.label+(clock?' · '+clock:''),s);}
 }
 for(const s of Object.keys(g.terrain))if(!next.terrain[s])group('Fin : '+terrainToken(g.terrain[s],g.ply).label,s);
 for(const [label,cells] of changes)details.push(label+' en '+[...cells].join(', '));
 for(const side of ['w','b']){
  const team=next.team[side],camp=side==='w'?'Blancs':'Noirs';
  for(const [key,label] of Object.entries({disarm:EFFECT_LABELS.teamDisarm,gaussOver:'Redline',blessing:'Bénédiction',abilitiesDisabled:EFFECT_LABELS.abilitiesDisabled})){
   if(team[key]> (g.team[side][key]??0))details.push(camp+' : '+label);
  }
 }
 if(!a.bonus&&kingInCheck(next,boardMap(next.chess),next.chess.turn()))details.push('Échec');
 if(a.bonus){
  details.push(EFFECT_LABELS.bonus);
  if(a.kind==='fireball'){
   const remaining=next.slots[actor].fireball.remaining;
   if(remaining===g.slots[actor].fireball.remaining)details.push('Charge normale conservée : '+remaining);
   if(next.bonus[actor]<g.bonus[actor])details.push('Bonus consommé : '+g.bonus[actor]+' → '+next.bonus[actor]);
   if(next.chess.turn()===actor&&next.ply===g.ply)details.push('Tour conservé');
  }
 }
 if(a.flameGain)details.push('+'+a.flameGain+' Flamme'+(a.flameGain>1?'s':'')+' en fin de tour');
 if(a.kind==='inferno'){const spent=g.flames[actor]+(a.flameGain||0)-next.flames[actor];if(spent>0)details.push(spent+' Flamme'+(spent===1?' consommée':'s consommées')+' ('+g.flames[actor]+' → '+next.flames[actor]+')');}
 if(!details.length&&a.kind!=='normal'){
  const side=g.chess.turn(),spell=FRAMES[g.frames[side]].spells.find(sp=>sp.id===a.kind);
  const remaining=next.slots[side][a.kind]?.remaining;
  if(spell&&remaining!==undefined)details.push(spell.name+' · Charges restantes après usage : '+remaining);
 }
 return details.join(' · ');
}

export function actionPreview(g,option){if(!option)return null;const a=option.action||option;if(!a.ch||!a.ids)return null;
 if(a.koumeiRoll)return {legal:true,trigger:square(a.to)?a.to:null,segments:[],markers:[],zones:[],summary:'Effet déterminé par les dés après validation.'};
 const committed=simulateLegalOption(g,option);if(!committed)return null;const actor=g.chess.turn(),segments=[],markers=[],zones=[];
 const segment=(kind,from,to,tone='ally')=>{if(square(from)&&square(to)&&from!==to){const wrap=kind!=='portal'&&kind!=='return'&&Math.abs(xy(from)[0]-xy(to)[0])>5&&g.frames[g.chess.get(from)?.color||actor]==='zephyr';segments.push({kind:wrap?'wrap':kind,from,to,tone,wrapDirection:wrap?(xy(from)[0]<xy(to)[0]?'left':'right'):null});}};
 const before=new Map(Object.entries(g.ids).map(([s,id])=>[id,s])),after=new Map(Object.entries(committed.ids).map(([s,id])=>[id,s]));
 for(const move of a.moves||[]){const to=after.get(move.id);if(!to)continue;const tone=move.p?.color!==actor?'enemy':'ally';const path=[move.from,...(move.path||[move.to])].filter(square);if(path.at(-1)!==move.to&&square(move.to))path.push(move.to);for(let i=1;i<path.length;i++)segment(move.force||tone==='enemy'?'push':'move',path[i-1],path[i],tone);if(move.final&&move.final!==move.to){const entry=a.terrain?.[move.to]||g.terrain[move.to];const kind=entry?.kind==='portal'&&entry.exit===move.final?'portal':(entry?.kind==='ice'||entry?.kind==='spring')&&Math.max(Math.abs(xy(move.to)[0]-xy(move.final)[0]),Math.abs(xy(move.to)[1]-xy(move.final)[1]))<=2?'slide':'return';segment(kind,move.to,move.final,tone);}if(move.final!==to)segment('move',move.final,to,tone);}
 for(const [id,s] of before){const t=after.get(id);if(!t){markers.push({square:s,kind:committed.offboard?.[id]?'stored':'removed',id});continue;}if(t!==s){if(!(a.moves||[]).some(m=>m.id===id))segment('return',s,t,g.chess.get(s)?.color===actor?'ally':'enemy');markers.push({square:t,kind:'arrival',id,piece:committed.chess.get(t),logicalKind:pieceKind(committed,t,committed.chess.get(t))});}}
 for(const [id,s] of after)if(!before.has(id))markers.push({square:s,kind:'arrival',id,piece:committed.chess.get(s),logicalKind:pieceKind(committed,s,committed.chess.get(s))});
 if(a.captureResolution){segment('bounce',a.from,a.to,'shield');segment('bounce',a.to,a.from,'shield');if(square(a.to)){const id=g.ids[a.to],result=committed.chess.get(a.to);if(a.captureResolution==='merulina'&&id&&committed.ids[a.to]===id&&g.fx[id]?.special==='merulina'&&!committed.fx[id]?.special&&result?.type==='n')markers.push({square:a.to,kind:'transform',id,piece:result,label:'Méruline devient Cavalier'});else markers.push({square:a.to,kind:'shield',label:a.captureResolution});}}
 for(const [id,s] of after){const old=g.fx[id]||{},next=committed.fx?.[id]||{},oldSquare=before.get(id),piece=committed.chess.get(s);if(!piece)continue;if(stunnedAt(committed,s)&&(!oldSquare||!stunnedAt(g,oldSquare))&&!next.token)markers.push({square:s,kind:'root'});if(next.rift>committed.ply&&!(old.rift>g.ply))markers.push({square:s,kind:'rift'});if(!immolationActive(committed,s,piece)&&(next.silence>committed.turns[piece.color]||defyCaptureBlocked(committed,s))&&!((old.silence>g.turns[piece.color]||defyCaptureBlocked(g,oldSquare))&&!immolationActive(g,oldSquare)))markers.push({square:s,kind:'disarm'});}
 for(const [s,t] of Object.entries(g.terrain))if((['mine','web','alchemical'].includes(t.kind)||t.kind==='thread'&&t.mode==='barrage')&&!committed.terrain?.[s]&&(a.moves||[]).some(m=>m.final===s&&m.p?.color!==t.owner))markers.push({square:s,kind:'stop'});
 const changed={};for(const [s,t] of Object.entries(committed.terrain||{}))if(t&&JSON.stringify(t)!==JSON.stringify(g.terrain[s]))(changed[t.kind]??=[]).push(s);for(const [kind,squares] of Object.entries(changed))zones.push({kind,squares});
 // Ampli is team state, not terrain. Show the area defined by its committed center using the engine’s geometry.
 if(a.kind==='amp'){const center=committed.team[actor].ampliCenter,until=committed.team[actor].ampliUntil;if(square(center)&&until>committed.ply)zones.push({kind:'amp',squares:SQ.filter(s=>cheb(s,center)<=1)});}
 const specific=tacticalFocus(g,committed,a,before,after,markers,zones,pieceStatuses);
 const extended=extendedTacticalFocus(g,committed,a,before,after,markers,zones,terrainToken);
 const summary=describePreview(g,committed,before,after,zones,a);
 return {legal:true,trigger:square(option.to)?option.to:square(a.to)?a.to:null,segments,markers,zones,
  focus:specific||extended,summary:extended&&!specific&&!summary.includes(extended)?[summary,extended].filter(Boolean).join(' · '):summary};}
export function zoneEdges(squares){const all=new Map();for(const s of squares){if(!square(s))continue;const [x,y]=xy(s),p=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4],key=[a.join(','),b.join(',')].sort().join(';');if(all.has(key))all.delete(key);else all.set(key,[a,b]);}}return [...all.values()];}
export function abilitySummary(g,c){const view={...g,chess:{turn:()=>c}};return FRAMES[g.frames[c]].spells.map(sp=>({sp,status:info(view,sp)}));}
export function resourceWidgets(g,c){const t=g.team[c],id=g.frames[c],out=[];const segments=(label,current,max)=>out.push({kind:'segments',label,current,max});const pill=(label,value)=>out.push({kind:'pill',label,value});if(id==='ember'){pill('Flammes',g.flames[c]);segments('Prochain bonus feu',t.flameRemainder||0,3);}const data={protea:['Cadence',t.cadenceReady?3:t.cadenceCount,3],uriel:['Soufre',t.sulfur,3],narin:['Glace',t.ice,4],baruuk:['Retenue',t.restraint??4,4],sevagoth:['Âmes',t.souls,4],dante:['Pages',t.pages,2],citrine:['Éclats',t.shards,3],temple:['Lizzie',t.lizzie,3]};if(data[id])segments(data[id][0],data[id][1]||0,data[id][2]);if(id==='jade')pill('Chant',t.jadeSong==='fury'?'Fureur':'Grâce');if(id==='octavia')pill('Métronome',(g.turns[c]+1)%2?'Temps fort':'Temps faible');if(id==='temple')pill('Rythme',t.lastActionWasMove?'Contre-Temps':'Hors Sync');if(id==='siriusorion'){pill('Actif',t.activeBrother==='orion'?'Orion':'Sirius');out.push({kind:'queue',label:'Étoiles',tokens:t.stars||[],max:4});}if(id==='dante')pill('Verset',t.lastVerse==='light'?'Clair':t.lastVerse==='dark'?'Sombre':'—');return out;}
export {classifyFrame,reach};

// The engine's very same attack predicate optionally emits the actual successful ray.
export function checkPaths(g){const pos=boardMap(g.chess),c=g.chess.turn(),king=Object.keys(pos).find(s=>pos[s].type==='k'&&pos[s].color===c);if(!king||!kingInCheck(g,pos,c))return [];const out=[];for(const [s,p] of Object.entries(pos)){if(p.color===c)continue;const path=[];if(attacked(g,pos,king,other(c),g.terrain,s,path))for(let i=1;i<path.length;i++){const from=path[i-1],to=path[i],wrap=g.frames[p.color]==='zephyr'&&Math.abs(xy(from)[0]-xy(to)[0])>5;out.push({kind:wrap?'wrap':'check',from,to,tone:'danger',wrapDirection:wrap?(xy(from)[0]<xy(to)[0]?'left':'right'):null});}}return out;}
