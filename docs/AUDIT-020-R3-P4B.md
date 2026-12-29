# Audit 0.20 R3 — P4-B (Gauss à Brysko)

Base 170b2d9. Aucun déploiement, aucune modification du candidat de départ. Le seul changement moteur de ce lot est le respect des malus de portée par Razorwing, dans les deux générateurs (coups et carte d'attaque). L'intégration doit prendre en compte la frontière de révision moteur ; ne pas réutiliser les anciens journaux comme s'ils relevaient des nouvelles règles.

## Défaut reproduit et corrigé

Titania vs Valkyr (et couleurs inversées), Dame d4, source ennemie d5 : Razorwing d4, Cri de guerre d5. Avant le correctif, la Dame conservait le déplacement d4-e6 malgré le malus de portée 1 ; la branche hybride traitait tous les pas de Cavalier comme inconditionnels. Elle conservait également sa carte d'attaque de Cavalier. RED pour les deux couleurs. Après correctif, les sauts de Cavalier ne sont disponibles que si `reach(g,from,p,2)>=2`. Les pas de Roi restent disponibles ; aucun changement à la géométrie royale réelle, aux immunités, à la durée ou à l'expiration. Vérification croisée avec Yeux d'Ophanim de Jade, également en deux couleurs. La question préexistante de purge de la transformation elle-même (Pillage/Razorwing) n'est pas tranchée par ce changement.

## Couverture exécutée

Tableau des 30 pouvoirs : les deux couleurs, une cible ou géométrie refusée, invariant de non-mutation en cas de refus et lors de la consultation, épuisement des charges, verrou d'attente, consommation de charge et CD normal, changement de tour, sécurité du Roi, effet observé dans l'état et égalité exacte entre cast local, arbitre `applyIntent`, décodage canonique et rejeu du journal. Les positions typées et compteurs préparés sont des laboratoires synthétiques, pas des parties jouées ni une preuve exhaustive de toutes les interactions.

| Warframe | Mineur | Intermédiaire | Majeur | Compléments |
|---|---|---|---|---|
| Gauss | sonic : avance 3, pas EP | kinetic : interdit prise éloignée | redline : double pas hors départ sans EP, déviation Tour | réduction CD sans seuil initial |
| Wukong | cloud : saute obstacle, identité | defy : deux réponses protégées puis restriction de prise | staff : destruction distante sans déplacement | Immortel, identité et retour effectif |
| Titania | enchant : déplace et silence | lantern : immobilisation et frontière | razorwing : hybride, immunité pion | Lévitation, portée réduite Warcry/Ophanim et carte d'attaque |
| Kullervo | wrath : téléportation adjacente | recompense : sacrifice, absorption | curse : destruction basse valeur, gel valeur haute, pas d'effet sur bouclier absorbant | CD capture effective, pas sur pion |
| Caliban | razorwhirl : déplacement et repoussement | progeny : protection mono-cible ou retour exact | fusionstrike : brise mur, retire protection et gèle mineure, élimine pion ; refuse Roi sur ligne | Adaptation selon type de capture |
| Yareli | seasnares : purge et gel | aquablades : silence sur arrivée orthogonale | riptide : attraction et gel | Méruline dissipée une fois, aura sur allié, Riptide indisponible |
| Jade | judgment : puits et purge sur arrivée | symphony : traverse allié et bascule chant | ophanim : purge et réduction portée de plusieurs cibles | Fureur contourne bouclier absorbant mais pas Défi absolu |
| Oraxia | web : arrêt sur traversée, consommation | mercy : destruction mineure, Tour purgée puis gelée ; cible non affaiblie refusée | silky : téléport et deux toiles | protection de bord à longue distance |
| Uriel | infernalis : Démon et feu/Marque | remedium : purge/Marque ou résurrection nommée | sulfur : consommation et destruction pion marqué/gel voisin | plafond Soufre, CD, seuil T10 |
| Brysko | deadhand : cible et voisin | takedown : lien, purge & gel, rappel sans doublon | corebreaker : Oversphère, silence du pion voisin, deux extrémités hors Faille démontrées par Exil réel | reset CD sans avancer T |

- `node --test qa/audit-020-r3-p4b.test.mjs` : 98/98 scénarios (60 principaux + 38 complémentaires), verts.
- Avant les dix derniers compléments : `node --test qa/audit-020-r3-p4b.test.mjs qa/wave3.test.mjs qa/wave4.test.mjs qa/wave10.test.mjs qa/full-roster-interactions.test.mjs qa/l20-buffs-p4-p5.test.mjs qa/wukong-defy-duration.test.mjs` : 99/99 groupes de tests verts (certains scripts existants contiennent de multiples assertions, comptées comme un groupe Node).
- Non exhaustif : l'ensemble combinatoire 201×201, les modes de jeu/navigation et la suite de recette globale restent à vérifier par l'intégration. Pas de nouvelle décision de design.
