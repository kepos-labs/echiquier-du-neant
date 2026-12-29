// Handwritten semantic oracle. Terms may be inflected for grammar, but the roles, clocks,
// direction, costs and distinctions below must survive normalization. No engine import.
const c=(frame,power,expect,required,forbidden=[])=>({frame,power,expect,required,forbidden});
// Regexes run on accentless lowercase text, with number words normalised (un/une not rewritten).
const push=/(?:repousse|repousser)\b/;
const pull=/(?:attire|attirer|attire-le)\b/;
const towardCamp=/vers (?:son|leur|leurs) camp/;
const oneCase=/(?:1|une|d'une) case\b/;
const adverse=/\b(?:ennemi\w*|adverse\w*)\b/;
const adjacent=/(?:orthogonal\w*|voisin\w*|adjacent\w*)/;
const nonRoyal=/(?:autre que le roi|\(sauf (?:le roi|les rois)(?: et la dame)?\))/;
const swap=/\bechange\w*\b/;
const root=/\bimmobilis\w*\b/;
const nextOwner=/(?:son|leur|leurs) prochain\w* tour\w*/;
const inhibit=/\binterdi\w*\b[^.;]{0,100}\b(?:capture|capturer)\b/;
const bansPower=/(?:ne peut|interdi\w*|bloqu\w*)[^.;]{0,90}(?:lancer|utiliser|activer|pouvoir)/;
const absolute=/(?:incapturable\w*|rend\w*[^.;]{0,60}incapturable\w*)/;
const absorption=/(?:bouclier|anneau) absorbant|absorb\w* (?:la )?prochaine capture|prochaine capture(?: classique)?[^.;]{0,55}(?:echoue|annule\w*)/;
const targetProtection=/(?:protege\w*|protection)[^.;]{0,100}(?:capture\w*[^.;]{0,30})?pion\w*/;
const summon=/\binvoqu\w*\b/;
const resurrect=/\bressuscit\w*\b/;
const duration=n=>new RegExp(`\\b${n} tours?\\b`);
const counts=n=>new RegExp(`\\b${n} cases?\\b`);
const royalSafety=/\b(?:roi\w*|royal\w*|royaux)\b/;
export const groups=[
 {name:'POUSSEE / TRACTION / DEPLACEMENT',severity:'P1',why:'Same forced displacement verb; different direction, source, range and failure are material. A normal movement restriction is not a lasting disarm.',members:[
  c('nekros','terror','Repousse adverse non royal, portée 2, 1 case vers son camp.',[push,adverse,nonRoyal,counts(2),oneCase,towardCamp],[pull]),
  c('styanax','axios','Repousse adverse non royal, portée 3, 1 case vers son camp ; obstruction → immobilisation.',[push,adverse,nonRoyal,counts(3),oneCase,towardCamp,root,/bloqu/],[pull]),
  c('hildryn','balefire','Repousse adverse non royal, 1 case vers son camp ; obstruction → interdiction de capture.',[push,adverse,oneCase,towardCamp,inhibit,/bloqu/],[pull,root]),
  c('mag','pull','Attire pion adverse de 2 cases vers ton camp, chemin libre.',[pull,/pion/,adverse,counts(2),/vers ton camp/,/libre/],[push]),
  c('inaros','devour','Attire adverse non royal à exactement 2 cases orthogonales, d’une case vers allié ; immobilise.',[pull,adverse,nonRoyal,counts(2),oneCase,/vers (?:cet|un|l')?\s*allie/,root],[push]),
 ],contrasts:[c('zephyr','tailwind','Déplace allié horizontalement, chemin libre, couture ; pas un déplacement adverse forcé.',[/deplace/,/allie/,/horizontal/,/couture/],[push,pull]),c('nyx','mindcontrol','Force pion à avancer ou décaler, ne fixe pas direction vers camp ; pas une interdiction persistante.',[/force/,/pion/,/avanc/,/lateral/,/sans capture/],[push,pull,inhibit])]},
 {name:'ECHANGE / TELEPORTATION',severity:'P1',why:'Swap exchanges two existing pieces; teleport moves one to a free square; do not imply a second piece or direct capture.',members:[
  c('mag','polarize','Échange deux alliés non royaux, voisins orthogonaux.',[swap,/2 pieces? allie/,nonRoyal,adjacent],[/teleport/]),
  c('mag','crush','Échange deux adverses non royaux, voisins orthogonaux, portée 3.',[swap,/2 pieces? adverse/,nonRoyal,adjacent,/(?:portee|distance) 3/],[/teleport/]),
  c('loki','transposition','Échange deux alliés non royaux, sans pion sur rangée extrême.',[swap,/2 pieces? allie/,nonRoyal,/pion[^.;]*(?:premiere|derniere)/],[/teleport/]),
  c('equinox','pacify','Échange alliés Jour/Nuit, pas même forme.',[swap,/2 pieces? allie/,nonRoyal,/jour/,/nuit/],[/teleport/]),
 ],contrasts:[c('follie','perspective','Téléporte une seule pièce alliée à case libre, sans capture ni promotion.',[/teleport/,/allie/,/libre/,/sans capture/,/promotion/],[swap]),c('volt','discharge','Déplace une pièce vers une case vide, saut permis, distinct de swap et téléportation stricte.',[/deplace/,/2 cases/,/vide/,/saut/],[swap,/teleport/])]},
 {name:'IMMOBILISATION / INTERCEPTION / PETRIFICATION',severity:'P1',why:'Immobilisation interdit le déplacement pour un clock personnel, conserve normalement les attaques. Stopping a path is distinct, petrification also removes attacks/protects.',members:[
  c('excalibur','blind','Immobilise ennemi non royal, prochain tour de cette pièce ; contrôle conservé.',[root,adverse,nonRoyal,nextOwner,/(?:controle|attaque)[^.;]{0,50}(?:toujours|actif|conserve)|(?:conserve|toujours)[^.;]{0,50}(?:controle|attaque)/],[absolute]),
  c('rhino','stomp','Immobilise zone ennemie non royale, prochain tour, pas pétrification.',[root,adverse,nonRoyal,nextOwner,counts(2)],[absolute]),
  c('ivara','sleep','Immobilise ennemi non royal sur diagonale dégagée, prochain tour.',[root,adverse,nonRoyal,nextOwner,/diagonal/,/degage/],[absolute]),
  c('frost','avalanche','Immobilise les deux camps non royaux autour du caster, prochain tour, attaques actives.',[root,nonRoyal,/allie/,nextOwner,/attaque[^.;]*activ/],[absolute]),
 ],contrasts:[c('atlas','petrify','Pétrification = immobilisation + incapturable, 2 prochains tours de la cible (et cesse d’attaquer).',[root,absolute,/2 prochains tours/,/(?:n'attaque|ne[^.;]{0,25}attaque|cesse d'attaquer|perd[^.;]{0,25}attaque)/],[]),c('vauban','mine','Stoppe/intercepte première pièce adverse qui entre/traverse ; pas une immobilisation durable promise.',[/(?:stoppe|intercepte|arrete)/,adverse,/(?:entre|traverse)/],[root,absolute])]},
 {name:'CAPTURE INTERDITE / POUVOIRS BLOQUES',severity:'P1',why:'FX silence is a capture prohibition, not Banshee team ability block. No synonym of “silence” for a capture restriction.',members:[
  c('lavos','ophidian','Interdit capture ennemi non royal au prochain tour, CD -1.',[inhibit,adverse,nextOwner,/cd/],[bansPower]),
  c('nyx','chaos','Interdit capture des ennemis voisins d’un autre ennemi au prochain tour.',[inhibit,adverse,adjacent,/prochain tour/],[bansPower]),
  c('titania','enchant','Déplace ennemi d’une case et lui interdit capture à son prochain tour.',[inhibit,adverse,oneCase,nextOwner],[bansPower]),
  c('citrine','prismgem','Invoque Prisme ; capture proche interdit la capture à un ennemi proche.',[summon,/prisme/,inhibit,/capture[^.;]*portee 2|portee 2[^.;]*capture/],[bansPower,/silence/]),
  c('nokko','sporesource','Interdit capture à la première cible ; rebonds immobilisent d’autres ennemis.',[inhibit,adverse,root,/rebond/],[bansPower,/silence/]),
 ],contrasts:[c('banshee','silence','Interdit de lancer les pouvoirs de l’adversaire pendant ses 2 prochains tours, CD décroissent.',[bansPower,/2 prochains tours/,/cd/],[inhibit]),c('loki','disarm','Réduction de portée pour Dame/Tour/Fou ennemis, pas une interdiction de capture.',[/portee/,/2 cases/,/2 prochains tours/],[inhibit,bansPower])]},
 {name:'PROTECTION CONDITIONNELLE / ABSOLUE / ABSORPTION',severity:'P1',why:'Protection anti-type, invulnérabilité et capture légale annulée ont des conséquences de tour différentes. Rhino et Kullervo partagent shield ; Halo ajoute punition attaquant.',members:[
  c('rhino','ironskin','Bouclier absorbant 3 tours, actif unique ; prochaine capture échoue et tour adverse consommé.',[absorption,duration(3),/un seul|maximum 1|1 (?:actif|bouclier)/,/(?:consomme|cout)[^.;]{0,50}tour/],[absolute]),
  c('kullervo','recompense','Bouclier absorbant 3 tours, sacrifice pion, Cavalier/Fou, unique.',[absorption,duration(3),/sacrifi/,/pion/,/cavalier/,/fou/,/(?:un|1) actif maximum|maximum (?:un|1)|(?:un|1) seul/],[absolute]),
  c('narin','naraemagi','Consomme/absorbe le Givre comme ressource, donne bouclier absorbant 2 tours, un actif max.',[absorption,duration(2),/givre/,/glace/,/(?:un|1) actif max|maximum (?:un|1)|(?:un|1) seul/],[absolute]),
  c('nezha','halo','Bouclier/anneau absorbant 3 tours + immobilisation attaquant non royal 1 tour.',[absorption,duration(3),root,/attaquant/,duration(1)],[absolute]),
 ],contrasts:[c('gara','splinter','Protège contre captures de pion seulement, pendant 2 tours.',[targetProtection,duration(2)],[absolute,absorption]),c('wukong','defy','Rend le Jumeau incapturable deux tours adverses, capture possible durant la protection, puis capture interdite à son deuxième prochain tour uniquement, attaques conservées.',[absolute,inhibit,/2 tours adverses/,/2ieme prochain tour|deuxieme prochain tour/,/durant cette protection/,/conserve ses attaques/],[absorption])]},
 {name:'INVOCATION / RESURRECTION / STOCKAGE',severity:'P1',why:'Create an identity vs restore from grave vs temporarily store living identity. Token captured/expired and piece killed have separate semantics.',members:[
  c('citrine','prismgem','Invoque Prisme immobile capturable, 4 tours.',[summon,/prisme/,/immobile/,/capturable/,duration(4)],[resurrect]),
  c('octavia','mallet','Invoque Maillet immobile capturable, 3 tours.',[summon,/maillet/,/immobile/,/capturable/,duration(3)],[resurrect]),
  c('loki','decoy','Invoque Leurre immobile capturable, 2 tours.',[summon,/leurre/,/immobile/,/capturable/,duration(2)],[resurrect]),
  c('ember','inferno','Ressuscite une pièce alliée capturée, coût Flammes selon pièce.',[resurrect,/allie/,/capture/,/flamme/,/pion/,/reine/],[summon]),
  c('nekros','shadows','Ressuscite dernière pièce alliée capturée hors reine, disparaît 4 tours.',[resurrect,/derniere/,/capture/,/reine/,/disparait|expire/,duration(4)],[summon]),
 ],contrasts:[c('grendel','feast','Stocke/avale vivant pion/mineure adverse, Ventre max 2, pas grave.',[/(?:stock|retire du plateau)/,/ventre/,/pion/,/mineure/,adverse,/2 pieces max|maximum 2|max 2/,/(?:case[^.;]*libre|libere[^.;]*case)/],[resurrect,summon,/eliminer?|detruit/]),c('follie','pleinair','Stockage ballon hors plateau 2 tours, case réservée, retour automatique ou bonus.',[/ballon/,/hors (?:du )?plateau/,duration(2),/case reservee/,/automatique/],[resurrect,summon,/eliminer?|detruit/])]},
 {name:'BONUS / CHARGE / HORLOGES',severity:'P1',why:'Free action keeps turn; free charge still consumes action. Durations tied to current owner or caster clocks differ from fixed full turns.',members:[
  c('ember','fireball','Trois gains de Flamme cumulés → bonus consommant ni tour ni charge; feu jusqu’au début du deuxième prochain tour du lanceur.',[/3 gains de flamme cumules/,/bonus|action gratuite/,/(?:sans|ne consomme)[^.;]{0,80}(?:tour|action)/,/(?:sans|ne consomme)[^.;]{0,80}charge/,/jusqu'au debut de ton 2ieme prochain tour|jusqu'au debut de ton deuxieme prochain tour/],[]),
  c('protea','anchor','Rappel = action gratuite avant le coup, fenêtre de 3 prochains tours du lanceur.',[/(?:rappel|rappelle)/,/(?:action gratuite|sans[^.;]*consommer[^.;]*(?:tour|action))/,/3 prochains tours/],[]),
  c('nova','antimatter','Déplacement orbe = action gratuite au prochain tour, une case.',[/orbe/,/(?:action gratuite|sans[^.;]*consommer[^.;]*(?:tour|action))/,/prochain tour/,oneCase],[]),
 ],contrasts:[c('frost','freeze','Glace 2 tours complets, pas “au prochain tour” ; slide, non déplacement forcé arbitraire.',[/2 tours complets/,/gliss/],[/jusqu'a[u]? ton prochain tour/,/action gratuite/]),c('protea','fan','Zone traversable mais arrêt interdit, 2 tours. Cadence est une charge gratuite, pas ici une action gratuite.',[/arret[^.;]*interdit/,/traversee[^.;]*autorisee/,duration(2)],[/action gratuite/])]},
];