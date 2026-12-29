# Roadmap

## Livré : Alpha 0.1
- Trois Warframes, formations par Warframe, neuf pouvoirs jouables.
- Partie locale / IA basique, règles classiques et variantes, journal.
- Interface responsive, tests moteur et navigateur.
- Intégration à l'accueil du Relais.

## Livré : Alpha 0.2 — laboratoire des règles
- Moteur de terrain temporaire : cases de feu/glace, barrières, glissades.
- Ressources par joueur, identité de pièce, captures historisées, résurrection.
- Ember, Frost et Dagath jouables en laboratoire ; Dagath dispose de sa formation seule.
- Cas de test ciblés : interaction de terrain avec chemin, roque, roi/échec, cavaliers, promotion, coup/pouvoir, expiration, répétitions, IA.

## Livré : Alpha 0.3
- Seize Warframes, passifs, formations asymétriques, terrains, Faille, objets et ressources. Tous les personnages sélectionnables, disponibilité des pouvoirs dans la partie et mode test rapide.

## Livré : Alpha 0.4
- Dix-neuf Warframes ; unités spéciales Venari/Golems, Xaku et copie de déplacement. Correction du journal des déplacements de pouvoirs.

## Alpha 0.5 — stabilisation
- 19 Warframes conservées, 57 pouvoirs recalibrés, trois paliers de complexité et invariants moteur.
- Régressions sur échec, terrain, invocations, temporisations et formations.

## Alpha 0.6 - six nouveaux kits
- 25 Warframes, 75 pouvoirs, tous jouables sans progression. Protea, Ivara, Wisp, Mesa, Gauss, Wukong.
- Nouveaux effets de terrain, unités typées et actions gratuites validées.

## Alpha 0.7 - Horizon continu
- 34 Warframes, 102 pouvoirs, quatre paliers 3/2/13/16 ; neuf nouveaux kits dont Zephyr, remaniement Ash et Trinity.
- Topologie cylindrique asymétrique avec liseré et prévisualisation des passages a/h.

## Alpha 0.8 - contre-pouvoirs et protections
- 46 Warframes, 138 pouvoirs, quatre paliers 3/10/17/16.
- Silence, purge active, murs de verre, cases Alchimiques, Retenue, chaînes et rotations locales.

## Alpha 0.9 - Anomalies
- 50 Warframes, 150 capacités principales, cinq paliers 3/10/17/15/5.
- Ventre/ballons hors-plateau, duo autonome, dés déterministes et défis, filtre Anomalies.
- Audit indépendant Hermès avant publication.

## Alpha 0.10 - quatre nouveaux spécialistes
- Roster de 54 Warframes, 162 pouvoirs : Cyte-09, Chroma, Gyre et Voruna.

## Alpha 0.11 - formations et derniers kits asymétriques
- Roster de 61 Warframes, 183 pouvoirs : Caliban, Yareli, Jade, Oraxia, Uriel, Brysko et Narin.

## Alpha 0.12 - roster intégral
- 67 Warframes et 201 pouvoirs ; distribution des paliers 3/14/24/21/5.
- Citrine, Hydroid, Octavia, Qorvex, Temple et Nokko ; revue des interactions et audit indépendant.

## Livré : Alpha 0.13 - HUD tactique
- Échiquier central, arsenaux, inspecteur, ressources et dock hors-plateau.
- Grammaire visuelle commune et aperçu basé sur les actions légales réellement simulées ; interface clavier, tactile, 16:9 et mobile.

## Livré : Alpha 0.14 - progression locale
- Mode Découverte libre conservé ; solo Progression contre le Céphalon Normal avec kits progressifs, alignement des pouvoirs adverses et verrous moteur.
- Boutique, Vestiges, maîtrise, trois contrats, registre idempotent et sauvegarde locale sans compte.
- Aucun paiement, intégration Twitch, compte partagé ou multijoueur distant.

## Livré : Alpha 0.15 – illustrations tactiques
- Illustrations des 22 types d’unités et invocations, jetons de terrain, statuts et jauges ; maintien des indices tactiques accessibles.

## Livré : Alpha 0.16 – archives Orokin
- Terminaux de sélection animés à deux camps, informations du roster, option de pause et mouvement réduit.

## Alpha 0.16.1 – guide du joueur et arsenaux
- Guide actualisé, répartition des paliers issue du roster, véritables cartes des deux camps, lecture et inspection adverse sans lancer de pouvoir.

## Livré : Alpha 0.16.6 — Conclave permanent et panneaux contextuels
- PvP privé sans compte, création anonyme de salon et lien d'invitation ; arbitre serveur, reprise, nettoyage des salons vides et plafonnement. Liaison Cloudflare Worker/VPC vers le VPS, sans nouvelle ouverture de port.
- Panneaux flottants boutique, archives, paliers, arsenaux et statuts ; interactions souris, clavier et tactile. Journal IA local et vérificateur de rejeu ; synchronisation réseau adaptative.
- Déploiement Pages et assets privés validés le 28/12/2026. Aucune progression PvP ni identité persistante.

