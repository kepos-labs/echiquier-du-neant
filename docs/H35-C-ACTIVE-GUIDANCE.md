# H35-C — Lisibilité des aides actives et prérequis

Base exacte `350c4b9ab44001140b3d0d313ef06afe3a5ce536`. Contre-lecture Hermès H34 (`529ed24`), lot C seulement. Pas de modification de moteur, d'intent, de protocole, de règle, de charge/CD/T, de RNG ni de serveur. L'aide n'ajoute aucun coup : les cibles restent issues des intentions légales.

| Cas H34 | Correction | Preuve |
|---|---|---|
| 44 Chroma | Pas d'épines : même nom que registre dans Conclave, pièce attaquée au prochain tour, puis case voisine ; aide et fiche | W9.5–6,23,32 ; 8 options sur position attaquée, aucune sur position non attaquée |
| 72 Protea | Rappel temporel : pièce puis case mémorisée libre | W3.7,20–24 ; ancre occupée = zéro retour légal, déplacement puis rappel légal C6→D4 |
| 77 Wisp | Rappel du feu follet : pièce puis repère libre, uniquement tour suivant | W3.8,20–24 ; D4→D6 autorisé si libre, aucun retour si occupé |
| 62 Nova | Déplacer l'orbe : d'abord case E4 portant l'orbe, ensuite case voisine (D5), non D4 lanceur | W2.53 ; options de l'arbitre, même aide solo/Conclave |
| 132 Nekros | Dernière pièce éligible imposée, mais bouton de cimetière/Rappeler à sélectionner avant case de retour | W2.49–50 ; source grave:w:c1, destination a2 ; type d'origine conservé |
| 200 Koumei | « Finir un coup classique de pion dans la moitié adverse » au lieu de 5e rangée, trois afficheurs (solo, HUD secondaire, Conclave) ; centre D4/E4/D5/E5 précisé | W8.14, terrain 36 ; graine solo et ruban privé synthétique, les Blancs D5→D6 et les Noirs D4→D3 valident le défi |
| 24 Styanax | Dernier rempart : une case désigne sa colonne ; au moins un pion visible à éliminer ou un recul légal | W6.17–19 ; deux alliés seuls = zéro, ajouté pion visible = action |
| 116/117 Qorvex | Confinement exige un transfert de flanc ; Creuset traverse obstacles, ligne vide permise ; victime irradiée voisine orthogonale | W11.38–43,53 ; zéro confinement sans cible et quatre directions Creuset, confinement possible avec pion sur flanc |
| 126 Dagath | Ligne exige au moins une cible de la liste, même si immobilisation faute de recul | W2.89–95 ; sans cible zéro, avec pion sur colonne >0 |
| 109 Hydroid | Barrage tempête exclut les jetons d'invocation, ex. Maillet, conformément au passif | W11.86–94 ; séquence réelle D4/E4, Maillet D6, A2→A3, Résonateur D6→D4 : terrain toujours Inondé, Maillet sans floodSlow |
| 101 Baruuk | Passif Retenue distingue Esquive −1 et Berceuse −1 par cible, max. 2 | W5.35–36, E558 ; 4→3 et 4→2, pas de double débit |

Les noms bonus de l'interface Conclave sont alignés à l'identique sur le registre sans modifier les noms historiques du moteur et du journal. Les cartes bonus donnent une aide courte à la place du générique « Action supplémentaire ». Les aides après première sélection explicitent la destination, sans envoyer d'intent et sans toucher la validation. Le Conclave conserve la confirmation existante ; en solo, comportement de validation inchangé. Pour les pouvoirs sans arrivée légale, aucune intention n'est créée ni affichée comme légale.

## Recette

`node qa/h35c-active-guidance.test.mjs` : exécute les fonctions de libellé et d'aide du client isolées du DOM + séquences réelles moteur/intents/projectPublic, selon les positions synthétiques ci-dessus. Vérification des chaînes effectivement utilisées par les trois afficheurs Koumei. `l18-normalisation` 2/2 (metadata et mécanique identiques hors exception Nidus autorisée), `private-sync` 11/11, `wave2` 30, `wave3` 47, `wave5` 27, `wave6` 39, `wave11` 34, `koumei-engaged-roll` PASS. Syntaxe game/hud/client vérifiée. Aucune suite complète ni Chrome dans ce lot ; la recette intégrée doit confirmer les interactions DOM et la place des nouveaux textes.

## Intégration / HOLD

Deux commits distincts : registre d'abord, UI/test/docs ensuite. Les guides composites H35 A/B sont hors périmètre : préserver leurs branches de sélection et la confirmation lors de fusion, notamment autour de `renderHint` (Conclave) et `help` (solo). Pas de réécriture du rapport H34/Hermès ni d'arbitrage mécanique. La liste alternative et les choix composés continuent de relever des autres lots.
