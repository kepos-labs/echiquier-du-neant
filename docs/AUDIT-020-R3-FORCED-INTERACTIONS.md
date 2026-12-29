# Audit 0.20 passe 3 — atterrissages, immunités et réservations

Base : `71bd5fe`. Périmètre limité : moteur des glissades et portails, évaluateur commun des immunités. Aucun changement de métadonnée, de kit, de durée ni de publication.

## Défauts corrigés

- **Phalange fantôme de Styanax sur Glace / Trou de ver.** Le test d'immunité aux déplacements de terrain s'appuyait sur la position antérieure à l'action. Un pion isolé pouvait se compter lui-même à son ancienne case orthogonalement voisine de la destination, annulant sa glissade sur Glace ou sa téléportation par Trou de ver. L'immunité est désormais évaluée sur la position proposée avant ces effets, avec l'identité réelle de la pièce pour les effets attachés. 4 tests rouges (deux terrains × deux camps), verts après correction ; 4 contrôles complémentaires attestent que le vrai voisin allié actif à l'arrivée conserve son immunité. Tous passent par pouvoirs réels et intents Conclave, état canonique et rejeu journal.
- **Glace vers case réservée par Ballon.** Une glissade automatique tentait d'occuper la case réservée et provoquait le refus du déplacement entier, alors que le Codex prévoit la glissade uniquement vers une case accessible. Le déplacement se termine sur la glace lorsque le prolongement est inaccessible. Deux tests rouges avec Follie Croquis / Plein air et Frost Gel effectivement joués, un par camp, verts après correction.
- **Trou de ver vers sortie actuellement réservée.** Même risque si l'entrée est libre mais la sortie inaccessible : la pièce doit rester sur l'entrée. Test RED/GREEN sur état synthétique accepté par le codec (pas de trajectoire réelle ayant produit cet état démontrée), vérification de l'aperçu et du commit. La condition d'accessibilité vérifie la réservation avant le transfert.

## Contrôles supplémentaires

6 tests sur des réservations de Ballons obtenues par actions réelles confirment qu'une case réservée n'est pas une cible de Gel, Globe de neige, Boule de feu, Trou de ver (entrée et sortie), ou Lâcher d'antimatière. Une alternative non réservée reste disponible. Ces règles étaient déjà garanties par le moteur commun : aucun changement de leurs générateurs.

17 tests nouveaux au total : 16 construits à travers actions légales et intents Conclave, 1 état canonique synthétique de défense en profondeur. Sept cas échouaient pour le défaut attendu puis passent avec le correctif. Les modifications n'affectent ni le retour automatique des Ballons ni leur sélection, traités séparément dans le lot P5.
