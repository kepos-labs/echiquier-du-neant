# Audit alpha 0.20, passe 3 — lot P5 (Anomalies)

Base `170b2d93b8dd59c17e448d2534fafd4e3791afed`, branche `audit/020-r3-p5`. Aucun déploiement. Contrats : descriptions actuelles `wave4/7/8-frames.mjs`, roster et revue L19, règles transversales et correctifs R2. Les scénarios testent les commandes moteur effectivement jouées, pas la seule existence d'une fonction ou d'un bouton.

## Correctif mécanique confirmé : Tornades × Tempête d'égide

La rotation exclut explicitement les pièces immobilisées. L'implémentation reconnaissait seulement `g.frozen`, pas le compteur `aegisUntil`, alors que `stunnedAt` le reconnaît. Reproduction bilatérale, pouvoir adverse authentique, pas injection de statut : Zephyr / Hildryn, FEN `4k3/8/8/8/P1n4R/8/8/4K3 b - - 0 1` (rapide). Hildryn lance Tempête d'égide sur c4, le cavalier c4 reste immobilisé (`aegisUntil=4`, `stunnedAt=true`). Zephyr lance Tornades à droite rangée 4 ; avant correction, c4→d4. RED dans les deux orientations. Après correction la pièce occupe toujours c4, les autres pièces tournent a4→b4 et h4→a4. Les deux camps restent légaux ; l'arbitre rejoue les deux actions, empreinte identique. Un scénario synthétique confirme aussi l'exclusion de l'ancien compteur global `g.stun`.

Correction ciblée `wave4-actions.mjs`, sans modification de schéma ni équilibrage. **La sémantique moteur a changé : version/empreintes/rejeu historique à gérer par intégrateur pour les nouveaux candidats.** Le test ne change pas d'office le script `npm test` afin d'éviter les conflits entre agents ; intégrer `node --test qa/audit-020-r3-p5.test.mjs` au script final.

## Couverture : 15/15 pouvoirs, sous-options explicites

| Warframe | Pouvoir | Vérification discriminante |
|---|---|---|
| Zephyr | Vent arrière | obstacle en chemin, capture exclue, Roi exclu, couture a/h et limite de 3 ; identité conservée |
| Zephyr | Rafale | poussée sur couture, arrêt avant obstacle, immunité Vauban |
| Zephyr | Tornades | rangée royale exclue, corrosion, gel, Égide, ancien stun, rotation deux camps ; rejeu arbitral |
| Follie | Perspective | Roi et capture exclus, rebond à h7 depuis d4, Encre + silence à l'arrivée réelle |
| Follie | Carnet | trois options : Autoportrait absorbe la capture sans déplacement, Tremplin propose un rebond, Enclume expire/immobilise/encre ; case occupée refusée |
| Follie | Plein Air | Roi/Dame exclus, éligibilité par Encre, réservation contre arrêt classique, stockage et restitution identitaires, bonus ne consomme pas le tour |
| Sirius & Orion | Éjection/Taillade | les deux couleurs, attraction/repousse, purge bouclier, Vauban, 3e étoile consécutive refusée ; déplacement du trou noir + prolongation + attraction à l'arrivée |
| Sirius & Orion | Sanctuaire/Ergosphère | les deux couleurs, terrain préexistant refusé, anti-pion Lumière, attraction déterministe du trou noir, unicité |
| Sirius & Orion | Clash | minimum 2 étoiles, consommation, choix mineure si mixte, gel non létal sinon |
| Grendel | Festin | Roi lanceur interdit, cible pétrifiée interdite, conservation du compteur stocké, case libérée |
| Grendel | Nourrir | Ventre obligatoire, Roi exclu, deux protections et réduction CD, proie conservée |
| Grendel | Régurgitation | ID invalide/lanceur royal refusés, projectile pion détruit seulement la proie et purge/immobilise la cible, mineure atterrit avant ennemi ancré |
| Koumei | Kumihimo | jets froid/moyen/béni engagés : rejets ligne invalide/occupée, traversées slow/stasis/barrage, effet et CD réel, un jet consommé et pas de jet pour mouvement adverse |
| Koumei | Omikuji | Roi/Dame exclus, protection réelle jusqu'à ply4, défi pion et décret unique par coup classique |
| Koumei | Bunraku | jets froid/moyen/béni : bord/zone royale exclus, gel et poussée des pions, décret béni |

En plus : métadonnées et verrouillage en mode standard pour les cinq kits ; coût et passage du tour aux pouvoirs joués, états inchangés à chaque refus et exploration de cible ; remboursement Follie sur non-pion uniquement. `node --test qa/audit-020-r3-p5.test.mjs` = 35/35, après 2 RED authentiques liés au correctif. `wave4` 50, `wave8` 27, `wave9` 26, `audit-020-tornado` 18, `koumei-engaged-roll` et `koumei-private-rng` verts (dont les 216 triplets et séparation de sièges).

## Questions de règle, limites

- **Koumei** : les descriptions disent béni somme =14 ou au moins deux 6, mais `describeRoll` utilise somme >=14. Il existe notamment 5-5-5 (15), 6-5-4 (15), 6-5-5 (16) sans deux 6 ; descriptions actuelles n'assignent aucun effet à ces cas. Moteur existant les considère bénis. Ne pas modifier le résultat ni les engagements RNG sans arbitrage explicite ; proposer d'aligner la description sur >=14 si conforme à l'intention. Le passif RNG reste vérifié selon les classes existantes.
- Follie retour : moteur peut différer si la case de retour originelle libre crée un échec au Roi, plutôt que réessayer une autre case. Plein Air décrit aussi un retour à une autre case autorisée ; à préciser si fallback acceptable pour un éclatement bonus lorsque la case originelle provoquerait un échec. Pas de changement de sécurité royale ou de comportement arbitraire.
- Couverture individuelle des 15 pouvoirs et sous-options principales, pas preuve exhaustive des 201×201 interactions. Certaines positions sont construites/règles rapides pour isoler les effets ; chronologie standard contrôlée à l'ouverture, les durées sur des scénarios réels ciblés, pas test navigateur individuel ni simulation de parties longues supplémentaire. Pas de test réseau externe.
