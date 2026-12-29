# Académie 0.21 — Paliers 1 et 2

Base `6c086fa`, aucun changement du moteur, de l'interface, du Conclave, de la progression ou de la publication.

## Contenu

17 modules repris dans l'ordre exact des deux premiers `FRAME_TIERS`, 5 exercices chacun : **85 exercices jouables (51 pouvoirs distincts, 17 passifs, 17 défis tactiques)**. Les trois pouvoirs canoniques de chaque Warframe sont toujours les trois premières étapes. Les titres, objectifs, indications, retours de réussite et notes T/charges/CD sont en français et adaptés aux mécaniques du jeu.

| Module | Pouvoirs joués | Passif et défi supplémentaire |
| --- | --- | --- |
| Mag | Attraction, Polarisation, Écrasement | Enfermer un pion ; attraction contre Phalange |
| Volt | Vitesse, Bouclier électrique, Décharge | Traverser un pion ; Mine interceptant Vitesse |
| Excalibur | Élan tranchant, Aveuglement radial, Lame exaltée | Parade ; parer un échec avec la Lame |
| Trinity | Puits de vie, Vampire d'énergie, Bénédiction | Lien vital contre Aveuglement ; remboursement réel |
| Valkyr | Ligne de déchirure, Cri de guerre, Hystérie | Furie sur capture ; résister à Ensnare |
| Banshee | Boom sonique, Sonar, Silence | Taxation adverse ; contourner un bouclier réel |
| Harrow | Condamnation, Pénitence, Pacte | Surbouclier sur capture ; sacrifice sûr pour le Roi |
| Styanax | Axios, Tharros, Dernier rempart | Phalange ; Axios face à un recul impossible |
| Nyx | Contrôle mental, Carreaux psychiques, Chaos | Brouillage mental ; ciblage unique |
| Garuda | Miroir d'effroi, Saignée, Serres chercheuses | Soif de sang ; sacrifice sans découvrir son Roi |
| Hildryn | Incandescence, Pillage, Tempête d'Égide | Garde de bouclier ; Pillage sans protection à voler |
| Revenant | Servitude, Pillage spectral, Danse macabre | Peau de Mesmer ; traversée classique du pion marqué |
| Inaros | Dessiccation, Dévoration, Tempête de sable | Armure de scarabées ; rotation contournant un Mur |
| Cyte-09 | Repérage, Ravitaillement, Neutralisation | Tir d'embuscade ; capture à travers un obstacle |
| Chroma | Souffle spectral, Armure d'épines, Effigie | Écailles draconiques ; Pas d'épines gratuit |
| Gyre | Horizon, Grâce cathodique, Onde de rotor | Arc critique ; remboursement Grâce cathodique |
| Voruna | Voile de Dynar, Crocs de Raksh, Descente d'Ulfrun | Instinct de meute ; proie non isolée |

Les positions sont toutes isolées, déterministes, à déblocage immédiat ; 24 objectifs signalent explicitement une précondition préparée (23 états synthétiques : statuts, terrains ou ressources ; 1 ouverture de défi déjà jouée par le moteur avec Armure d'épines et la réponse adverse). Les six exercices réactifs (Trinity, Valkyr, Banshee, Garuda, Revenant, Chroma) indiquent « Joue l'adversaire » et utilisent `learnerSide:'b'`, tout en gardant la Warframe du module côté Blanc.

Les intentions composées de Garuda et Voruna utilisent les identifiants moteur `blood:` et `hunt:`, avec le focus initial sur la première sélection visible. Le défi de Chroma utilise la vraie action bonus `thornstep`, conserve le tour et consomme le bonus. Aucun autoplay, aucune mutation de règles ; les solutions servent à la recette QA.

## Recette

`node --test qa/academy-p12.test.mjs` : **92/92**. Couverture stricte des 51 IDs de pouvoirs, 85 IDs de steps sans doublon. Pour chaque step : game et clone indépendants, état canonique initial et final valides, solution jouée par le moteur, effet attendu, vérification pure, refus d'un autre coup classique légal et d'un coup illégal, reset identique après erreur/succès. Quatre refus supplémentaires de choix légaux du même pouvoir ; équivalence acceptée pour une autre case de la même colonne de Dernier rempart. Les clés blood/hunt/bonus ont une première case de focus explicite. Le contrôle navigateur du contrôleur et des composites reste à la recette d'intégration.


## Contre-recette navigateur du candidat 0.21

Sur le commit candidat 8da64a9, QA isolée `node qa/academy-p12-browser.test.mjs` : **85/85 exercices, 17/17 modules achevés**. Vrais événements souris CDP, 1280 × 920 (12 modules, 60 exercices), et tactiles, 390 × 844 (Trinity, Garuda, Revenant, Chroma, Voruna, 25 exercices). Aucun parcours n'a injecté une action moteur dans le navigateur : chaque module est suivi du premier au dernier exercice par les contrôles du plateau et le bouton Suivant, y compris les composites Saignée, Raksh et Ulfrun, les globaux et le bonus Pas d'épines.

Contrôle avant/après de chaque plateau : identité logique visible, occupation, couleur, terrain, immobilisation, cases réservées et longueur d'historique comparés à un état moteur résolu indépendamment ; arsenal correct pour les observateurs noirs. 17 mauvaises réponses légales exécutées et refusées, remise à zéro et plateau restauré ; verrou de réussite, progression complète, sortie ; aucun débordement horizontal, aucune exception JavaScript, trafic HTTP local GET exclusivement, aucune écriture du profil ou des replays IA. Une capture-écran de fin par module a été créée dans le dossier temporaire de preuve (non versionnée).
