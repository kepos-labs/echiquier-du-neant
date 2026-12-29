# Alpha 0.20 — oracle indépendant des buffs monocibles

Socle exact `29a1bb9592340816ec02daf9338b1f12bc29ffa1`. Oracle `qa/a020-mono-buff-oracle.test.mjs` construit à partir des règles décidées, des FEN synthétiques, des actions réellement jouées par le moteur et de leur légalité au fil de tours complets. Aucun moteur, registre, métadonnée, réseau ou production modifié. Les seules préparations injectées concernent identités spéciales, bouclier adverse, état de défi/décret et ressources nécessaires à un cas isolé ; aucune construction d’option légale à la place du moteur.

## Contrat et observations indépendantes

- 39 scénarios, 201 assertions. **RED au socle : 78 divergences attendues, 0 erreur de fixture**. Les divergences se limitent à l’échéance prolongée, la deuxième fenêtre réelle, le malus décalé Wukong, les consommables au deuxième tour et le maintien de la protection Chroma après son pas gratuit. Les premières fenêtres, expirations, contrastes et consommations initiales passent déjà.
- Embargo des modifications moteur : cette branche est exclusivement QA/documentation. Intégrer après les correctifs 0.20, exécuter le même oracle sans adapter ses attentes ; GREEN attendu 201/201.

| Groupe | Cas attendus |
|---|---|
| Protection directe `ply+4` | Trinity wellGuard (Blanc/Noir), Valkyr Hystérie, Garuda Miroir, Hildryn Pillage avec/sans purge et Égide, Chroma Épines, Voruna Dynar/Ulfrun isolé, Ash Smoke, Dante Clair, Baruuk Elude, Temple normal/Sync, Gauss Blindage, Caliban rappel/protection, Koumei Omikuji, Mirage Éclipse. Captures réellement interdites sur les deux fenêtres adverses, permises à la troisième, timer expiré au début du troisième tour propriétaire ; Ulfrun non isolé sans buff, Caliban résurrection sans nouveau buff. |
| Hildryn Égide | Les deux timers (protection et auto-immobilisation) `ply+4` ; immobilisation active à T2, terminée à T3. Le ralentissement des ennemis reste strictement le prochain tour personnel. |
| Chroma Épines | Triomphe prolongé, `thornAt` exactement un seul prochain tour personnel ; pas consommé par l’attente, disparaît à l’échéance, action bonus réelle consomme ni tour ni charge, pas de réutilisation et protection suit l’identité déplacée. |
| Wukong Défi | Protection jusqu’au début T3, capture permise à T2 pendant protection, interdite seulement à T3 après expiration, permise T4. Le badge Capture interdite suit exactement ces fenêtres, le mouvement tranquille demeure possible. Ce contrat a été explicitement confirmé par le responsable de l’intégration ; pas de décision d’implémentation dans l’oracle. |
| Cyte/Gyre consommables | `ply+5` : utilisation possible au premier ou deuxième prochain tour propriétaire, jamais au troisième. Première ou deuxième capture effective consomme l’effet, effets annexes (immobilisation et remboursement) une seule fois ; deuxième capture après consommation n’en crée pas une autre. |
| Contrôles négatifs | Harrow Pacte, Dante Final Verse, Grendel Nourrir conservent `ply+2` avec deux cibles **et** avec une sélection répétée de la même cible ; Trinity Bénédiction globale inchangée, Frost terrain inchangé, passifs Valkyr et Harrow inchangés. Conditions spéciales et coût en ressources/conservation du défi Koumei inchangés. |

## Commande

`node qa/a020-mono-buff-oracle.test.mjs`

La sortie liste les divergences par scénario et phase, puis donne un compteur JSON. Au socle : `{"scenarios":39,"checks":201,"failures":78,"fixtureErrors":0}`, code 1. Après intégration conforme : `failures:0`, `fixtureErrors:0`, code 0. Aucun navigateur, réseau, base réelle ni test lourd.
