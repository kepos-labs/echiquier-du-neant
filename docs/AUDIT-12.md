# Alpha 0.12 — troisième audit, H15 à H18

Base auditée `e57385042130ec6198775d9f0bd4e304e1d53473`. Les arbitrages ci-dessous précisent les formulations initiales du roster.

## H15 — Géométrie de Raz-de-marée

Le déplacement est de deux cases sur un axe, avec un passage libre distinct de la destination. Un pas diagonal avait aussi une distance de Manhattan de deux et était accepté à tort. Depuis d4 sur plateau libre, seules d2, d6, b4 et f4 sont proposées.

## H16 — Pillage corrosif

« À l’arrivée » comprend toute arrivée effective, même forcée. Une pièce restée sur place ne déclenche rien. On compare les identités avant et après le mouvement, puis lors des retours différés sur le terrain encore actif. Le contrôle ne dépend pas du camp au trait. Les autres passifs de fin de coup gardent leur portée initiale.

Sur une inondation adverse, les pièces non royales hors jetons perdent leurs protections, sauf celles d’Hydroid. Les Cavaliers et assimilés échappent au ralentissement. L’échéance est calculée sur le compteur personnel de la pièce après l’action, pour couvrir son prochain tour sans ajouter un tour lors d’une poussée adverse. Une action gratuite ne fait pas avancer ce compteur.

## H17 — Adaptation

La règle « type de pièce » retient le type logique de l’attaquant lors d’une capture classique effective. Elle inclut les unités spéciales admissibles, dont les Conculystes, Démons et Laika. Le support FEN ne confère aucune immunité supplémentaire. Rois, jetons et invocations exclues des passifs (Golem, Venari, Ombres) ne déclenchent pas Adaptation. Un seul type reste actif pendant le prochain tour adverse.

Reproduction depuis la formation initiale Caliban contre Caliban : d2-d4, e7-e5, c1-f4, d7-d6, f4xe5, c8-f5. La capture e5xf5 doit être refusée.

## H18 — Brise-noyau

Le tir est physique. La source doit pouvoir agir hors Faille et la cible doit être hors Faille. Une tentative refusée ne consomme rien et ne crée aucune Oversphère. Ce choix concerne Brise-noyau uniquement.

## Vérification locale

Les reproductions H15 à H18 ont échoué avant correction. Après correction, 18 cas inter-roster réussis, dont neuf nouveaux, 536 tests réussis au total avec npm test, puis les deux parcours Chrome de npm run test:browser réussis. Les grandes matrices et la simulation longue restent à exécuter après intégration.
