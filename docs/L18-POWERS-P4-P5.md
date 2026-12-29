# L18 — pouvoirs P4/P5 (lecture, pas changement de règles)

Socle 40d2e045. 26 Warframes, 78 descriptions principales relues avec les générateurs d’actions, effets et notes H31–33. Les corrections sont textuelles uniquement. Les sélecteurs, charges, CD, seuils T, états, règles royales et protocoles sont inchangés.

| Palier | Warframes et décision |
|---|---|
| 4 | Dagath (Destin, Rakhali) ; Nekros (Poing, Ombres) ; Vauban (Bastille/Vortex) ; Khora (Fouet, Ensnare) ; Atlas (Landslide) ; Gauss (Kinetic) ; Caliban (Razorwhirl, Fusion) ; Yareli (Seasnares, Riptide) ; Jade (Ophanim) ; Oraxia (Mercy) ; Uriel (Infernalis) ; Brysko (Deadhand, Takedown). |
| 4 | Rhino, Nidus, Equinox, Mirage, Xaku, Mesa, Wukong, Titania, Kullervo : pas d’écart factuel retenu dans les trois descriptions principales ; les notes tactiques dynamiques continuent de détailler les conditions réelles. |
| 5 | Zephyr (Airburst, Tornado) ; Follie (Perspective, Pleinair) ; Sirius & Orion (Ejection, Clash) ; Grendel (Feast, Regurgitate) ; Koumei (3 pouvoirs). |

## Points particulièrement importants

- Vortex et Riptide déplacent une seule cible. Vortex accepte aussi une pièce alliée. L’ordre déterministe des cibles est documenté ; les cibles finales restent calculées par le moteur.
- Nekros : les deux cases derrière l’ennemi doivent être libres, non le segment entre sacrifié et ennemi. Ombres : la rangée des pions est restrictive. Le moteur vérifie la sécurité royale avant d’accepter toute action.
- Zephyr : la couture a/h permet au déplacement forcé et à la rotation de franchir le bord. Tornado fait tourner les pièces mobiles des deux camps, avec les exclusions existantes ; aucune nouvelle case accessible n’est calculée côté client.
- Follie : sélection répétée pour un ballon ; les rebonds peuvent prolonger la Perspective, le retour des ballons dépend de la légalité. Les descriptions n’essayent pas de réimplémenter les contraintes de résolution.
- Grendel : le Ventre est un état hors plateau, jusqu’à trois tours avant tentative de retour ; la proie pion est sacrifiée à l’impact, pas l’ennemi percuté. Les durées gelées restent inchangées.
- Koumei : le Conclave engage le jet courant avant la génération des intentions. Bunraku sans ennemi est possible si Béni. Cette possibilité peut révéler indirectement une condition du **jet courant**, pas les prochains jets. Aucun nouveau jet, indice, graine, résultat futur ni DTO n’est affiché ou calculé par cette modification. Les dés effectivement joués peuvent être affichés après exécution comme en 0.17. Ne pas ajouter de prévisualisation exacte du résultat aléatoire ni modifier la distribution dans un lot de lisibilité.
- HOLD rédactionnel : les descriptions ne tentent pas de préciser chaque immunité, ordre d’application, bonus ou événement différé non démontré. Les seuils de Koumei en passif relèvent du lot passifs, et restent hors périmètre. Les éventuelles règles divergentes entre bonus enchaînés, effets de déplacement et sécurité royale ne sont pas redéfinies ici.

## Vérification

`node qa/l18-power-anomalies.test.mjs` — 10 cas synthétiques ciblés, dont indépendance des intentions et projection du jet futur. Les assertions portent sur des situations construites et sur les formulations corrigées. Compléments existants `qa/koumei-engaged-roll.test.mjs`, `qa/full-roster-interactions.test.mjs` et `qa/kit-matrix.test.mjs` : invariants et interaction globale du roster. Aucun déploiement.
