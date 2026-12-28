# Alpha 0.12 — Roster complet

Base 0.11 `b78fd6e` ; lot final six Spécialistes implémenté dans une copie isolée `e3f3a29`, fusion manuelle en conservant les deux lots. La version candidate reste hors production.

**67 Warframes, 201 pouvoirs principaux**, cinq paliers : 3 Starters, 14 Directes, 24 Spécialistes, 21 Asymétriques, 5 Anomalies. Voir [roster complet](ROSTER-0.12.md).

## Six derniers Spécialistes

- **Citrine** — Prisme typé capturable, Éclats plafonnés à 3, cône Cristal avec purge, cristallisation avec cible initiale choisie puis deux priorités déterministes si la jauge pleine est consommée.
- **Hydroid** — Inondations, perte des protections actives à l'arrivée, réduction de portée hors Cavaliers, déplacement et poussée, zone ultime détruisant seulement les pions auparavant inondés.
- **Octavia** — temps forts/faibles, Maillet, Résonateur, Ampli ; immunité de malus échantillonnée au début du tour, protections et captures validées par simulation.
- **Qorvex** — Pilier comme terrain bloquant, Radiation et suppression des protections ordinaires, confinement à priorité stable, résonance avec sélection du pion irradié éventuel.
- **Temple** — feu, Contre-Temps après un coup classique, Lizzie max 3, Sync et T10 de Solo avec jauge complète, sinon T13.
- **Nokko** — Amanite et Bonnet de l'Aube typés, limite 2, déclenchements et chaîne de spores. Une seule réapparition sur un champignon consommé ; elle est refusée si elle met le Roi adverse en échec.

## Intégration et arbitrages

Les règles transversales sont partagées entre les deux lots : rayons et obstacles (dont Pilier Chyrinka), capture non absolue, plans, protections de case, timers hors plateau, unités typées, actions déterministes. Les choix multi-étapes de Qorvex, Voruna, Caliban, Brysko, Oraxia et Narin sont testés via leurs paramètres de commande. Pour Hydroid et Octavia, une action dépendante est refusée quand une interception, glissade ou portail rendrait sa destination principale différente de celle choisie et rendrait la poussée secondaire incohérente. La matrice ne prétend pas résoudre l'équilibrage compétitif.

## Validation

- Suite de 527 tests ciblés : 424 (dont 20 régressions Hermès), 28 (0.10), 34 (0.11), 32 (0.12), 9 interactions finales transversales ; ce total est vérifié sur le candidat.
- Chrome PC/mobile + six recettes Spécialistes : roster, filtres, unités, terrains, compteurs, sélections et effets ; aucune exception JavaScript.
- Simulation longue sans laboratoire : 67 parties, 32 actions chacune, 2 144 actions, 791 capacités, 11 actions bonus, aucune violation et aucune partie terminée. Reproductible avec `npm run test:deep`.
- Matrice complète des 67 × 67 appariements ordonnés : réussie : 4 489 appariements, 26 933 actions (une de moins que le maximum de six par duel), 15 945 capacités, 0 action bonus et aucune violation.

Le modèle de partie est une alpha de laboratoire sans progression ni boutique, sans garantie d'équilibrage. Préserver les tests de régression et privilégier ensuite les parties réelles et les scénarios tardifs, avant publication.

Candidat statique local : 55 fichiers publics ; 31 fichiers hors modifications conservés à l’identique. Archive SHA-256 b7a229a24f344a537168a0e3c9e457ae9ee028a5cb7634f370833ff1d87df071. Aucun déploiement.
