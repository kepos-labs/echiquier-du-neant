# L20 — buffs ciblés P4/P5 (4 pouvoirs)

Base historique : `29a1bb9592340816ec02daf9338b1f12bc29ffa1`. Aucun bump dans ce lot ; à intégrer uniquement avec le prochain moteur versionné.

| Pouvoir | Branche modifiée | Échéance |
|---|---|---|
| Gauss — Blindage cinétique | `kinetic`, cible alliée unique sauf Roi/Dame | `ply+2` → `ply+4` |
| Caliban — Progéniture létale | `triumph`, protection d'un Conculyste sélectionné uniquement | idem |
| Mirage — Éclipse | `eclipse`, Clone allié sélectionné uniquement | idem |
| Koumei — Omikuji | `omamori`, protection d'un allié unique sauf Roi/Dame | idem |

Le lancement consomme le tour actuel. La protection couvre les deux réponses adverses (ply+1 et +3), ainsi que le tour personnel intermédiaire, et expire au début du 2e prochain tour personnel (ply+4). Pas de changement de cible, condition, classe de capture, contournement, CD, charge ni déverrouillage. Caliban donne toujours priorité à la résurrection du dernier Conculyste capturé si capacité disponible, sans protection supplémentaire. Koumei conserve le défi à `turns[c]+5`, les dés engagés, le décret, le mauvais présage et les règles de réussite. Wukong est un lot distinct. Grendel Nourrir, Yareli Aqualames, Mesa réaction/bonus, passifs et buffs de groupe explicitement exclus.

QA synthétique `node qa/l20-buffs-p4-p5.test.mjs` : 14 scénarios (8 locaux, 4 privés Koumei froid/béni, 2 résurrections). RED avant correction : Gauss, second tour adverse, la capture est légale au lieu d'être interdite. GREEN : les deux couleurs, deux réponses adverses protégées, expiration ply4, capture réelle réponse3, autre identité intacte, reprise canonique et rejeu identiques, défi/décret et dés. Les fixtures de clones et Conculystes sont des positions de laboratoire typées ; aucun match réel. Les 268 descriptions et le digest historique exact de `qa/l18-normalisation.test.mjs` restent inchangés hors masquage de prose existant. Les quatre modifications de logique sont strictement localisées dans `wave*-actions.mjs`, hors de ce digest ; contrôle diff et tests dédiés.
