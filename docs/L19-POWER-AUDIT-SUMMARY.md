# Passe 201 pouvoirs — synthèse opérationnelle (28/12/2026)

Base de travail : 00bf4de (feedback Conclave de la 0.18). Les 6 lots couvrent 67 Warframes, exactement 201 pouvoirs (33 + 33 + 33 + 33 + 33 + 36). 200 libellés révisés, Aqualames déjà clarifié conservé. Les 67 passifs, noms, paliers, charges, CD, déblocages, moteur et actions hors descriptions sont strictement identiques au candidat de départ. Le SHA masqué des 268 descriptions et les métadonnées sont contrôlés par QA L18. Aucun changement de gameplay.

- [Lecture joueur complète avant inspection moteur](L19-POWERS-PLAYER-REVIEW.md)
- [Manifeste exact avant/après et SHA des six lots](L19-POWER-AUDIT-MANIFEST.json)
- [Lot A](L18-POWER-AUDIT-A.md) · [Lot B](L18-POWERS-AUDIT-B.md) · [Lot C](AUDIT-201-LOT-C.md) · [Lot D](L18-POWER-AUDIT-D.md) · [Lot E](L19-POWERS-AUDIT-E.md) · [Lot F](L19-POWERS-LOT-F.md)

Chaque description doit donner source/cibles, prérequis, effet, durée et exception pertinente. Seuls les prérequis réellement prouvés sont édités. T/CD/charges figurent dans les métadonnées d'interface ; l'action consomme le tour sauf bonus explicite. Pour un choix unique par case, le Conclave sélectionne désormais en un clic avant confirmation explicite ; Virulence et choix multiples restent inchangés.

Ne pas confondre défaut de formulation, défaut d'interface et hypothèse d'équilibrage. HOLD à arbitrer séparément : effets différés, immunités et priorités signalés dans chaque lot. Deux interactions moteur particulièrement documentées : Doom/Décomposition Nokko (capture sauvée consomme marque) et Pétrification/Jour Equinox (pièce mobile mais carte d'attaques supprimée). Volt : condition case avant libre, mine sur intermédiaire non déclenchée ; Saignée : parcours direct d'ancre composite à confirmer, liste alternative disponible. La revue indépendante d'Hermès doit juger la compréhension en texte seul avant lecture du moteur et distinguer défauts de clarté et règles à arbitrer.

Candidat local uniquement, aucun déploiement. La mise en service nécessitera accord explicite et drain intégral des salles, garde de vie privée du Conclave, recettes ARM/WAN et packaging complet du Relais.

## Recette intégrée (20h12–20h14)

- Produit audit exact `fe7071dbff740291b34957155d0533e1a93356d1` remis à Hermès (H34). Commit `79d4e0b` QA uniquement : trois assertions lexicales reformulées sans changer aucune fixture ou règle (Vortex, Fouet, Landslide).
- `npm test` PASS, notamment moteur 67/201, références 34/34, API/VM 24/24, compatibilité Aqualames, Koumei.
- `npm run test:readability` PASS après les trois attentes lexicales ; oracle heuristique 10 PASS / 34 REVIEW sur 44 formulations, à distinguer d'échecs mécaniques (ancien lexique régulier ne reconnaît pas plusieurs précisions d'horloge et de syntaxe). POINTS à confronter à Hermès : Attraction doit annoncer explicitement l'action d'attirer, Boule de feu pourrait rappeler le seuil des 3 embrasements distincts sans dépendre de la seule lecture du passif.
- `npm run test:post-018-playtest` PASS : passifs, journal, Virulence, Vitesse en échec, Aqualames live/historique.
- `npm run test:readability-browser` PASS : recettes navigateur, Codex, coût, art, Conclave ; un constat P2 déjà connu (e2-e5 refus générique) reste PARTIAL, sans régression de règle.
- Le lot n'est pas publié. Revue indépendante Hermès avant décision ; l'écart de formulation et les HOLD mécaniques seront triés séparément.
