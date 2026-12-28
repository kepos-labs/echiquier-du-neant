# Alpha 0.13 — interface tactique

Branche HUD issue de `e57385042130ec6198775d9f0bd4e304e1d53473` (alpha 0.12). Aucun changement de roster, de coûts, de règles, de progression ou d'intégration Twitch. L'unique changement dans `terrain.mjs` permet à la fonction `attacked` d'émettre facultativement le trajet réussi : mêmes tests de légalité et même valeur booléenne.

## État livré

- Mise en page à trois colonnes : réserve latérale (pièces hors plateau, captures, dés et défi), échiquier central avec barres de joueurs, arsenal fixe et actions supplémentaires, inspecteur épinglable, journal et options. Adaptation à deux puis une colonne sur petit écran.
- Raccourcis 1/2/3 et Échap, navigation existante par flèches, aperçu au survol et au focus clavier. Sur écran tactile, une cible dont l'action est sans ambiguïté se prévisualise au premier appui et se confirme au deuxième. Les choix de promotion restent dans leur dialogue.
- Registre des archétypes de terrain et des états de pièce : forme, couleur, durée, deux micro-badges maximum; effets supplémentaires lisibles dans l'inspecteur. Les anciennes classes sont maintenues pour compatibilité et ne remplacent pas le registre.
- `presentation.mjs` consomme exclusivement les actions légales évaluées par le moteur (`normalMoves` → action, `spellActions` → action), sans simuler une seconde fois dans le navigateur. Les destinations et retraits proviennent des identifiants avant/après; le bouclier de Rhino et les autres résolutions explicites viennent de `captureResolution`. Les nouvelles cases d'un terrain forment un périmètre fusionné. Les trajectoires avec chemin disponible (y compris les rayons cylindriques) et les arrivées sont dessinées par le calque SVG.
- `hud.mjs` rend ces données et les états des pouvoirs et ressources. Contraste renforcé, réduction des effets et réserve caméra OBS facultative.

## Garde-fous et limites restantes

Le moteur 0.12 ne fournit pas encore un journal d'événements exhaustif. La prévisualisation est donc volontairement conservatrice :
- L'arrivée et l'identité des pièces sont exactes pour les actions disponibles. La succession complète des segments pour les compositions complexes (glissade suivie d'un portail, ricochets et transferts secondaires) n'est pas entièrement exposée : le déplacement de résultat est affiché en pointillés sans prétendre restituer tous les intermédiaires.
- Certaines zones temporaires sont représentées par des cases de terrain explicites; les zones d'effet sans terrain sont limitées aux pièces affectées dont le moteur fournit les changements. Pas de périmètre inventé pour une zone invalide ou un ciblage incomplet. Les sorts globaux exécutés instantanément ne disposent pas de survol préalable.
- Lorsqu'un piège est consommé et que sa cible termine précisément sur la case, le badge STOP est affiché. Les autres interceptions ne sont pas toutes identifiables (le moteur ne conserve pas toujours la demande initiale distincte du résultat).
- Pas de prévisualisation d'une promotion ambiguë avant le dialogue de choix. Aucun conseil sur l'illégalité, le clouage ou un rayon tronqué n'est fabriqué en l'absence de diagnostic moteur; seules les actions légales sont matérialisées. La carte d'attaques du roi reste celle du moteur.
- Ventre/Ballons : la case d'origine et le délai sont affichés, pas une case future de réapparition inventée lorsque la case d'origine se libère ou est occupée. Des tests dédiés couvrant chaque synergie ciblée et un export de trace des résolutions seraient la prochaine étape.
- Certaines protections conditionnelles/de formation, auras et statuts globaux sont encore présentés par le descriptif de la Warframe ou les anciens indicateurs plutôt que par un jeton spécifique; le registre n'est pas encore une couverture exhaustive des 201 pouvoirs.
- Les effets d'impact propres à chaque résolution, les aperçus d'historique et le retour des zones invalides restent des finitions ultérieures. Aucun changement de gameplay implicite ou de dépendance.

## Vérification

`npm test` inclut désormais `qa/presentation.test.mjs` : projection pure, origine/destination légales, poussée, périmètre fusionné, glissade, rebond du bouclier, échec via couture cylindrique. `npm run test:browser` ajoute contrôle du focus et de l'aperçu, confirmation tactile et raccourcis clavier aux suites Chromium existantes. Captures locales non versionnées sous `qa/hud-desktop.png`, `qa/hud-preview.png`, `qa/hud-mobile.png`.
