# Alpha 0.20 — Audit troisième passe, lot P3A

Base `170b2d93b8dd59c17e448d2534fafd4e3791afed`, moteur 0.14.5. Worktree isolé. Contrat : fiches moteur `FRAMES` et revue joueur L19, ajustements L20. Aucune publication ni changement d’équilibrage.

## Couverture exécutée

La matrice `qa/audit-020-r3-p3a.test.mjs` énumère **exactement les 36 pouvoirs** des 12 premiers spécialistes, en ordre de roster, avec une assertion de correspondance. Pour **chaque pouvoir et les deux camps** (72 cas couleur), elle construit une position indépendante, teste un effet positif observable, une cible négative, le refus sur charge épuisée et sur recharge, la non-mutation de la génération et des refus, la consommation de charge et du tour, l’horloge de recharge, la sécurité du Roi lanceur. Les positions sont parfois synthétiques pour accéder à un effet spécifique ; le mode rapide permet de tester les effets sans attendre leur déblocage normal. Les cas de progression et de déblocage par tour ne sont pas une preuve de cette matrice.

| Warframe | Pouvoirs testés et effet observé |
|---|---|
| Ember | Fireball : blocage ligne ; Immolation : identité et Flamme ; Inferno : coût, cimetière, rang du pion |
| Frost | Freeze : glissade ; Globe : trois barrières ; Avalanche : gel allié/adverse, immunité Ember |
| Loki | Decoy : jeton, capture sans cimetière ; Transposition : échange exact, glace et portail ; Disarm : portée 2 |
| Nova | Wormhole : transfert ; Antimatter : orbe gratuit, destruction du pion ; Molecular : Slowva/Speedva, pas d’EP avancé |
| Limbo | Banish : séparation de capture, traversée ; Stasis : gel adverse uniquement ; Cataclysm : même groupe, interdit au Roi |
| Saryn | Spores : diffusion ; Molt : déplacement/leurre infectieux ; Miasma : destruction du pion infecté et gel mineur |
| Protea | Fan : traversée mais arrêt interdit ; Artillery : destruction sur ligne ; Anchor : rappel gratuit, purge et interaction tourelle |
| Ivara | Sleep : diagonale, gel ; Zipline : saut de pion avec obstacle et EP absent ; Artemis : mineure détruite, tour exclue |
| Wisp | Reservoir : type, permanence et moitié ; Willo : rappel gratuit ; Solar : gel différé et Sol béni |
| Ash | Shuriken : avance du pion interdite ; Smoke : prise distante refusée ; Fatal Teleport : arrivée derrière et gel |
| Oberon | Smite : recul réel et silence voisin ; Hallowed : remplacement feu/corrosion ; Reckoning : voisin orthogonal |
| Sevagoth | Reap : consommation par arrivée et silence ; Gloom : portée 2 ; Shadow : identité et échéance |

## Défaut reproduit et corrigé

**Transposition (Switch Teleport)** de Loki était décrite et nommée comme téléportation mais son descripteur n’indiquait pas `teleport:true`. Le moteur l’exemptait déjà des obstacles intermédiaires, pas de la glissade ni des portails. Un échange de Tour d4 et Fou f4 pouvait en fait déplacer la Tour en f6 via un portail sur f4 ou en g4 via glace. Les fiches de Freeze et Worm Hole excluent explicitement les téléportations ; le pouvoir Loki doit échanger exactement les deux cases choisies. Correction minimale : marqueur de téléportation sur le descripteur de Transposition uniquement, aucune suppression de déclencheurs d’arrivée indépendants (pièges, sécurité royale). Les deux premiers témoins ont échoué sur 170b2d9, puis sont verts. Un troisième témoin effectue une vraie séquence : Nova crée les portails d4/f5, Tour d3 entre sur d4 et rejoint f5, Nova attend, Loki échange f5/f4 ; le Fou reste f5, sans retraverser le portail. Les trois sont exécutés dans les deux camps.

## Cas deux Rois — décision de design non présumée

Témoin indépendant : `7k/8/6K1/8/8/8/8/8 w - - 0 1`, T9, Ember, 5 Flammes, dame au cimetière, charges de Volt épuisées. `outcome()` est déjà null ; Inferno b2+, seul Rg8, Dg7# : victoire blanche. À 4 Flammes, le même matériel donne automatiquement « Rois seuls » ; le modèle permet cependant de gagner encore des Flammes avec un Roi sur un feu. La matrice conserve le premier témoin qui est vert, pas une assertion qui figerait le second. Le périmètre des nulles avec ressources encore accessibles doit être décidé au niveau moteur, pas arbitrairement par ce lot.

## Vérification

- Matrice : 44/44 tests verts (36 pouvoirs, 2 régressions synthétiques Loki, 1 interaction Loki/Nova réellement jouée, 4 contrastes supplémentaires, 1 témoin Ember).
- Contrôles de régression historique : voir exécution console ; le changement moteur nécessite une révision et une attestation explicites au niveau intégration, sans réécriture opaque d’empreintes anciennes.
- Limites : aucune certification des 36×201 paires ni de toutes les trajectoires, aucune navigation réelle, aucun changement des autres lots ou des replays figés. Les exceptions de règle déjà en HOLD restent ouvertes.