## Livré : Alpha 0.16.7 — lisibilité et corrections du moteur
- Atlas Gemini sur terrains/statuts/ressources PvP, fiches Codex interactives, premiers impacts démontrables y compris couture Zephyr. 
- Moteur révision 0.14.1 : corrections Venari et répétition EP, compatibilité export des journaux historiques, outil d'audit local de lots. 
- Recette d'endurance 4 salons/8 sièges, nouvelles protections de maintenance, aucune interruption des parties pendant publication.

## Livré : Alpha 0.20 - version publique vérifiée
- Audit individuel de 201 pouvoirs sur 67 Warframes, interactions et relectures canoniques. Moteur 0.14.7, 839 tests d'audit verts.
- Refonte des pièces et journal ; choix des camps et revanche dans le même lobby ; six arbitrages R4 détaillés dans [les règles](AUDIT-020-R4-ARBITRAGES.md).
- Le jeu et le Conclave sont en 0.20 ; la recette WAN confirme le choix du camp, le retour au salon et la conservation des sièges.

## Prochain : multijoueur distant
- Après stabilisation des matchs privés : matchmaking aléatoire ; étude des modes de progression et des règles équitables avant toute récompense en ligne.

## En parallèle : équilibrage
- Tester les duels et retours joueurs, ajuster coûts et durées ; valider la courbe économique sur de vraies parties.
- IA Facile/Difficile : comportements distincts mesurables avant de modifier les récompenses.
- Affiner les prévisualisations, l'inspection et la lisibilité des kits complexes, puis définir les augments.

## Plus tard : communauté
- Profil distant lorsque nécessaire : connexion, authentification, données sauvegardées et synchronisées.
- Points de chaîne Twitch : examiner les possibilités officielles avant intégration ; pas de conversion d'argent.
- Multijoueur distant, invitations, matchmaking, tournois, journal des parties. Le moteur devra être validé côté serveur, pas seulement dans le navigateur.
- Modération, protection contre la triche, sauvegarde et reprise.

## Plus tard : compétitif classé — draft Pick & Ban (décisions Alex, 28/12/2026)
- Avant d'entrer en matchmaking compétitif, chaque joueur présélectionne **3 ou 5 Warframes** (taille exacte de la réserve à décider).
- La phase de pick & ban commence avec le joueur **le moins bien classé**. Si les deux joueurs affichent le même rang, tirer le premier joueur au sort.
- Le joueur ayant le **MMR le plus faible choisit la couleur** (Blancs ou Noirs). L'égalité exacte du MMR reste à définir séparément de l'égalité de rang.
- Non tranchés : nombre et ordre de bans/picks, disponibilité simultanée d'une même Warframe, cas de réserves identiques ou insuffisantes, délais/reconnexion et sanctions éventuelles. À spécifier et tester avant l'implémentation.
- Ce mécanisme concerne seulement le futur classé ; ne rien imposer aux duels privés anonymes ni au mode solo. Dépend d'un classement et d'un MMR fiables, d'une phase de draft arbitrée serveur et des futures règles du matchmaking.

## Alpha 0.21 - Académie et parcours de jeu
- Accueil séparant Solo, Multijoueur et Académie.
- Parcours Solo contre le Céphalon et Conclave privé clairement distincts.
- 341 exercices guidés pour les 67 Warframes : 201 pouvoirs, passifs, formations et défis, sans incidence sur la progression.

## Alpha 0.22 — Académie et laboratoire tactique
- Guidage des mouvements et des pouvoirs, verrouillage des étapes, exercices d’autonomie et progression pédagogique locale.
- Rejeu interactif, archives consultables, interface mobile et outils locaux d’analyse de l’équilibrage.
- Aucune nouvelle récompense, aucun changement de règles du duel 1v1.

## Alpha 0.23 — Conclave
- Cadence optionnelle et spectateur privé sur consentement mutuel ; robustesse des projections et de la reprise réseau.
- Aucun compte obligatoire ni Vestige attribué en duel privé.

## En développement : Alpha 0.24 — Comptes et progression
- Authentification facultative, progression synchronisée et Vestiges arbitrés côté serveur, nouveaux comptes sans import des anciens profils.
- Découverte, Académie et Conclave restent accessibles anonymement ; pas de paiement réel.

## En développement : Alpha 0.25 — Quatre camps
- Prototypes isolés 1v1v1v1 et 2v2 sur un plateau 14×14 ; coins 3×3 à obstacles destructibles à expérimenter.
- Comparaison avec la croix, tests de symétrie, de sécurité royale et d’équilibrage avant extension du roster. Le duel 1v1 n’est pas modifié.
